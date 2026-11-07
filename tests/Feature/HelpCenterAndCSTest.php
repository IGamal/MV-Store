<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Store;
use App\Models\SupportChat;
use App\Models\SupportMessage;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HelpCenterAndCSTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_service_user_is_redirected_to_cs_dashboard_from_dashboard_route()
    {
        $csUser = User::factory()->customerService()->create();

        $response = $this->actingAs($csUser)->get(route('dashboard'));

        $response->assertRedirect(route('cs.dashboard'));
    }

    public function test_customer_service_dashboard_access_control()
    {
        // 1. Guest is redirected to login
        $this->get(route('cs.dashboard'))->assertRedirect(route('login'));

        // 2. Regular customer gets 403 Forbidden
        $customer = User::factory()->create(['role' => User::ROLE_USER]);
        $this->actingAs($customer)->get(route('cs.dashboard'))->assertForbidden();

        // 3. Vendor gets 403 Forbidden
        $vendor = User::factory()->vendor()->create();
        $this->actingAs($vendor)->get(route('cs.dashboard'))->assertForbidden();

        // 4. Customer Service agent gets 200 OK
        $csAgent = User::factory()->customerService()->create();
        $this->actingAs($csAgent)->get(route('cs.dashboard'))->assertOk();

        // 5. Admin also has access
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin)->get(route('cs.dashboard'))->assertOk();
    }

    public function test_help_center_storefront_renders_with_past_chats_and_orders()
    {
        $customer = User::factory()->create(['role' => User::ROLE_USER]);
        $chat = SupportChat::factory()->create([
            'user_id' => $customer->id,
            'subject' => 'Where is my order?',
            'status' => 'open',
        ]);
        SupportMessage::factory()->create([
            'support_chat_id' => $chat->id,
            'sender_id' => $customer->id,
            'message' => 'Please provide tracking details.',
        ]);

        $order = Order::factory()->create(['user_id' => $customer->id]);

        $response = $this->actingAs($customer)->get(route('help.index'));

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('help/index')
            ->has('pastChats', 1)
            ->has('recentOrders', 1)
        );
    }

    public function test_guest_can_submit_support_ticket()
    {
        $payload = [
            'subject' => 'Guest Inquiry on Delivery',
            'category' => 'shipping',
            'priority' => 'high',
            'guest_name' => 'Alice Guest',
            'guest_email' => 'alice@example.com',
            'message' => 'Do you ship to international addresses?',
        ];

        $response = $this->post(route('help.chats.store'), $payload);

        $this->assertDatabaseHas('support_chats', [
            'subject' => 'Guest Inquiry on Delivery',
            'guest_name' => 'Alice Guest',
            'guest_email' => 'alice@example.com',
            'category' => 'shipping',
            'priority' => 'high',
            'status' => 'open',
        ]);

        $chat = SupportChat::where('guest_email', 'alice@example.com')->first();
        $this->assertNotNull($chat);
        $this->assertDatabaseHas('support_messages', [
            'support_chat_id' => $chat->id,
            'message' => 'Do you ship to international addresses?',
            'sender_type' => 'user',
        ]);

        $response->assertRedirect(route('help.index', ['chat' => $chat->id]));
    }

    public function test_authenticated_user_can_submit_ticket_and_link_order()
    {
        $customer = User::factory()->create(['role' => User::ROLE_USER]);
        $order = Order::factory()->create(['user_id' => $customer->id]);

        $payload = [
            'subject' => 'Package arrived damaged',
            'category' => 'refund_return',
            'priority' => 'urgent',
            'order_id' => $order->id,
            'message' => 'One of the items inside the box was cracked.',
        ];

        $response = $this->actingAs($customer)->post(route('help.chats.store'), $payload);

        $this->assertDatabaseHas('support_chats', [
            'user_id' => $customer->id,
            'order_id' => $order->id,
            'subject' => 'Package arrived damaged',
            'status' => 'open',
            'priority' => 'urgent',
        ]);

        $chat = SupportChat::where('user_id', $customer->id)->first();
        $response->assertRedirect(route('help.index', ['chat' => $chat->id]));
    }

    public function test_customer_can_send_reply_and_resolve_ticket()
    {
        $customer = User::factory()->create(['role' => User::ROLE_USER]);
        $chat = SupportChat::factory()->create([
            'user_id' => $customer->id,
            'status' => 'open',
        ]);

        // 1. Reply to chat
        $replyResponse = $this->actingAs($customer)->post(route('help.chats.messages.store', $chat), [
            'message' => 'Here is some additional information.',
        ]);

        $replyResponse->assertRedirect(route('help.index', ['chat' => $chat->id]));
        $this->assertDatabaseHas('support_messages', [
            'support_chat_id' => $chat->id,
            'sender_id' => $customer->id,
            'message' => 'Here is some additional information.',
        ]);

        // 2. Resolve ticket
        $resolveResponse = $this->actingAs($customer)->patch(route('help.chats.resolve', $chat));
        $resolveResponse->assertRedirect(route('help.index', ['chat' => $chat->id]));

        $chat->refresh();
        $this->assertEquals('resolved', $chat->status);
    }

    public function test_unauthorized_user_cannot_reply_or_resolve_someone_elses_chat()
    {
        $userA = User::factory()->create(['role' => User::ROLE_USER]);
        $userB = User::factory()->create(['role' => User::ROLE_USER]);

        $chatA = SupportChat::factory()->create([
            'user_id' => $userA->id,
            'status' => 'open',
        ]);

        // User B trying to send message to User A's chat
        $this->actingAs($userB)
            ->post(route('help.chats.messages.store', $chatA), ['message' => 'Intruder message'])
            ->assertForbidden();

        // User B trying to resolve User A's chat
        $this->actingAs($userB)
            ->patch(route('help.chats.resolve', $chatA))
            ->assertForbidden();
    }

    public function test_cs_agent_can_view_chat_and_send_reply()
    {
        $csAgent = User::factory()->customerService()->create();
        $customer = User::factory()->create(['role' => User::ROLE_USER]);

        $chat = SupportChat::factory()->create([
            'user_id' => $customer->id,
            'status' => 'open',
            'assigned_to' => null,
        ]);

        // Agent views chat
        $this->actingAs($csAgent)->get(route('cs.chats.show', $chat))->assertOk();

        // Agent replies to customer
        $response = $this->actingAs($csAgent)->post(route('cs.chats.reply', $chat), [
            'message' => 'Hello! We are looking into your shipment right now.',
            'is_internal_note' => false,
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('support_messages', [
            'support_chat_id' => $chat->id,
            'sender_id' => $csAgent->id,
            'sender_type' => 'customer_service',
            'message' => 'Hello! We are looking into your shipment right now.',
            'is_internal_note' => false,
        ]);

        $chat->refresh();
        $this->assertEquals('in_progress', $chat->status);
        $this->assertEquals($csAgent->id, $chat->assigned_to);
    }

    public function test_cs_agent_can_post_internal_note()
    {
        $csAgent = User::factory()->customerService()->create();
        $chat = SupportChat::factory()->create([
            'status' => 'open',
        ]);

        $this->actingAs($csAgent)->post(route('cs.chats.reply', $chat), [
            'message' => 'Customer is requesting expedited replacement. Checked with warehouse.',
            'is_internal_note' => true,
        ]);

        $this->assertDatabaseHas('support_messages', [
            'support_chat_id' => $chat->id,
            'sender_id' => $csAgent->id,
            'is_internal_note' => true,
        ]);

        $chat->refresh();
        // Internal note should not change open status to in_progress
        $this->assertEquals('open', $chat->status);
    }

    public function test_cs_agent_can_update_status_and_assign_ticket()
    {
        $csAgent = User::factory()->customerService()->create();
        $chat = SupportChat::factory()->create([
            'status' => 'in_progress',
            'assigned_to' => null,
        ]);

        // 1. Assign to me
        $this->actingAs($csAgent)->patch(route('cs.chats.assign', $chat));
        $chat->refresh();
        $this->assertEquals($csAgent->id, $chat->assigned_to);

        // 2. Update status to resolved
        $this->actingAs($csAgent)->patch(route('cs.chats.status', $chat), [
            'status' => 'resolved',
        ]);
        $chat->refresh();
        $this->assertEquals('resolved', $chat->status);
    }

    public function test_cs_agent_can_search_orders_by_number_and_view_details()
    {
        $csAgent = User::factory()->customerService()->create();
        $customer = User::factory()->create(['name' => 'Charlie Brown', 'email' => 'charlie@example.com']);
        $order = Order::factory()->create([
            'user_id' => $customer->id,
            'order_number' => 'ORD-987654321',
            'status' => 'shipped',
            'total' => 199.50,
        ]);

        // Search by order number
        $searchResponse = $this->actingAs($csAgent)->get(route('cs.orders.index', ['q' => '987654321']));
        $searchResponse->assertOk();
        $searchResponse->assertInertia(fn ($page) => $page
            ->component('cs/orders/index')
            ->has('orders.data', 1)
        );

        // View single order details
        $showResponse = $this->actingAs($csAgent)->get(route('cs.orders.show', 'ORD-987654321'));
        $showResponse->assertOk();
        $showResponse->assertInertia(fn ($page) => $page
            ->component('cs/orders/show')
            ->where('order.order_number', 'ORD-987654321')
            ->where('order.status', 'shipped')
        );
    }
}
