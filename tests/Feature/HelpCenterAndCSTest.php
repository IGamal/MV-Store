<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\OrderDispute;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ReturnItem;
use App\Models\ReturnRequest;
use App\Models\Store;
use App\Models\SupportChat;
use App\Models\SupportMessage;
use App\Models\User;
use App\Models\GoodwillCreditRequest;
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

    public function test_cs_agent_can_search_orders_with_items_and_store_without_error()
    {
        $csAgent = User::factory()->customerService()->create();
        $vendor = User::factory()->vendor()->create();
        $store = Store::factory()->create(['user_id' => $vendor->id, 'name' => ['en' => 'Gadget Store', 'ar' => 'متجر الأجهزة']]);
        $product = Product::factory()->create(['store_id' => $store->id, 'name' => ['en' => 'Wireless Headphones', 'ar' => 'سماعات لاسلكية']]);

        $customer = User::factory()->create(['name' => 'Alice Walker', 'email' => 'alice@example.com']);
        $order = Order::factory()->create([
            'user_id' => $customer->id,
            'order_number' => 'ORD-ALICE-12345',
            'status' => 'delivered',
            'delivered_at' => now()->subDays(2),
            'total' => 150.00,
        ]);

        OrderItem::factory()->create([
            'order_id' => $order->id,
            'store_id' => $store->id,
            'product_id' => $product->id,
            'product_name' => ['en' => 'Wireless Headphones', 'ar' => 'سماعات لاسلكية'],
            'price' => 75.00,
            'quantity' => 2,
        ]);

        // Search with exact number
        $response1 = $this->actingAs($csAgent)->get(route('cs.orders.index', ['q' => 'ORD-ALICE-12345']));
        $response1->assertOk();
        $response1->assertInertia(fn ($page) => $page
            ->component('cs/orders/index')
            ->has('orders.data', 1)
        );

        // Search with hash prefix
        $response2 = $this->actingAs($csAgent)->get(route('cs.orders.index', ['q' => '#ORD-ALICE-12345']));
        $response2->assertOk();
        $response2->assertInertia(fn ($page) => $page
            ->component('cs/orders/index')
            ->has('orders.data', 1)
        );

        // Search by customer name
        $response3 = $this->actingAs($csAgent)->get(route('cs.orders.index', ['q' => 'Alice']));
        $response3->assertOk();
        $response3->assertInertia(fn ($page) => $page
            ->component('cs/orders/index')
            ->has('orders.data', 1)
        );

        // Show view
        $showResponse = $this->actingAs($csAgent)->get(route('cs.orders.show', 'ORD-ALICE-12345'));
        $showResponse->assertOk();
        $showResponse->assertInertia(fn ($page) => $page
            ->component('cs/orders/show')
            ->where('can_create_return', true)
        );
    }

    public function test_cs_agent_can_search_return_requests()
    {
        $csAgent = User::factory()->customerService()->create();
        $customer = User::factory()->create(['name' => 'David Miller', 'email' => 'david@example.com']);
        $order = Order::factory()->create([
            'user_id' => $customer->id,
            'order_number' => 'ORD-DAVID-777',
            'status' => 'delivered',
            'delivered_at' => now()->subDay(),
        ]);
        $store = Store::factory()->create();

        $returnRequest = ReturnRequest::create([
            'return_number' => 'RET-20261109-DAVID1',
            'user_id' => $customer->id,
            'order_id' => $order->id,
            'store_id' => $store->id,
            'status' => ReturnRequest::STATUS_PENDING,
            'reason' => 'damaged_or_defective',
            'preferred_resolution' => 'refund',
            'refund_amount' => 50.00,
            'requested_at' => now(),
        ]);

        // Search by return number
        $response1 = $this->actingAs($csAgent)->get(route('cs.returns.index', ['q' => 'DAVID1']));
        $response1->assertOk();
        $response1->assertInertia(fn ($page) => $page
            ->component('cs/returns/index')
            ->has('returns.data', 1)
            ->where('returns.data.0.return_number', 'RET-20261109-DAVID1')
        );

        // Search by order number
        $response2 = $this->actingAs($csAgent)->get(route('cs.returns.index', ['q' => 'ORD-DAVID-777']));
        $response2->assertOk();
        $response2->assertInertia(fn ($page) => $page
            ->component('cs/returns/index')
            ->has('returns.data', 1)
        );

        // Search by customer email
        $response3 = $this->actingAs($csAgent)->get(route('cs.returns.index', ['q' => 'david@example.com']));
        $response3->assertOk();
        $response3->assertInertia(fn ($page) => $page
            ->component('cs/returns/index')
            ->has('returns.data', 1)
        );

        // Filter by pending status
        $response4 = $this->actingAs($csAgent)->get(route('cs.returns.index', ['status' => 'pending']));
        $response4->assertOk();
        $response4->assertInertia(fn ($page) => $page
            ->component('cs/returns/index')
            ->has('returns.data', 1)
        );

        // Filter by approved status (should be empty)
        $response5 = $this->actingAs($csAgent)->get(route('cs.returns.index', ['status' => 'approved']));
        $response5->assertOk();
        $response5->assertInertia(fn ($page) => $page
            ->component('cs/returns/index')
            ->has('returns.data', 0)
        );
    }

    public function test_cs_agent_can_view_return_request_details()
    {
        $csAgent = User::factory()->customerService()->create();
        $customer = User::factory()->create();
        $order = Order::factory()->create(['user_id' => $customer->id]);
        $store = Store::factory()->create();

        $returnRequest = ReturnRequest::create([
            'return_number' => 'RET-20261109-TEST99',
            'user_id' => $customer->id,
            'order_id' => $order->id,
            'store_id' => $store->id,
            'status' => ReturnRequest::STATUS_PENDING,
            'reason' => 'wrong_item',
            'preferred_resolution' => 'exchange',
            'refund_amount' => 80.00,
            'requested_at' => now(),
        ]);

        $response = $this->actingAs($csAgent)->get(route('cs.returns.show', 'RET-20261109-TEST99'));
        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('cs/returns/show')
            ->where('returnRequest.return_number', 'RET-20261109-TEST99')
            ->where('returnRequest.reason', 'wrong_item')
        );
    }

    public function test_cs_agent_can_create_return_request_for_order()
    {
        $csAgent = User::factory()->customerService()->create();
        $customer = User::factory()->create(['name' => 'Emily Green']);
        $store = Store::factory()->create();
        $product = Product::factory()->create(['store_id' => $store->id]);

        $order = Order::factory()->create([
            'user_id' => $customer->id,
            'order_number' => 'ORD-RETURN-ME-01',
            'status' => 'delivered',
            'delivered_at' => now()->subDays(3),
        ]);

        $orderItem = OrderItem::factory()->create([
            'order_id' => $order->id,
            'store_id' => $store->id,
            'product_id' => $product->id,
            'price' => 45.00,
            'quantity' => 2,
        ]);

        // 1. Visit return creation page
        $createPageResponse = $this->actingAs($csAgent)->get(route('cs.orders.returns.create', 'ORD-RETURN-ME-01'));
        $createPageResponse->assertOk();
        $createPageResponse->assertInertia(fn ($page) => $page
            ->component('cs/returns/create')
            ->where('order.order_number', 'ORD-RETURN-ME-01')
            ->has('order.items', 1)
        );

        // 2. Submit return request
        $postResponse = $this->actingAs($csAgent)->post(route('cs.orders.returns.store', 'ORD-RETURN-ME-01'), [
            'items' => [
                [
                    'order_item_id' => $orderItem->id,
                    'quantity' => 1,
                    'condition' => 'opened_like_new',
                    'reason_details' => 'Customer called support saying color does not match.',
                ],
            ],
            'reason' => 'not_as_described',
            'preferred_resolution' => 'refund',
            'customer_notes' => 'Customer requested refund via phone support.',
        ]);

        $postResponse->assertSessionHasNoErrors();
        $this->assertDatabaseHas('return_requests', [
            'order_id' => $order->id,
            'user_id' => $customer->id,
            'store_id' => $store->id,
            'status' => ReturnRequest::STATUS_PENDING,
            'reason' => 'not_as_described',
            'preferred_resolution' => 'refund',
            'refund_amount' => 45.00,
        ]);

        $createdReturn = ReturnRequest::where('order_id', $order->id)->first();
        $this->assertNotNull($createdReturn);
        $this->assertDatabaseHas('return_items', [
            'return_request_id' => $createdReturn->id,
            'order_item_id' => $orderItem->id,
            'quantity' => 1,
            'price' => 45.00,
            'subtotal' => 45.00,
            'condition' => 'opened_like_new',
        ]);

        $postResponse->assertRedirect(route('cs.returns.show', $createdReturn->return_number));
    }

    public function test_non_cs_user_cannot_access_cs_return_routes()
    {
        $customer = User::factory()->create(['role' => User::ROLE_USER]);
        $vendor = User::factory()->vendor()->create();

        $this->actingAs($customer)->get(route('cs.returns.index'))->assertForbidden();
        $this->actingAs($vendor)->get(route('cs.returns.index'))->assertForbidden();
    }

    public function test_cs_chat_show_renders_with_linked_order_without_blank_page_error()
    {
        $csAgent = User::factory()->customerService()->create();
        $customer = User::factory()->create();
        $vendor = User::factory()->vendor()->create();
        $store = Store::factory()->create(['user_id' => $vendor->id, 'name' => ['en' => 'Store Alpha', 'ar' => 'متجر ألفا']]);
        $product = Product::factory()->create(['store_id' => $store->id, 'name' => ['en' => 'Test Laptop', 'ar' => 'حاسوب تجريبي']]);

        $order = Order::factory()->create([
            'user_id' => $customer->id,
            'order_number' => 'ORD-CHAT-TEST-01',
            'status' => 'processing',
            'total' => 1200.00,
        ]);

        OrderItem::factory()->create([
            'order_id' => $order->id,
            'store_id' => $store->id,
            'product_id' => $product->id,
            'product_name' => ['en' => 'Test Laptop', 'ar' => 'حاسوب تجريبي'],
            'price' => 1200.00,
            'quantity' => 1,
        ]);

        $chat = SupportChat::factory()->create([
            'user_id' => $customer->id,
            'order_id' => $order->id,
            'category' => 'order_inquiry',
            'subject' => 'Where is my order package?',
            'status' => 'open',
        ]);

        $response = $this->actingAs($csAgent)->get(route('cs.chats.show', $chat));
        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('cs/chats/show')
            ->where('chat.id', $chat->id)
            ->where('chat.order.order_number', 'ORD-CHAT-TEST-01')
        );
    }

    public function test_cs_agent_can_view_and_mediate_disputes()
    {
        $csAgent = User::factory()->customerService()->create();
        $customer = User::factory()->create(['name' => 'Dispute Customer', 'wallet_balance' => 0.00]);
        $vendor = User::factory()->vendor()->create();
        $store = Store::factory()->create(['user_id' => $vendor->id, 'balance' => 500.00]);

        $order = Order::factory()->create([
            'user_id' => $customer->id,
            'order_number' => 'ORD-DISP-01',
            'total' => 100.00,
        ]);

        $dispute = OrderDispute::create([
            'dispute_number' => 'DSP-998877',
            'order_id' => $order->id,
            'store_id' => $store->id,
            'user_id' => $customer->id,
            'reason' => 'Item Never Arrived',
            'description' => 'Delivery date passed two weeks ago.',
            'status' => 'escalated',
        ]);

        // 1. View disputes index
        $indexResponse = $this->actingAs($csAgent)->get(route('cs.disputes.index'));
        $indexResponse->assertOk();
        $indexResponse->assertInertia(fn ($page) => $page
            ->component('cs/disputes/index')
            ->has('disputes', 1)
        );

        // 2. Resolve dispute with customer refund
        $resolveResponse = $this->actingAs($csAgent)->post(route('cs.disputes.resolve', $dispute), [
            'resolution' => 'refund_customer',
            'refund_amount' => 100.00,
            'admin_resolution' => 'Full refund issued to customer wallet following non-delivery inspection.',
        ]);

        $resolveResponse->assertRedirect();
        $dispute->refresh();
        $this->assertEquals('resolved_refund', $dispute->status);
        $this->assertEquals(100.00, (float) $dispute->refund_amount);

        $customer->refresh();
        $this->assertEquals(100.00, (float) $customer->wallet_balance);

        $store->refresh();
        $this->assertEquals(400.00, (float) $store->balance);
    }

    public function test_cs_agent_can_start_chat_with_vendor_from_order()
    {
        $csAgent = User::factory()->customerService()->create(['name' => 'Agent Smith']);
        $vendor = User::factory()->vendor()->create();
        $store = Store::factory()->create(['user_id' => $vendor->id]);
        $customer = User::factory()->create();

        $order = Order::factory()->create([
            'user_id' => $customer->id,
            'order_number' => 'ORD-VENDOR-CHAT-1',
        ]);

        $response = $this->actingAs($csAgent)->post(route('cs.orders.vendor-chat', [
            'orderNumber' => $order->order_number,
            'store' => $store->id,
        ]));

        $chat = SupportChat::where('order_id', $order->id)->where('store_id', $store->id)->first();
        $this->assertNotNull($chat);
        $this->assertEquals('open', $chat->status);
        $this->assertEquals($csAgent->id, $chat->assigned_to);

        $response->assertRedirect(route('cs.chats.show', $chat->id));
    }

    public function test_customer_can_start_chat_with_vendor_from_order()
    {
        $customer = User::factory()->create();
        $vendor = User::factory()->vendor()->create();
        $store = Store::factory()->create(['user_id' => $vendor->id]);
        $order = Order::factory()->create(['user_id' => $customer->id, 'order_number' => 'ORD-CUST-VC-1']);

        $response = $this->actingAs($customer)->post(route('stores.chat.store', $store), [
            'order_id' => $order->id,
            'subject' => 'Inquiry on Order #ORD-CUST-VC-1',
            'message' => 'When will my package be dispatched?',
        ]);

        $chat = SupportChat::where('user_id', $customer->id)->where('store_id', $store->id)->first();
        $this->assertNotNull($chat);
        $response->assertRedirect(route('help.index', ['chat' => $chat->id]));
    }

    public function test_customer_service_dashboard_displays_only_accepted_chats()
    {
        $csAgent = User::factory()->customerService()->create(['name' => 'Agent Alpha']);
        $otherAgent = User::factory()->customerService()->create(['name' => 'Agent Beta']);
        $customer = User::factory()->create();

        // 2 chats assigned to Agent Alpha
        $myChat1 = SupportChat::factory()->create([
            'user_id' => $customer->id,
            'assigned_to' => $csAgent->id,
            'status' => 'in_progress',
            'subject' => 'My Accepted Issue 1',
        ]);
        $myChat2 = SupportChat::factory()->create([
            'user_id' => $customer->id,
            'assigned_to' => $csAgent->id,
            'status' => 'open',
            'subject' => 'My Accepted Issue 2',
        ]);

        // 1 chat assigned to Agent Beta
        $otherChat = SupportChat::factory()->create([
            'user_id' => $customer->id,
            'assigned_to' => $otherAgent->id,
            'status' => 'in_progress',
            'subject' => 'Other Agent Issue',
        ]);

        // 2 unassigned chats
        $unassignedChat1 = SupportChat::factory()->create([
            'user_id' => $customer->id,
            'assigned_to' => null,
            'status' => 'open',
            'subject' => 'Waiting in Queue 1',
        ]);
        $unassignedChat2 = SupportChat::factory()->create([
            'user_id' => $customer->id,
            'assigned_to' => null,
            'status' => 'open',
            'subject' => 'Waiting in Queue 2',
        ]);

        $response = $this->actingAs($csAgent)->get(route('cs.dashboard'));
        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('cs/dashboard')
            ->has('chats.data', 2)
            ->where('chats.data.0.assigned_agent.id', $csAgent->id)
            ->where('stats.active', 2)
            ->where('stats.unassigned_queue', 2)
            ->where('stats.global_open', 3)
        );
    }

    public function test_customer_service_chats_index_displays_all_support_chats()
    {
        $csAgent = User::factory()->customerService()->create();
        $customer = User::factory()->create();

        // 1 chat assigned to agent
        SupportChat::factory()->create([
            'user_id' => $customer->id,
            'assigned_to' => $csAgent->id,
            'status' => 'in_progress',
            'subject' => 'My Chat',
        ]);

        // 2 unassigned chats
        SupportChat::factory()->create([
            'user_id' => $customer->id,
            'assigned_to' => null,
            'status' => 'open',
            'subject' => 'Queue Chat 1',
        ]);
        SupportChat::factory()->create([
            'user_id' => $customer->id,
            'assigned_to' => null,
            'status' => 'open',
            'subject' => 'Queue Chat 2',
        ]);

        // Access /cs/chats
        $response = $this->actingAs($csAgent)->get(route('cs.chats.index'));
        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('cs/chats/index')
            ->has('chats.data', 3)
            ->where('stats.total', 3)
            ->where('stats.unassigned', 2)
            ->where('stats.mine', 1)
        );

        // Filter by unassigned
        $unassignedResponse = $this->actingAs($csAgent)->get(route('cs.chats.index', ['status' => 'unassigned']));
        $unassignedResponse->assertOk();
        $unassignedResponse->assertInertia(fn ($page) => $page
            ->component('cs/chats/index')
            ->has('chats.data', 2)
        );
    }

    public function test_realtime_notification_dispatched_to_assigned_cs_agent_when_customer_sends_message()
    {
        $csAgent = User::factory()->customerService()->create();
        $customer = User::factory()->create(['name' => 'Alice Customer']);

        $chat = SupportChat::factory()->create([
            'user_id' => $customer->id,
            'assigned_to' => $csAgent->id,
            'status' => 'in_progress',
        ]);

        $this->assertEquals(0, $csAgent->unreadNotifications()->count());

        // Customer sends real-time message via API
        $response = $this->actingAs($customer)->postJson(route('api.chats.messages.store', $chat), [
            'message' => 'Hello, I have an urgent update regarding my package.',
        ]);

        $response->assertCreated();

        // Verify CS Agent received the notification
        $this->assertEquals(1, $csAgent->unreadNotifications()->count());
        $notification = $csAgent->unreadNotifications()->first();
        $this->assertEquals('new_customer_message', $notification->data['type']);
        $this->assertEquals("/cs/chats/{$chat->id}", $notification->data['url']);
        $this->assertEquals($chat->id, $notification->data['meta']['chat_id']);
        $this->assertStringContainsString('Alice Customer', $notification->data['title']);

        // Verify notification is marked read when CS agent views the chat
        $this->actingAs($csAgent)->get(route('cs.chats.show', $chat))->assertOk();
        $this->assertEquals(0, $csAgent->fresh()->unreadNotifications()->count());
    }

    public function test_cs_agent_can_request_goodwill_wallet_credit_and_admin_approves()
    {
        $admin = User::factory()->admin()->create();
        $csAgent = User::factory()->customerService()->create(['name' => 'Agent Sarah']);
        $customer = User::factory()->create(['name' => 'Bob Customer', 'wallet_balance' => 0.00]);

        $chat = SupportChat::factory()->create([
            'user_id' => $customer->id,
            'assigned_to' => $csAgent->id,
            'status' => 'in_progress',
            'subject' => 'Delayed Parcel Complaint',
        ]);

        // CS agent requests $25.00 goodwill credit
        $requestResponse = $this->actingAs($csAgent)->post(route('cs.chats.goodwill.request', $chat), [
            'amount' => 25.00,
            'reason' => 'Shipping delay compensation',
            'notes' => 'Customer was delayed by 5 days beyond ETA.',
        ]);

        $requestResponse->assertRedirect();

        $creditRequest = GoodwillCreditRequest::where('support_chat_id', $chat->id)->first();
        $this->assertNotNull($creditRequest);
        $this->assertEquals('pending', $creditRequest->status);
        $this->assertEquals(25.00, (float) $creditRequest->amount);
        $this->assertEquals($customer->id, $creditRequest->user_id);
        $this->assertEquals($csAgent->id, $creditRequest->agent_id);

        // Admin receives alert notification
        $this->assertGreaterThanOrEqual(1, $admin->unreadNotifications()->count());

        // Admin views goodwill credits index
        $adminIndex = $this->actingAs($admin)->get(route('admin.goodwill-credits.index'));
        $adminIndex->assertOk();
        $adminIndex->assertInertia(fn ($page) => $page
            ->component('admin/goodwill-credits/index')
            ->has('creditRequests.data', 1)
            ->where('stats.pending', 1)
        );

        // Admin approves the credit
        $approveResponse = $this->actingAs($admin)->post(route('admin.goodwill-credits.approve', $creditRequest), [
            'admin_notes' => 'Approved. Delivery SLA was breached by carrier.',
        ]);

        $approveResponse->assertRedirect();
        $creditRequest->refresh();
        $this->assertEquals('approved', $creditRequest->status);
        $this->assertEquals($admin->id, $creditRequest->admin_id);
        $this->assertNotNull($creditRequest->reviewed_at);

        // Verify customer wallet balance credited
        $customer->refresh();
        $this->assertEquals(25.00, (float) $customer->wallet_balance);

        // Verify system message posted in chat
        $this->assertDatabaseHas('support_messages', [
            'support_chat_id' => $chat->id,
            'sender_type' => 'system',
        ]);
    }

    public function test_admin_can_reject_goodwill_credit_request()
    {
        $admin = User::factory()->admin()->create();
        $csAgent = User::factory()->customerService()->create();
        $customer = User::factory()->create(['wallet_balance' => 0.00]);

        $chat = SupportChat::factory()->create([
            'user_id' => $customer->id,
            'assigned_to' => $csAgent->id,
            'status' => 'in_progress',
        ]);

        $this->actingAs($csAgent)->post(route('cs.chats.goodwill.request', $chat), [
            'amount' => 50.00,
            'reason' => 'Service inconvenience gesture',
            'notes' => 'Customer requested compensation for slow replies.',
        ]);

        $creditRequest = GoodwillCreditRequest::where('support_chat_id', $chat->id)->firstOrFail();

        // Admin rejects the credit request
        $rejectResponse = $this->actingAs($admin)->post(route('admin.goodwill-credits.reject', $creditRequest), [
            'admin_notes' => 'Rejected. Replies were delivered within SLA guidelines.',
        ]);

        $rejectResponse->assertRedirect();
        $creditRequest->refresh();
        $this->assertEquals('rejected', $creditRequest->status);
        $this->assertEquals($admin->id, $creditRequest->admin_id);

        // Customer wallet balance remains 0
        $customer->refresh();
        $this->assertEquals(0.00, (float) $customer->wallet_balance);
    }

    public function test_cs_agent_can_update_availability_status()
    {
        $csAgent = User::factory()->customerService()->create(['cs_status' => 'online']);

        $response = $this->actingAs($csAgent)->patch(route('cs.agent-status'), [
            'cs_status' => 'away',
        ]);

        $response->assertRedirect();
        $this->assertEquals('away', $csAgent->fresh()->cs_status);
        $this->assertFalse($csAgent->fresh()->isCsOnline());

        // Toggle back to online
        $this->actingAs($csAgent)->patch(route('cs.agent-status'), [
            'cs_status' => 'online',
        ]);

        $this->assertEquals('online', $csAgent->fresh()->cs_status);
        $this->assertTrue($csAgent->fresh()->isCsOnline());
    }

    public function test_cs_auto_assign_queue_distributes_unassigned_chats_round_robin()
    {
        $agent1 = User::factory()->customerService()->create(['name' => 'Agent One', 'cs_status' => 'online']);
        $agent2 = User::factory()->customerService()->create(['name' => 'Agent Two', 'cs_status' => 'online']);
        $agentAway = User::factory()->customerService()->create(['name' => 'Agent Three', 'cs_status' => 'away']);
        $customer = User::factory()->create();

        // 4 unassigned open chats
        $c1 = SupportChat::factory()->create(['user_id' => $customer->id, 'assigned_to' => null, 'status' => 'open', 'priority' => 'urgent']);
        $c2 = SupportChat::factory()->create(['user_id' => $customer->id, 'assigned_to' => null, 'status' => 'open', 'priority' => 'high']);
        $c3 = SupportChat::factory()->create(['user_id' => $customer->id, 'assigned_to' => null, 'status' => 'open', 'priority' => 'medium']);
        $c4 = SupportChat::factory()->create(['user_id' => $customer->id, 'assigned_to' => null, 'status' => 'open', 'priority' => 'low']);

        $response = $this->actingAs($agent1)->post(route('cs.chats.auto-assign'));
        $response->assertRedirect();

        $c1->refresh();
        $c2->refresh();
        $c3->refresh();
        $c4->refresh();

        // All 4 chats must now be assigned
        $this->assertNotNull($c1->assigned_to);
        $this->assertNotNull($c2->assigned_to);
        $this->assertNotNull($c3->assigned_to);
        $this->assertNotNull($c4->assigned_to);

        // Away agent received 0
        $this->assertEquals(0, SupportChat::where('assigned_to', $agentAway->id)->count());

        // Online agents shared the 4 tickets
        $agent1Count = SupportChat::where('assigned_to', $agent1->id)->count();
        $agent2Count = SupportChat::where('assigned_to', $agent2->id)->count();
        $this->assertEquals(4, $agent1Count + $agent2Count);
        $this->assertEquals(2, $agent1Count);
        $this->assertEquals(2, $agent2Count);
    }

    public function test_cs_agent_can_update_order_shipping_address()
    {
        $csAgent = User::factory()->customerService()->create();
        $customer = User::factory()->create();

        $order = Order::factory()->create([
            'user_id' => $customer->id,
            'order_number' => 'ORD-ADDR-TEST-01',
            'status' => 'pending',
            'shipping_address' => [
                'recipient_name' => 'Old Name',
                'phone' => '01000000000',
                'address_line1' => 'Old Street',
                'city' => 'Cairo',
            ],
        ]);

        $response = $this->actingAs($csAgent)->patch(route('cs.orders.address.update', $order->order_number), [
            'recipient_name' => 'John Updated',
            'phone' => '01234567890',
            'address_line1' => '123 New Nile Avenue',
            'address_line2' => 'Apt 4B',
            'city' => 'Giza',
            'state' => 'Giza Governorate',
            'postal_code' => '12511',
            'country' => 'Egypt',
        ]);

        $response->assertRedirect();
        $order->refresh();
        $this->assertEquals('John Updated', $order->shipping_address['recipient_name']);
        $this->assertEquals('01234567890', $order->shipping_address['phone']);
        $this->assertEquals('123 New Nile Avenue', $order->shipping_address['address_line1']);
        $this->assertEquals('Giza', $order->shipping_address['city']);

        // Changing delivered order is rejected
        $order->update(['status' => 'delivered']);
        $invalidResponse = $this->actingAs($csAgent)->patch(route('cs.orders.address.update', $order->order_number), [
            'recipient_name' => 'Should Fail',
            'phone' => '01234567890',
            'address_line1' => 'Cannot change delivered',
            'city' => 'Alexandria',
        ]);

        $invalidResponse->assertRedirect();
        $invalidResponse->assertSessionHas('error');
        $this->assertEquals('John Updated', $order->fresh()->shipping_address['recipient_name']);
    }

    public function test_customer_can_rate_resolved_chat_csat()
    {
        $csAgent = User::factory()->customerService()->create();
        $customer = User::factory()->create(['name' => 'Rating Customer']);

        $chat = SupportChat::factory()->create([
            'user_id' => $customer->id,
            'assigned_to' => $csAgent->id,
            'status' => 'resolved',
            'subject' => 'Solved Return Issue',
        ]);

        $response = $this->actingAs($customer)->post(route('help.chats.rate', $chat), [
            'rating' => 5,
            'feedback' => 'Agent Sarah was incredibly fast and resolved my issue immediately!',
        ]);

        $response->assertRedirect();
        $chat->refresh();
        $this->assertEquals(5, $chat->rating);
        $this->assertEquals('Agent Sarah was incredibly fast and resolved my issue immediately!', $chat->feedback);
        $this->assertNotNull($chat->rated_at);

        // System message logged
        $this->assertDatabaseHas('support_messages', [
            'support_chat_id' => $chat->id,
            'sender_type' => 'system',
        ]);
    }

    public function test_cs_analytics_dashboard_renders_metrics()
    {
        $csAgent = User::factory()->customerService()->create();
        $customer = User::factory()->create();

        // Create some rated chats
        SupportChat::factory()->create([
            'user_id' => $customer->id,
            'assigned_to' => $csAgent->id,
            'status' => 'resolved',
            'rating' => 5,
            'feedback' => 'Awesome service!',
            'rated_at' => now(),
        ]);
        SupportChat::factory()->create([
            'user_id' => $customer->id,
            'assigned_to' => $csAgent->id,
            'status' => 'resolved',
            'rating' => 4,
            'feedback' => 'Good experience.',
            'rated_at' => now(),
        ]);

        $response = $this->actingAs($csAgent)->get(route('cs.analytics'));
        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('cs/analytics/index')
            ->where('metrics.csat.total_ratings', 2)
            ->where('metrics.csat.average_rating', 4.5)
            ->where('metrics.csat.satisfaction_rate', 100)
            ->has('metrics.recent_feedback', 2)
        );
    }
}
