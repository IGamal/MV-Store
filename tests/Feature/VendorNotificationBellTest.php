<?php

namespace Tests\Feature;

use App\Events\OrderCreated;
use App\Events\ReturnRequestCreated;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ReturnItem;
use App\Models\ReturnRequest;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class VendorNotificationBellTest extends TestCase
{
    use RefreshDatabase;

    protected User $vendor;
    protected Store $store;
    protected User $customer;
    protected Product $product;

    protected function setUp(): void
    {
        parent::setUp();

        $this->vendor = User::factory()->create([
            'role' => User::ROLE_VENDOR,
            'email' => 'vendor_bell@example.com',
        ]);

        $this->store = Store::create([
            'user_id' => $this->vendor->id,
            'name' => ['en' => 'Nexus Store', 'ar' => 'متجر نيكسوس'],
            'slug' => 'nexus-store',
            'commission_rate' => 10.00,
            'balance' => 0.00,
            'status' => 'approved',
        ]);

        $this->customer = User::factory()->create([
            'role' => User::ROLE_USER,
            'email' => 'customer_bell@example.com',
        ]);

        $category = Category::create([
            'name' => ['en' => 'Electronics', 'ar' => 'إلكترونيات'],
            'slug' => 'electronics',
            'order' => 1,
            'is_active' => true,
        ]);

        $brand = Brand::create([
            'name' => ['en' => 'TechBrand', 'ar' => 'تيك براند'],
            'slug' => 'techbrand',
            'is_active' => true,
        ]);

        $this->product = Product::create([
            'store_id' => $this->store->id,
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'name' => ['en' => 'Smart Speaker', 'ar' => 'مكبر ذكي'],
            'description' => ['en' => 'Smart Speaker Description', 'ar' => 'وصف المكبر الذكي'],
            'sku' => 'SKU-SPEAKER-001',
            'slug' => 'smart-speaker',
            'price' => 100.00,
            'stock_quantity' => 10,
            'status' => 'published',
        ]);
    }

    public function test_order_creation_creates_in_app_notification_for_vendor(): void
    {
        $order = Order::create([
            'user_id' => $this->customer->id,
            'order_number' => 'ORD-BELL-001',
            'status' => 'pending',
            'currency' => 'USD',
            'subtotal' => 100.00,
            'tax' => 5.00,
            'shipping_fee' => 10.00,
            'discount' => 0.00,
            'total' => 115.00,
            'payment_method' => 'cash_on_delivery',
            'payment_status' => 'unpaid',
            'shipping_address' => ['full_name' => 'John Doe', 'street_address' => '123 Main St'],
        ]);

        OrderItem::create([
            'order_id' => $order->id,
            'store_id' => $this->store->id,
            'product_id' => $this->product->id,
            'product_name' => ['en' => 'Smart Speaker', 'ar' => 'مكبر ذكي'],
            'price' => 100.00,
            'quantity' => 1,
            'vendor_commission_rate' => 10.00,
            'vendor_earning' => 90.00,
            'fulfillment_status' => 'pending',
        ]);

        // Dispatch OrderCreated event
        event(new OrderCreated($order));

        // Check vendor has notification
        $this->assertEquals(1, $this->vendor->unreadNotifications()->count());
        $notification = $this->vendor->unreadNotifications()->first();
        $this->assertEquals('order_created', $notification->data['type']);
        $this->assertEquals('ORD-BELL-001', $notification->data['order_number']);

        // Check Inertia shared notifications on vendor pages
        $response = $this->actingAs($this->vendor)->get('/vendor/returns');
        $response->assertOk();
        $response->assertInertia(fn ($page) =>
            $page->has('notifications')
                 ->where('notifications.unreadCount', 1)
                 ->has('notifications.list', 1)
        );
    }

    public function test_return_creation_creates_in_app_notification_for_vendor(): void
    {
        $order = Order::create([
            'user_id' => $this->customer->id,
            'order_number' => 'ORD-BELL-002',
            'status' => 'delivered',
            'delivered_at' => now(),
            'currency' => 'USD',
            'subtotal' => 100.00,
            'tax' => 5.00,
            'shipping_fee' => 10.00,
            'discount' => 0.00,
            'total' => 115.00,
            'payment_method' => 'cash_on_delivery',
            'payment_status' => 'paid',
            'shipping_address' => ['full_name' => 'John Doe', 'street_address' => '123 Main St'],
        ]);

        $orderItem = OrderItem::create([
            'order_id' => $order->id,
            'store_id' => $this->store->id,
            'product_id' => $this->product->id,
            'product_name' => ['en' => 'Smart Speaker', 'ar' => 'مكبر ذكي'],
            'price' => 100.00,
            'quantity' => 1,
            'vendor_commission_rate' => 10.00,
            'vendor_earning' => 90.00,
            'fulfillment_status' => 'delivered',
        ]);

        $return = ReturnRequest::create([
            'return_number' => 'RET-BELL-001',
            'user_id' => $this->customer->id,
            'order_id' => $order->id,
            'store_id' => $this->store->id,
            'status' => ReturnRequest::STATUS_PENDING,
            'reason' => 'damaged_or_defective',
            'preferred_resolution' => 'refund',
            'refund_amount' => 100.00,
            'requested_at' => now(),
        ]);

        ReturnItem::create([
            'return_request_id' => $return->id,
            'order_item_id' => $orderItem->id,
            'quantity' => 1,
            'price' => 100.00,
            'subtotal' => 100.00,
            'condition' => 'opened_like_new',
        ]);

        // Dispatch ReturnRequestCreated event
        event(new ReturnRequestCreated($return));

        // Check vendor has notification
        $this->assertEquals(1, $this->vendor->unreadNotifications()->count());
        $notification = $this->vendor->unreadNotifications()->first();
        $this->assertEquals('return_request_created', $notification->data['type']);
        $this->assertEquals('RET-BELL-001', $notification->data['return_number']);

        // Check Inertia shared notifications on vendor orders page
        $response = $this->actingAs($this->vendor)->get('/vendor/orders');
        $response->assertOk();
        $response->assertInertia(fn ($page) =>
            $page->has('notifications')
                 ->where('notifications.unreadCount', 1)
                 ->has('notifications.list', 1)
        );
    }

    public function test_vendor_can_mark_notification_as_read_and_mark_all_as_read(): void
    {
        $order = Order::create([
            'user_id' => $this->customer->id,
            'order_number' => 'ORD-BELL-NOTIF',
            'status' => 'delivered',
            'currency' => 'USD',
            'subtotal' => 100.00,
            'tax' => 5.00,
            'shipping_fee' => 10.00,
            'discount' => 0.00,
            'total' => 115.00,
            'payment_method' => 'cash_on_delivery',
            'payment_status' => 'paid',
            'shipping_address' => ['full_name' => 'John Doe', 'street_address' => '123 Main St'],
        ]);

        // Give vendor 2 notifications
        $this->vendor->notify(new \App\Notifications\VendorReturnRequestNotification(
            ReturnRequest::forceCreate([
                'return_number' => 'RET-NOTIF-1',
                'user_id' => $this->customer->id,
                'order_id' => $order->id,
                'store_id' => $this->store->id,
                'status' => 'pending',
                'reason' => 'other',
                'preferred_resolution' => 'refund',
                'refund_amount' => 50.00,
            ])
        ));

        $this->vendor->notify(new \App\Notifications\VendorReturnRequestNotification(
            ReturnRequest::forceCreate([
                'return_number' => 'RET-NOTIF-2',
                'user_id' => $this->customer->id,
                'order_id' => $order->id,
                'store_id' => $this->store->id,
                'status' => 'pending',
                'reason' => 'other',
                'preferred_resolution' => 'refund',
                'refund_amount' => 75.00,
            ])
        ));

        $this->assertEquals(2, $this->vendor->unreadNotifications()->count());

        $firstNotification = $this->vendor->unreadNotifications()->first();

        // 1. Mark single notification as read
        $res = $this->actingAs($this->vendor)->patch("/notifications/{$firstNotification->id}/read", [
            'redirect_url' => '/vendor/returns',
        ]);
        $res->assertRedirect('/vendor/returns');
        $this->assertEquals(1, $this->vendor->fresh()->unreadNotifications()->count());

        // 1b. Test GET notifications.go route redirects to target URL and marks read
        $secondNotification = $this->vendor->fresh()->unreadNotifications()->first();
        $resGo = $this->actingAs($this->vendor)->get("/notifications/{$secondNotification->id}/go");
        $resGo->assertRedirect('/vendor/returns/RET-NOTIF-2');
        $this->assertEquals(0, $this->vendor->fresh()->unreadNotifications()->count());

        // Re-notify to test mark all
        $this->vendor->notify(new \App\Notifications\VendorReturnRequestNotification(
            ReturnRequest::forceCreate([
                'return_number' => 'RET-NOTIF-3',
                'user_id' => $this->customer->id,
                'order_id' => $order->id,
                'store_id' => $this->store->id,
                'status' => 'pending',
                'reason' => 'other',
                'preferred_resolution' => 'refund',
                'refund_amount' => 30.00,
            ])
        ));

        // 2. Mark all as read
        $resAll = $this->actingAs($this->vendor)->post('/notifications/mark-all-read');
        $resAll->assertRedirect();
        $this->assertEquals(0, $this->vendor->fresh()->unreadNotifications()->count());
    }
}
