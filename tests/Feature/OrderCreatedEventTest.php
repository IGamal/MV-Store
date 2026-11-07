<?php

namespace Tests\Feature;

use App\Events\OrderCreated;
use App\Listeners\OrderCreated as OrderCreatedListener;
use App\Mail\OrderConfirmationMail;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use App\Notifications\VendorOrderCreatedNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class OrderCreatedEventTest extends TestCase
{
    use RefreshDatabase;

    private User $customer;
    private User $vendorA;
    private User $vendorB;
    private Store $storeA;
    private Store $storeB;
    private Product $productA;
    private Product $productB;

    protected function setUp(): void
    {
        parent::setUp();

        $this->customer = User::factory()->create([
            'role' => User::ROLE_USER,
            'email' => 'buyer@example.com',
            'name' => 'John Buyer',
        ]);

        // Vendor A & Store A
        $this->vendorA = User::factory()->create([
            'role' => User::ROLE_VENDOR,
            'email' => 'vendorA@example.com',
            'name' => 'Vendor Alpha',
        ]);
        $this->storeA = Store::create([
            'user_id' => $this->vendorA->id,
            'name' => ['en' => 'Store Alpha', 'ar' => 'متجر ألفا'],
            'slug' => 'store-alpha',
            'status' => 'approved',
            'commission_rate' => 10.00,
        ]);

        // Vendor B & Store B
        $this->vendorB = User::factory()->create([
            'role' => User::ROLE_VENDOR,
            'email' => 'vendorB@example.com',
            'name' => 'Vendor Beta',
        ]);
        $this->storeB = Store::create([
            'user_id' => $this->vendorB->id,
            'name' => ['en' => 'Store Beta', 'ar' => 'متجر بيتا'],
            'slug' => 'store-beta',
            'status' => 'approved',
            'commission_rate' => 15.00,
        ]);

        $category = Category::create([
            'name' => ['en' => 'Electronics', 'ar' => 'إلكترونيات'],
            'slug' => 'electronics',
            'is_active' => true,
        ]);

        $this->productA = Product::create([
            'store_id' => $this->storeA->id,
            'category_id' => $category->id,
            'name' => ['en' => 'Smart Watch A', 'ar' => 'ساعة ذكية أ'],
            'slug' => 'smart-watch-a',
            'description' => ['en' => 'Desc A', 'ar' => 'وصف أ'],
            'sku' => 'WATCH-A',
            'price' => 100.00,
            'stock_quantity' => 10,
            'status' => 'published',
        ]);

        $this->productB = Product::create([
            'store_id' => $this->storeB->id,
            'category_id' => $category->id,
            'name' => ['en' => 'Wireless Headphones B', 'ar' => 'سماعات لاسلكية ب'],
            'slug' => 'wireless-headphones-b',
            'description' => ['en' => 'Desc B', 'ar' => 'وصف ب'],
            'sku' => 'HDPH-B',
            'price' => 200.00,
            'stock_quantity' => 10,
            'status' => 'published',
        ]);
    }

    public function test_checkout_dispatches_order_created_event(): void
    {
        Event::fake([OrderCreated::class]);

        $payload = [
            'items' => [
                [
                    'id' => $this->productA->id,
                    'quantity' => 1,
                ],
            ],
            'shipping_type' => 'regular',
            'shipping_address' => [
                'full_name' => 'John Buyer',
                'phone' => '+1 555-0199',
                'country' => 'United States',
                'city' => 'Los Angeles',
                'street_address' => '742 Evergreen Terrace',
            ],
            'payment_method' => 'cash_on_delivery',
        ];

        $response = $this->actingAs($this->customer)->post('/checkout', $payload);

        $response->assertRedirect();

        Event::assertDispatched(OrderCreated::class, function ($event) {
            return $event->order->user_id === $this->customer->id;
        });
    }

    public function test_order_created_listener_sends_confirmation_email_to_customer(): void
    {
        Mail::fake();

        $order = Order::create([
            'user_id' => $this->customer->id,
            'order_number' => 'ORD-TEST-001',
            'status' => 'pending',
            'currency' => 'USD',
            'subtotal' => 100.00,
            'shipping_fee' => 10.00,
            'tax' => 5.00,
            'discount' => 0.00,
            'total' => 115.00,
            'payment_method' => 'cash_on_delivery',
            'shipping_address' => [
                'full_name' => 'John Buyer',
                'phone' => '+1 555-0199',
                'country' => 'United States',
                'city' => 'Los Angeles',
                'street_address' => '742 Evergreen Terrace',
            ],
        ]);

        OrderItem::create([
            'order_id' => $order->id,
            'store_id' => $this->storeA->id,
            'product_id' => $this->productA->id,
            'product_name' => $this->productA->name,
            'price' => 100.00,
            'quantity' => 1,
            'vendor_commission_rate' => 10.00,
            'vendor_earning' => 90.00,
        ]);

        $listener = new OrderCreatedListener();
        $listener->handle(new OrderCreated($order));

        Mail::assertQueued(OrderConfirmationMail::class, function ($mail) {
            return $mail->hasTo('buyer@example.com') &&
                   $mail->order->order_number === 'ORD-TEST-001';
        });
    }

    public function test_order_created_listener_sends_notification_to_all_participating_vendors(): void
    {
        Notification::fake();

        $order = Order::create([
            'user_id' => $this->customer->id,
            'order_number' => 'ORD-MULTI-999',
            'status' => 'pending',
            'currency' => 'USD',
            'subtotal' => 300.00,
            'shipping_fee' => 10.00,
            'tax' => 15.00,
            'discount' => 0.00,
            'total' => 325.00,
            'payment_method' => 'credit_card',
            'shipping_address' => [
                'full_name' => 'John Buyer',
                'phone' => '+1 555-0199',
                'country' => 'United States',
                'city' => 'Los Angeles',
                'street_address' => '742 Evergreen Terrace',
            ],
        ]);

        // Item from Store Alpha
        OrderItem::create([
            'order_id' => $order->id,
            'store_id' => $this->storeA->id,
            'product_id' => $this->productA->id,
            'product_name' => $this->productA->name,
            'price' => 100.00,
            'quantity' => 1,
            'vendor_commission_rate' => 10.00,
            'vendor_earning' => 90.00,
        ]);

        // Item from Store Beta
        OrderItem::create([
            'order_id' => $order->id,
            'store_id' => $this->storeB->id,
            'product_id' => $this->productB->id,
            'product_name' => $this->productB->name,
            'price' => 200.00,
            'quantity' => 1,
            'vendor_commission_rate' => 15.00,
            'vendor_earning' => 170.00,
        ]);

        $listener = new OrderCreatedListener();
        $listener->handle(new OrderCreated($order));

        // Both Vendor Alpha and Vendor Beta should receive notifications
        Notification::assertSentTo($this->vendorA, VendorOrderCreatedNotification::class, function ($notification) {
            return $notification->order->order_number === 'ORD-MULTI-999' &&
                   $notification->store->id === $this->storeA->id;
        });

        Notification::assertSentTo($this->vendorB, VendorOrderCreatedNotification::class, function ($notification) {
            return $notification->order->order_number === 'ORD-MULTI-999' &&
                   $notification->store->id === $this->storeB->id;
        });
    }

    public function test_vendor_order_created_notification_stores_in_database(): void
    {
        $order = Order::create([
            'user_id' => $this->customer->id,
            'order_number' => 'ORD-DB-NOTIF-01',
            'status' => 'pending',
            'currency' => 'USD',
            'subtotal' => 100.00,
            'shipping_fee' => 10.00,
            'tax' => 5.00,
            'discount' => 0.00,
            'total' => 115.00,
            'payment_method' => 'cash_on_delivery',
            'shipping_address' => [
                'full_name' => 'John Buyer',
                'phone' => '+1 555-0199',
                'country' => 'United States',
                'city' => 'Los Angeles',
                'street_address' => '742 Evergreen Terrace',
            ],
        ]);

        OrderItem::create([
            'order_id' => $order->id,
            'store_id' => $this->storeA->id,
            'product_id' => $this->productA->id,
            'product_name' => $this->productA->name,
            'price' => 100.00,
            'quantity' => 1,
            'vendor_commission_rate' => 10.00,
            'vendor_earning' => 90.00,
        ]);

        // Run listener without mocking notification
        $listener = new OrderCreatedListener();
        $listener->handle(new OrderCreated($order));

        $this->assertDatabaseHas('notifications', [
            'notifiable_type' => User::class,
            'notifiable_id' => $this->vendorA->id,
            'type' => VendorOrderCreatedNotification::class,
        ]);

        $notification = $this->vendorA->notifications()->first();
        $this->assertNotNull($notification);
        $this->assertEquals('ORD-DB-NOTIF-01', $notification->data['order_number']);
        $this->assertEquals(90.00, $notification->data['vendor_earnings']);
    }
}
