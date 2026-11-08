<?php

namespace Tests\Feature;

use App\Events\OrderCreated;
use App\Events\ProductStatusUpdated;
use App\Events\ReturnRequestCreated;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ReturnItem;
use App\Models\ReturnRequest;
use App\Models\Review;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RealtimeNotificationTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private User $vendor;
    private Store $store;
    private User $customer;
    private Category $category;
    private Product $product;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create([
            'role' => User::ROLE_ADMIN,
            'email' => 'admin@mv-store.com',
        ]);

        $this->vendor = User::factory()->create([
            'role' => User::ROLE_VENDOR,
            'email' => 'vendor@mv-store.com',
            'name' => 'Tariq Al-Mansoor',
        ]);

        $this->store = Store::create([
            'user_id' => $this->vendor->id,
            'name' => ['en' => 'Apex Audio Labs', 'ar' => 'معامل أيبكس للصوتيات'],
            'slug' => 'apex-audio-labs',
            'status' => 'approved',
            'commission_rate' => 10.00,
            'balance' => 0.00,
        ]);

        $this->customer = User::factory()->create([
            'role' => User::ROLE_USER,
            'email' => 'buyer@example.com',
            'name' => 'Sara Buyer',
        ]);

        $this->category = Category::create([
            'name' => ['en' => 'Audio Gear', 'ar' => 'أجهزة صوتية'],
            'slug' => 'audio-gear',
            'is_active' => true,
        ]);

        $this->product = Product::create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'name' => ['en' => 'Studio Monitor 5X', 'ar' => 'سماعات استوديو 5X'],
            'description' => ['en' => 'Studio Monitor Description', 'ar' => 'وصف سماعات الاستوديو'],
            'slug' => 'studio-monitor-5x',
            'sku' => 'APEX-MON-001',
            'price' => 250.00,
            'stock_quantity' => 20,
            'status' => 'published',
        ]);
    }

    public function test_realtime_unread_endpoint_returns_json_for_authenticated_user(): void
    {
        $response = $this->actingAs($this->admin)->getJson('/notifications/unread');

        $response->assertOk();
        $response->assertJsonStructure([
            'unreadCount',
            'notifications',
        ]);
        $response->assertJson(['unreadCount' => 0]);
    }

    public function test_vendor_creating_store_notifies_admins_in_realtime(): void
    {
        $response = $this->actingAs($this->vendor)->post('/vendor/stores', [
            'name_en' => 'Tech Horizon Studio',
            'name_ar' => 'استوديو أفق التقنية',
            'email' => 'horizon@tech.com',
        ]);

        $response->assertRedirect('/vendor/stores');

        $this->assertEquals(1, $this->admin->unreadNotifications()->count());
        $notif = $this->admin->unreadNotifications()->first();
        $this->assertEquals('store_created', $notif->data['type']);
        $this->assertStringContainsString('Tech Horizon Studio', $notif->data['title']);

        // Check realtime unread poll returns it
        $pollResponse = $this->actingAs($this->admin)->getJson('/notifications/unread');
        $pollResponse->assertOk();
        $pollResponse->assertJson(['unreadCount' => 1]);
        $this->assertEquals('store_created', $pollResponse->json('latestNotification.type'));
    }

    public function test_vendor_updating_store_notifies_admins(): void
    {
        $response = $this->actingAs($this->vendor)->put("/vendor/stores/{$this->store->id}", [
            'name_en' => 'Apex Audio Labs Updated',
            'name_ar' => 'معامل أيبكس المحدثة',
            'description_en' => 'Updated high fidelity description',
        ]);

        $response->assertRedirect();

        $this->assertEquals(1, $this->admin->unreadNotifications()->count());
        $notif = $this->admin->unreadNotifications()->first();
        $this->assertEquals('store_updated', $notif->data['type']);
        $this->assertStringContainsString('Apex Audio Labs Updated', $notif->data['title']);
    }

    public function test_vendor_creating_product_notifies_admins_with_direct_product_link(): void
    {
        $response = $this->actingAs($this->vendor)->post('/vendor/products', [
            'store_id' => $this->store->id,
            'name_en' => 'Wireless Pro Microphone',
            'name_ar' => 'ميكروفون لاسلكي احترافي',
            'description_en' => 'Broadcast quality wireless dynamic microphone.',
            'description_ar' => 'ميكروفون ديناميكي لاسلكي بجودة بث.',
            'category_id' => $this->category->id,
            'price' => 180.00,
            'stock_quantity' => 15,
            'sku' => 'MIC-WPRO-001',
        ]);

        $response->assertRedirect();

        $this->assertEquals(1, $this->admin->unreadNotifications()->count());
        $notif = $this->admin->unreadNotifications()->first();
        $this->assertEquals('product_created', $notif->data['type']);
        $this->assertStringContainsString('Wireless Pro Microphone', $notif->data['title']);
        $this->assertStringContainsString('/admin/products/', $notif->data['url']);
    }

    public function test_customer_creating_review_notifies_admins_for_moderation(): void
    {
        $response = $this->actingAs($this->customer)->post("/products/{$this->product->id}/reviews", [
            'rating' => 5,
            'comment' => 'Exceptional audio clarity and stunning build quality!',
        ]);

        $response->assertRedirect();

        $this->assertEquals(1, $this->admin->unreadNotifications()->count());
        $notif = $this->admin->unreadNotifications()->first();
        $this->assertEquals('review_created', $notif->data['type']);
        $this->assertEquals('/admin/reviews', $notif->data['url']);
    }

    public function test_customer_editing_review_notifies_admins(): void
    {
        $review = Review::create([
            'user_id' => $this->customer->id,
            'product_id' => $this->product->id,
            'rating' => 4,
            'comment' => 'Initial comment that customer decided to change.',
            'is_approved' => true,
        ]);

        $response = $this->actingAs($this->customer)->put("/reviews/{$review->id}", [
            'rating' => 5,
            'comment' => 'Updated comment: absolutely blown away after 2 weeks of use!',
        ]);

        $response->assertRedirect();

        $this->assertEquals(1, $this->admin->unreadNotifications()->count());
        $notif = $this->admin->unreadNotifications()->first();
        $this->assertEquals('review_updated', $notif->data['type']);
    }

    public function test_order_created_notifies_both_admin_and_vendor(): void
    {
        $order = Order::create([
            'user_id' => $this->customer->id,
            'order_number' => 'ORD-RT-999',
            'status' => 'pending',
            'currency' => 'USD',
            'subtotal' => 250.00,
            'tax' => 12.50,
            'shipping_fee' => 15.00,
            'discount' => 0.00,
            'total' => 277.50,
            'payment_method' => 'cash_on_delivery',
            'payment_status' => 'unpaid',
            'shipping_address' => ['full_name' => 'Sara Buyer', 'street_address' => '456 Ocean Ave'],
        ]);

        OrderItem::create([
            'order_id' => $order->id,
            'store_id' => $this->store->id,
            'product_id' => $this->product->id,
            'product_name' => ['en' => 'Studio Monitor 5X', 'ar' => 'سماعات استوديو 5X'],
            'price' => 250.00,
            'quantity' => 1,
            'vendor_commission_rate' => 10.00,
            'vendor_earning' => 225.00,
            'fulfillment_status' => 'pending',
        ]);

        event(new OrderCreated($order));

        // Vendor gets in-app notification
        $this->assertEquals(1, $this->vendor->unreadNotifications()->count());
        $vendorNotif = $this->vendor->unreadNotifications()->first();
        $this->assertEquals('order_created', $vendorNotif->data['type']);
        $this->assertEquals('ORD-RT-999', $vendorNotif->data['order_number']);

        // Admin also gets in-app notification
        $this->assertEquals(1, $this->admin->unreadNotifications()->count());
        $adminNotif = $this->admin->unreadNotifications()->first();
        $this->assertEquals('order_created', $adminNotif->data['type']);
        $this->assertStringContainsString('ORD-RT-999', $adminNotif->data['title']);
    }

    public function test_return_request_created_notifies_both_admin_and_vendor(): void
    {
        $order = Order::create([
            'user_id' => $this->customer->id,
            'order_number' => 'ORD-RT-888',
            'status' => 'delivered',
            'delivered_at' => now(),
            'currency' => 'USD',
            'subtotal' => 250.00,
            'tax' => 12.50,
            'shipping_fee' => 15.00,
            'discount' => 0.00,
            'total' => 277.50,
            'payment_method' => 'cash_on_delivery',
            'payment_status' => 'paid',
            'shipping_address' => ['full_name' => 'Sara Buyer', 'street_address' => '456 Ocean Ave'],
        ]);

        $orderItem = OrderItem::create([
            'order_id' => $order->id,
            'store_id' => $this->store->id,
            'product_id' => $this->product->id,
            'product_name' => ['en' => 'Studio Monitor 5X', 'ar' => 'سماعات استوديو 5X'],
            'price' => 250.00,
            'quantity' => 1,
            'vendor_commission_rate' => 10.00,
            'vendor_earning' => 225.00,
            'fulfillment_status' => 'delivered',
        ]);

        $return = ReturnRequest::create([
            'return_number' => 'RET-RT-111',
            'user_id' => $this->customer->id,
            'order_id' => $order->id,
            'store_id' => $this->store->id,
            'status' => ReturnRequest::STATUS_PENDING,
            'reason' => 'damaged_or_defective',
            'preferred_resolution' => 'refund',
            'refund_amount' => 250.00,
            'requested_at' => now(),
        ]);

        ReturnItem::create([
            'return_request_id' => $return->id,
            'order_item_id' => $orderItem->id,
            'quantity' => 1,
            'price' => 250.00,
            'subtotal' => 250.00,
            'condition' => 'opened_like_new',
        ]);

        event(new ReturnRequestCreated($return));

        // Vendor notified
        $this->assertEquals(1, $this->vendor->unreadNotifications()->count());
        $this->assertEquals('return_request_created', $this->vendor->unreadNotifications()->first()->data['type']);

        // Admin notified
        $this->assertEquals(1, $this->admin->unreadNotifications()->count());
        $adminNotif = $this->admin->unreadNotifications()->first();
        $this->assertEquals('return_requested', $adminNotif->data['type']);
        $this->assertStringContainsString('RET-RT-111', $adminNotif->data['title']);
    }

    public function test_admin_approving_or_declining_product_notifies_vendor(): void
    {
        $pendingProduct = Product::create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'name' => ['en' => 'Pending Headphones', 'ar' => 'سماعات قيد الانتظار'],
            'description' => ['en' => 'Pending Description', 'ar' => 'وصف قيد الانتظار'],
            'slug' => 'pending-headphones',
            'sku' => 'HD-PEND-001',
            'price' => 120.00,
            'stock_quantity' => 10,
            'status' => 'draft',
        ]);

        // 1. Approve
        event(new ProductStatusUpdated($pendingProduct, 'published'));

        $this->assertEquals(1, $this->vendor->unreadNotifications()->count());
        $notif = $this->vendor->unreadNotifications()->first();
        $this->assertEquals('product_approved', $notif->data['type']);
        $this->assertStringContainsString('Pending Headphones', $notif->data['title']);

        // 2. Decline
        event(new ProductStatusUpdated($pendingProduct, 'declined', 'Incomplete technical specifications.'));

        $this->assertEquals(2, $this->vendor->unreadNotifications()->count());
        $declineNotif = $this->vendor->unreadNotifications()->get()->last();
        $this->assertEquals('product_declined', $declineNotif->data['type']);
        $this->assertStringContainsString('Incomplete technical specifications', $declineNotif->data['message']);
    }

    public function test_admin_updating_store_status_notifies_vendor(): void
    {
        $response = $this->actingAs($this->admin)->patch("/admin/stores/{$this->store->id}/status", [
            'status' => 'suspended',
        ]);

        $response->assertRedirect();

        $this->assertEquals(1, $this->vendor->unreadNotifications()->count());
        $notif = $this->vendor->unreadNotifications()->first();
        $this->assertEquals('store_status_updated', $notif->data['type']);
        $this->assertStringContainsString('SUSPENDED', $notif->data['message']);
    }

    public function test_admin_approving_review_notifies_vendor(): void
    {
        $review = Review::create([
            'user_id' => $this->customer->id,
            'product_id' => $this->product->id,
            'rating' => 5,
            'comment' => 'Best studio monitors on the market!',
            'is_approved' => false,
        ]);

        $response = $this->actingAs($this->admin)->patch("/admin/reviews/{$review->id}/toggle-approval");
        $response->assertRedirect();

        $this->assertEquals(1, $this->vendor->unreadNotifications()->count());
        $notif = $this->vendor->unreadNotifications()->first();
        $this->assertEquals('review_approved', $notif->data['type']);
        $this->assertStringContainsString('Studio Monitor 5X', $notif->data['title']);
    }
}
