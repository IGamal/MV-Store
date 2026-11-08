<?php

namespace Tests\Feature;

use App\Events\ReturnRequestCreated;
use App\Events\ReturnRequestStatusUpdated;
use App\Mail\CustomerReturnRequestCreatedMail;
use App\Mail\CustomerReturnStatusMail;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ReturnRequest;
use App\Models\Store;
use App\Models\User;
use App\Notifications\VendorReturnRequestNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class ReturnRequestNotificationTest extends TestCase
{
    use RefreshDatabase;

    private User $customer;
    private User $vendor;
    private Store $store;
    private Order $order;
    private OrderItem $orderItem;
    private Product $product;

    protected function setUp(): void
    {
        parent::setUp();

        $this->vendor = User::factory()->create([
            'role' => User::ROLE_VENDOR,
            'email' => 'vendor@mvstore.test',
            'name' => 'Tech Vendor',
        ]);

        $this->store = Store::create([
            'user_id' => $this->vendor->id,
            'name' => ['en' => 'Audio Realm', 'ar' => 'عالم الصوتيات'],
            'slug' => 'audio-realm',
            'status' => 'approved',
        ]);

        $this->customer = User::factory()->create([
            'role' => User::ROLE_USER,
            'email' => 'customer@client.test',
            'name' => 'Sarah Connor',
        ]);

        $category = Category::create([
            'name' => ['en' => 'Audio', 'ar' => 'صوتيات'],
            'slug' => 'audio-cat',
        ]);

        $this->product = Product::create([
            'store_id' => $this->store->id,
            'category_id' => $category->id,
            'name' => ['en' => 'Wireless ANC Headphones', 'ar' => 'سماعات رأس لاسلكية'],
            'description' => ['en' => 'Premium sound', 'ar' => 'صوت نقي'],
            'slug' => 'wireless-anc-headphones',
            'sku' => 'ANC-HP-01',
            'price' => 120.00,
            'stock_quantity' => 15,
            'status' => 'published',
        ]);

        $this->order = Order::create([
            'user_id' => $this->customer->id,
            'order_number' => 'ORD-TEST-RET-01',
            'status' => 'delivered',
            'currency' => 'USD',
            'subtotal' => 120.00,
            'total' => 120.00,
            'payment_method' => 'card',
            'payment_status' => 'paid',
            'shipping_address' => [
                'street' => '101 Cyberdyne Way',
                'city' => 'Los Angeles',
                'country' => 'USA',
            ],
            'delivered_at' => now()->subDays(3),
        ]);

        $this->orderItem = OrderItem::create([
            'order_id' => $this->order->id,
            'store_id' => $this->store->id,
            'product_id' => $this->product->id,
            'product_name' => ['en' => 'Wireless ANC Headphones', 'ar' => 'سماعات رأس لاسلكية'],
            'price' => 120.00,
            'quantity' => 1,
            'vendor_earning' => 108.00,
            'fulfillment_status' => 'delivered',
        ]);
    }

    public function test_customer_creating_return_request_dispatches_event(): void
    {
        Event::fake([ReturnRequestCreated::class]);

        $response = $this->actingAs($this->customer)->post("/orders/{$this->order->order_number}/return", [
            'order_id' => $this->order->id,
            'reason' => 'damaged_or_defective',
            'preferred_resolution' => 'refund',
            'customer_notes' => 'Left earcup crackles during playback.',
            'items' => [
                [
                    'order_item_id' => $this->orderItem->id,
                    'quantity' => 1,
                    'condition' => 'opened_like_new',
                    'reason_details' => 'Faulty speaker driver',
                ],
            ],
        ]);

        $response->assertRedirect();
        Event::assertDispatched(ReturnRequestCreated::class);
    }

    public function test_return_created_listener_sends_email_to_customer_and_notification_to_vendor(): void
    {
        Mail::fake();
        Notification::fake();

        // Create return request via controller
        $this->actingAs($this->customer)->post("/orders/{$this->order->order_number}/return", [
            'order_id' => $this->order->id,
            'reason' => 'damaged_or_defective',
            'preferred_resolution' => 'refund',
            'customer_notes' => 'Defective right channel.',
            'items' => [
                [
                    'order_item_id' => $this->orderItem->id,
                    'quantity' => 1,
                    'condition' => 'opened_like_new',
                ],
            ],
        ]);

        // 1. Verify customer got confirmation email and vendor got NO email (total queued emails is 1)
        Mail::assertQueuedCount(1);
        Mail::assertQueued(CustomerReturnRequestCreatedMail::class, function ($mail) {
            return $mail->hasTo('customer@client.test') &&
                   $mail->returnRequest->refund_amount == 120.00;
        });

        // 2. Verify vendor got in-app database notification only
        Notification::assertSentTo(
            $this->vendor,
            VendorReturnRequestNotification::class,
            function ($notification, $channels) {
                return in_array('database', $channels, true) &&
                       ! in_array('mail', $channels, true) &&
                       $notification->returnRequest->store_id === $this->store->id &&
                       $notification->returnRequest->order_id === $this->order->id;
            }
        );
    }

    public function test_vendor_approving_return_dispatches_event_and_emails_customer(): void
    {
        Mail::fake();

        $return = ReturnRequest::create([
            'return_number' => 'RET-STATUS-001',
            'user_id' => $this->customer->id,
            'order_id' => $this->order->id,
            'store_id' => $this->store->id,
            'status' => ReturnRequest::STATUS_PENDING,
            'reason' => 'wrong_item',
            'preferred_resolution' => 'refund',
            'refund_amount' => 120.00,
            'requested_at' => now(),
        ]);

        $response = $this->actingAs($this->vendor)->patch("/vendor/returns/{$return->id}/approve", [
            'vendor_notes' => 'Please ship back to Warehouse A, Bay 4.',
        ]);

        $response->assertRedirect();
        $return->refresh();
        $this->assertEquals(ReturnRequest::STATUS_APPROVED, $return->status);

        // Verify customer received status update email
        Mail::assertQueued(CustomerReturnStatusMail::class, function ($mail) {
            return $mail->hasTo('customer@client.test') &&
                   $mail->status === 'approved' &&
                   str_contains($mail->notes, 'Warehouse A');
        });
    }

    public function test_vendor_rejecting_return_emails_customer(): void
    {
        Mail::fake();

        $return = ReturnRequest::create([
            'return_number' => 'RET-STATUS-002',
            'user_id' => $this->customer->id,
            'order_id' => $this->order->id,
            'store_id' => $this->store->id,
            'status' => ReturnRequest::STATUS_PENDING,
            'reason' => 'changed_mind',
            'preferred_resolution' => 'refund',
            'refund_amount' => 120.00,
            'requested_at' => now(),
        ]);

        $response = $this->actingAs($this->vendor)->patch("/vendor/returns/{$return->id}/reject", [
            'vendor_notes' => 'Item is not eligible for return after standard window.',
        ]);

        $response->assertRedirect();
        $return->refresh();
        $this->assertEquals(ReturnRequest::STATUS_REJECTED, $return->status);

        Mail::assertQueued(CustomerReturnStatusMail::class, function ($mail) {
            return $mail->hasTo('customer@client.test') &&
                   $mail->status === 'rejected';
        });
    }

    public function test_vendor_approving_and_completing_return_emails_customer_while_admin_has_read_only_view(): void
    {
        Mail::fake();

        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);

        $return = ReturnRequest::create([
            'return_number' => 'RET-STATUS-003',
            'user_id' => $this->customer->id,
            'order_id' => $this->order->id,
            'store_id' => $this->store->id,
            'status' => ReturnRequest::STATUS_PENDING,
            'reason' => 'not_as_described',
            'preferred_resolution' => 'refund',
            'refund_amount' => 120.00,
            'requested_at' => now(),
        ]);

        // Admin can inspect return details in read-only mode
        $this->actingAs($admin)->get("/admin/returns/{$return->return_number}")->assertStatus(200);

        // Admin cannot mutate return request (mutations are vendor-only)
        $this->actingAs($admin)->patch("/admin/returns/{$return->id}/approve")->assertStatus(404);

        // Vendor approves return
        $this->actingAs($this->vendor)->patch("/vendor/returns/{$return->id}/approve", [
            'vendor_notes' => 'Vendor approved return claim.',
        ]);

        Mail::assertQueued(CustomerReturnStatusMail::class, function ($mail) {
            return $mail->hasTo('customer@client.test') && $mail->status === 'approved';
        });

        // Items received and vendor completes refund
        $return->update(['status' => ReturnRequest::STATUS_RECEIVED]);
        $this->actingAs($this->vendor)->patch("/vendor/returns/{$return->id}/complete", [
            'refund_amount' => 120.00,
            'vendor_notes' => 'Refund processed back to customer card.',
        ]);

        Mail::assertQueued(CustomerReturnStatusMail::class, function ($mail) {
            return $mail->hasTo('customer@client.test') && $mail->status === 'completed';
        });
    }
}
