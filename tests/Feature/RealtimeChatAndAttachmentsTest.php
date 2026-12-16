<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Store;
use App\Models\SupportChat;
use App\Models\SupportMessage;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class RealtimeChatAndAttachmentsTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_can_retrieve_messages_in_real_time()
    {
        $customer = User::factory()->create(['role' => User::ROLE_USER]);
        $chat = SupportChat::factory()->create([
            'user_id' => $customer->id,
            'subject' => 'Need order tracking info',
            'status' => 'open',
        ]);

        $msg1 = SupportMessage::factory()->create([
            'support_chat_id' => $chat->id,
            'sender_id' => $customer->id,
            'sender_type' => 'user',
            'message' => 'First inquiry message',
        ]);

        $msg2 = SupportMessage::factory()->create([
            'support_chat_id' => $chat->id,
            'sender_id' => null,
            'sender_type' => 'system',
            'message' => 'Agent assigned to inquiry',
        ]);

        $response = $this->actingAs($customer)->getJson(route('api.chats.messages.index', $chat));

        $response->assertOk();
        $response->assertJsonStructure([
            'messages' => [
                '*' => ['id', 'sender_id', 'sender_type', 'message', 'attachments', 'created_at'],
            ],
            'chat' => ['id', 'status', 'last_message_at'],
        ]);

        $messages = $response->json('messages');
        $this->assertCount(2, $messages);
        $this->assertEquals($msg1->id, $messages[0]['id']);
        $this->assertEquals($msg2->id, $messages[1]['id']);
    }

    public function test_delta_message_retrieval_with_after_id()
    {
        $customer = User::factory()->create(['role' => User::ROLE_USER]);
        $chat = SupportChat::factory()->create([
            'user_id' => $customer->id,
            'status' => 'open',
        ]);

        $msg1 = SupportMessage::factory()->create([
            'support_chat_id' => $chat->id,
            'sender_id' => $customer->id,
            'sender_type' => 'user',
            'message' => 'Old message',
        ]);

        $msg2 = SupportMessage::factory()->create([
            'support_chat_id' => $chat->id,
            'sender_id' => $customer->id,
            'sender_type' => 'user',
            'message' => 'New delta message',
        ]);

        $response = $this->actingAs($customer)->getJson(route('api.chats.messages.index', ['chat' => $chat, 'after_id' => $msg1->id]));

        $response->assertOk();
        $messages = $response->json('messages');
        $this->assertCount(1, $messages);
        $this->assertEquals($msg2->id, $messages[0]['id']);
        $this->assertEquals('New delta message', $messages[0]['message']);
    }

    public function test_unauthorized_user_cannot_access_chat_messages()
    {
        $owner = User::factory()->create(['role' => User::ROLE_USER]);
        $stranger = User::factory()->create(['role' => User::ROLE_USER]);

        $chat = SupportChat::factory()->create([
            'user_id' => $owner->id,
            'status' => 'open',
        ]);

        $this->actingAs($stranger)
            ->getJson(route('api.chats.messages.index', $chat))
            ->assertForbidden();

        $this->actingAs($stranger)
            ->postJson(route('api.chats.messages.store', $chat), ['message' => 'Sneak attack'])
            ->assertForbidden();
    }

    public function test_internal_notes_are_hidden_from_customer_but_visible_to_cs_agent()
    {
        $customer = User::factory()->create(['role' => User::ROLE_USER]);
        $csAgent = User::factory()->customerService()->create();

        $chat = SupportChat::factory()->create([
            'user_id' => $customer->id,
            'status' => 'in_progress',
        ]);

        SupportMessage::factory()->create([
            'support_chat_id' => $chat->id,
            'sender_id' => $customer->id,
            'sender_type' => 'user',
            'message' => 'Visible message',
            'is_internal_note' => false,
        ]);

        SupportMessage::factory()->create([
            'support_chat_id' => $chat->id,
            'sender_id' => $csAgent->id,
            'sender_type' => 'customer_service',
            'message' => 'Private internal note for staff only',
            'is_internal_note' => true,
        ]);

        // Customer cannot see internal notes
        $customerRes = $this->actingAs($customer)->getJson(route('api.chats.messages.index', $chat));
        $customerRes->assertOk();
        $this->assertCount(1, $customerRes->json('messages'));
        $this->assertEquals('Visible message', $customerRes->json('messages.0.message'));

        // CS agent can see all messages including internal note
        $csRes = $this->actingAs($csAgent)->getJson(route('api.chats.messages.index', $chat));
        $csRes->assertOk();
        $this->assertCount(2, $csRes->json('messages'));
    }

    public function test_sending_message_with_image_and_document_attachments()
    {
        Storage::fake('public');

        $customer = User::factory()->create(['role' => User::ROLE_USER]);
        $chat = SupportChat::factory()->create([
            'user_id' => $customer->id,
            'status' => 'open',
        ]);

        $image = UploadedFile::fake()->image('damaged_item.jpg', 600, 600);
        $document = UploadedFile::fake()->create('receipt.pdf', 500, 'application/pdf');

        $response = $this->actingAs($customer)->postJson(route('api.chats.messages.store', $chat), [
            'message' => 'Item arrived damaged, please see attached photo and receipt.',
            'files' => [$image, $document],
        ]);

        $response->assertCreated();
        $response->assertJson([
            'success' => true,
            'message' => [
                'sender_type' => 'user',
                'message' => 'Item arrived damaged, please see attached photo and receipt.',
            ],
        ]);

        $createdMsg = SupportMessage::where('support_chat_id', $chat->id)->first();
        $this->assertNotNull($createdMsg);
        $this->assertCount(2, $createdMsg->attachments);

        $this->assertEquals('damaged_item.jpg', $createdMsg->attachments[0]['name']);
        $this->assertTrue($createdMsg->attachments[0]['is_image']);

        $this->assertEquals('receipt.pdf', $createdMsg->attachments[1]['name']);
        $this->assertFalse($createdMsg->attachments[1]['is_image']);

        // Verify storage files were written
        Storage::disk('public')->assertExists(str_replace('/storage/', '', $createdMsg->attachments[0]['url']));
        Storage::disk('public')->assertExists(str_replace('/storage/', '', $createdMsg->attachments[1]['url']));
    }

    public function test_sending_message_with_only_attachments_and_no_text()
    {
        Storage::fake('public');

        $customer = User::factory()->create(['role' => User::ROLE_USER]);
        $chat = SupportChat::factory()->create([
            'user_id' => $customer->id,
            'status' => 'open',
        ]);

        $image = UploadedFile::fake()->image('screenshot.png', 400, 300);

        $response = $this->actingAs($customer)->postJson(route('api.chats.messages.store', $chat), [
            'message' => '',
            'files' => [$image],
        ]);

        $response->assertCreated();
        $createdMsg = SupportMessage::where('support_chat_id', $chat->id)->first();
        $this->assertNotNull($createdMsg);
        $this->assertNull($createdMsg->message);
        $this->assertCount(1, $createdMsg->attachments);
    }

    public function test_vendor_can_reply_to_store_inquiry_in_real_time()
    {
        $vendor = User::factory()->vendor()->create();
        $store = Store::factory()->create(['user_id' => $vendor->id]);

        $customer = User::factory()->create(['role' => User::ROLE_USER]);
        $chat = SupportChat::factory()->create([
            'user_id' => $customer->id,
            'store_id' => $store->id,
            'status' => 'open',
        ]);

        $response = $this->actingAs($vendor)->postJson(route('api.chats.messages.store', $chat), [
            'message' => 'Hello! We will ship your replacement today.',
        ]);

        $response->assertCreated();
        $this->assertDatabaseHas('support_messages', [
            'support_chat_id' => $chat->id,
            'sender_id' => $vendor->id,
            'sender_type' => 'customer_service',
            'message' => 'Hello! We will ship your replacement today.',
        ]);
    }
}
