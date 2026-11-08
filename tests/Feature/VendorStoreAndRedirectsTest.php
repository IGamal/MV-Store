<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ReturnRequest;
use App\Models\ReturnRequestItem;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class VendorStoreAndRedirectsTest extends TestCase
{
    use RefreshDatabase;

    public function test_vendor_can_view_stores_index(): void
    {
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Store One', 'ar' => 'متجر 1'],
            'slug' => 'store-one',
            'status' => 'approved',
        ]);

        $response = $this->actingAs($vendor)->get('/vendor/stores');
        $response->assertOk();
    }

    public function test_vendor_can_create_multiple_storefronts(): void
    {
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);

        // Create first storefront
        $response = $this->actingAs($vendor)->post('/vendor/stores', [
            'name_en' => 'First Tech Store',
            'name_ar' => 'المتجر التقني الأول',
            'description_en' => 'First gadgets store',
            'description_ar' => 'متجر الأجهزة الأول',
            'email' => 'tech1@example.com',
            'phone' => '1234567890',
        ]);

        $response->assertRedirect('/vendor/stores');
        $this->assertDatabaseHas('stores', [
            'user_id' => $vendor->id,
            'slug' => 'first-tech-store',
            'status' => 'pending',
        ]);

        // Create second storefront
        $response2 = $this->actingAs($vendor)->post('/vendor/stores', [
            'name_en' => 'Second Audio Store',
            'name_ar' => 'متجر الصوتيات الثاني',
            'description_en' => 'Premium sound store',
            'description_ar' => 'متجر صوتيات متميز',
            'email' => 'audio2@example.com',
            'phone' => '0987654321',
        ]);

        $response2->assertRedirect('/vendor/stores');
        $this->assertDatabaseHas('stores', [
            'user_id' => $vendor->id,
            'slug' => 'second-audio-store',
        ]);

        $this->assertCount(2, $vendor->stores);
    }

    public function test_vendor_can_choose_target_store_when_creating_product(): void
    {
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $store1 = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Store One', 'ar' => 'متجر واحد'],
            'slug' => 'store-one',
            'status' => 'approved',
        ]);
        $store2 = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Store Two', 'ar' => 'متجر اثنان'],
            'slug' => 'store-two',
            'status' => 'approved',
        ]);
        $category = Category::create(['name' => ['en' => 'Tech', 'ar' => 'تقنية'], 'slug' => 'tech']);

        $response = $this->actingAs($vendor)->post('/vendor/products', [
            'store_id' => $store2->id,
            'name_en' => 'Noise Cancelling Buds',
            'name_ar' => 'سماعات عازلة للضوضاء',
            'description_en' => 'High fidelity sound',
            'description_ar' => 'صوت عالي الدقة',
            'category_id' => $category->id,
            'sku' => 'BUDS-STORE-2',
            'price' => 59.99,
            'stock_quantity' => 20,
        ]);

        $response->assertRedirect();
        $product = Product::where('sku', 'BUDS-STORE-2')->first();
        $this->assertNotNull($product);
        $this->assertEquals($store2->id, $product->store_id);
    }

    public function test_vendor_cannot_assign_product_to_another_vendors_store(): void
    {
        $vendor1 = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $vendor2 = User::factory()->create(['role' => User::ROLE_VENDOR]);

        $otherStore = Store::create([
            'user_id' => $vendor2->id,
            'name' => ['en' => 'Other Store', 'ar' => 'متجر آخر'],
            'slug' => 'other-store',
            'status' => 'approved',
        ]);
        $category = Category::create(['name' => ['en' => 'Tech', 'ar' => 'تقنية'], 'slug' => 'tech-2']);

        $response = $this->actingAs($vendor1)->post('/vendor/products', [
            'store_id' => $otherStore->id,
            'name_en' => 'Sneaky Product',
            'name_ar' => 'منتج متسلل',
            'description_en' => 'Attempting cross-store creation',
            'description_ar' => 'محاولة إضافة لمتجر آخر',
            'category_id' => $category->id,
            'sku' => 'SNEAKY-01',
            'price' => 10.00,
            'stock_quantity' => 5,
        ]);

        $response->assertStatus(403);
    }

    public function test_vendor_can_update_own_storefront(): void
    {
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Original Name', 'ar' => 'الاسم الأصلي'],
            'slug' => 'original-name',
            'status' => 'approved',
        ]);

        $response = $this->actingAs($vendor)->put("/vendor/stores/{$store->id}", [
            'name_en' => 'Updated Store Name',
            'name_ar' => 'اسم المتجر المحدث',
            'description_en' => 'New description',
            'email' => 'updated@store.com',
            'phone' => '1122334455',
        ]);

        $response->assertRedirect();
        $store->refresh();
        $this->assertEquals('Updated Store Name', $store->name['en']);
        $this->assertEquals('اسم المتجر المحدث', $store->name['ar']);
        $this->assertEquals('updated@store.com', $store->email);
    }

    public function test_vendor_can_delete_storefront_when_multiple_exist(): void
    {
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $store1 = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Keep Store', 'ar' => 'متجر مستمر'],
            'slug' => 'keep-store',
            'status' => 'approved',
        ]);
        $store2 = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Delete Store', 'ar' => 'متجر للحذف'],
            'slug' => 'delete-store',
            'status' => 'approved',
        ]);

        $response = $this->actingAs($vendor)->delete("/vendor/stores/{$store2->id}");
        $response->assertRedirect('/vendor/stores');
        $this->assertSoftDeleted('stores', ['id' => $store2->id]);
        $this->assertDatabaseHas('stores', [
            'id' => $store2->id,
            'status' => 'deleted',
        ]);
        $this->assertDatabaseHas('stores', ['id' => $store1->id]);
    }

    public function test_vendor_deleting_storefront_soft_deletes_products_and_admin_can_restore_it(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);

        $primaryStore = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Primary Store', 'ar' => 'المتجر الرئيسي'],
            'slug' => 'primary-store',
            'status' => 'approved',
        ]);

        $storeToDrop = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Store To Drop', 'ar' => 'متجر للإلغاء'],
            'slug' => 'store-to-drop',
            'status' => 'approved',
        ]);

        $category = Category::factory()->create();

        $product1 = Product::create([
            'store_id' => $storeToDrop->id,
            'category_id' => $category->id,
            'name' => ['en' => 'Product Alpha', 'ar' => 'منتج ألفا'],
            'description' => ['en' => 'Desc A', 'ar' => 'وصف أ'],
            'slug' => 'product-alpha',
            'sku' => 'SKU-ALP-01',
            'price' => 50.00,
            'stock_quantity' => 20,
            'status' => 'published',
        ]);

        $product2 = Product::create([
            'store_id' => $storeToDrop->id,
            'category_id' => $category->id,
            'name' => ['en' => 'Product Beta', 'ar' => 'منتج بيتا'],
            'description' => ['en' => 'Desc B', 'ar' => 'وصف ب'],
            'slug' => 'product-beta',
            'sku' => 'SKU-BET-02',
            'price' => 80.00,
            'stock_quantity' => 15,
            'status' => 'published',
        ]);

        // 1. Vendor deletes the store
        $response = $this->actingAs($vendor)->delete("/vendor/stores/{$storeToDrop->id}");
        $response->assertRedirect('/vendor/stores');

        // Verify store status is 'deleted' and soft-deleted
        $this->assertSoftDeleted('stores', ['id' => $storeToDrop->id]);
        $this->assertEquals('deleted', $storeToDrop->fresh()->status);

        // Verify products are soft-deleted
        $this->assertSoftDeleted('products', ['id' => $product1->id]);
        $this->assertSoftDeleted('products', ['id' => $product2->id]);
        $this->assertEquals(0, Product::where('store_id', $storeToDrop->id)->count());
        $this->assertEquals(2, Product::withTrashed()->where('store_id', $storeToDrop->id)->count());

        // 2. Admin restores the storefront
        $restoreResponse = $this->actingAs($admin)->post("/admin/stores/{$storeToDrop->id}/restore");
        $restoreResponse->assertRedirect();

        // Verify store is restored
        $this->assertNotSoftDeleted('stores', ['id' => $storeToDrop->id]);
        $this->assertEquals('pending', $storeToDrop->fresh()->status);

        // Verify all products are restored
        $this->assertNotSoftDeleted('products', ['id' => $product1->id]);
        $this->assertNotSoftDeleted('products', ['id' => $product2->id]);
        $this->assertEquals(2, Product::where('store_id', $storeToDrop->id)->count());
    }

    public function test_vendor_cannot_delete_their_only_storefront(): void
    {
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $onlyStore = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Only Store', 'ar' => 'المتجر الوحيد'],
            'slug' => 'only-store',
            'status' => 'approved',
        ]);

        $response = $this->actingAs($vendor)->delete("/vendor/stores/{$onlyStore->id}");
        $response->assertSessionHas('error');
        $this->assertDatabaseHas('stores', ['id' => $onlyStore->id]);
    }

    public function test_vendor_can_filter_products_by_storefront(): void
    {
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $storeA = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Store A', 'ar' => 'متجر أ'],
            'slug' => 'store-a',
            'status' => 'approved',
        ]);
        $storeB = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Store B', 'ar' => 'متجر ب'],
            'slug' => 'store-b',
            'status' => 'approved',
        ]);
        $category = Category::create(['name' => ['en' => 'Cat', 'ar' => 'قسم'], 'slug' => 'cat']);

        Product::create([
            'store_id' => $storeA->id,
            'category_id' => $category->id,
            'name' => ['en' => 'Product A', 'ar' => 'منتج أ'],
            'slug' => 'product-a',
            'description' => ['en' => 'Desc A', 'ar' => 'وصف أ'],
            'sku' => 'SKU-A',
            'price' => 10,
            'stock_quantity' => 5,
        ]);

        Product::create([
            'store_id' => $storeB->id,
            'category_id' => $category->id,
            'name' => ['en' => 'Product B', 'ar' => 'منتج ب'],
            'slug' => 'product-b',
            'description' => ['en' => 'Desc B', 'ar' => 'وصف ب'],
            'sku' => 'SKU-B',
            'price' => 20,
            'stock_quantity' => 10,
        ]);

        // Filter by store B
        $response = $this->actingAs($vendor)->get("/vendor/products?store_id={$storeB->id}");
        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('vendor/products/index')
            ->has('products', 1)
            ->where('products.0.sku', 'SKU-B')
            ->where('selectedStoreId', $storeB->id)
        );
    }

    public function test_vendor_dashboard_aggregates_multiple_storefronts(): void
    {
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Store One', 'ar' => 'متجر واحد'],
            'slug' => 'store-one-dash',
            'status' => 'approved',
            'balance' => 100.00,
        ]);
        Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Store Two', 'ar' => 'متجر اثنان'],
            'slug' => 'store-two-dash',
            'status' => 'approved',
            'balance' => 250.00,
        ]);

        $response = $this->actingAs($vendor)->get('/vendor/dashboard');
        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('vendor/dashboard')
            ->has('stores', 2)
            ->where('stats.totalStores', 2)
            ->where('stats.storeBalance', fn ($balance) => (float) $balance === 350.0)
        );
    }

    public function test_admin_can_view_order_show_page_and_update_status(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $customer = User::factory()->create(['role' => User::ROLE_USER]);
        $order = Order::create([
            'user_id' => $customer->id,
            'order_number' => 'ORD-TEST-9988',
            'status' => 'pending',
            'currency' => 'USD',
            'subtotal' => 100,
            'shipping_fee' => 10,
            'total' => 110,
            'payment_method' => 'card',
            'payment_status' => 'paid',
            'shipping_address' => ['street' => '123 Main St', 'city' => 'Metropolis', 'country' => 'USA'],
        ]);

        // Admin visits show page with view-only inspection access
        $response = $this->actingAs($admin)->get("/admin/orders/{$order->order_number}");
        $response->assertStatus(200);

        // Admin has no mutation action endpoint on orders (managed solely by vendor)
        $patchResponse = $this->actingAs($admin)->patch("/admin/orders/{$order->id}/status", [
            'status' => 'processing',
        ]);
        $patchResponse->assertStatus(404);
        $order->refresh();
        $this->assertEquals('pending', $order->status);
    }

    public function test_vendor_can_view_own_order_show_page_and_update_item_status(): void
    {
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Tech Store', 'ar' => 'متجر التقنية'],
            'slug' => 'tech-store',
            'status' => 'approved',
        ]);
        $customer = User::factory()->create(['role' => User::ROLE_USER]);

        $order = Order::create([
            'user_id' => $customer->id,
            'order_number' => 'ORD-VENDOR-1122',
            'status' => 'pending',
            'currency' => 'USD',
            'subtotal' => 50,
            'shipping_fee' => 5,
            'total' => 55,
            'payment_method' => 'cash_on_delivery',
            'payment_status' => 'unpaid',
            'shipping_address' => ['street' => '123 Main St', 'city' => 'Metropolis', 'country' => 'USA'],
        ]);

        $category = Category::create(['name' => ['en' => 'Cat', 'ar' => 'قسم'], 'slug' => 'cat-order']);
        $product = Product::create([
            'store_id' => $store->id,
            'category_id' => $category->id,
            'name' => ['en' => 'Webcam HD', 'ar' => 'كاميرا ويب'],
            'description' => ['en' => 'Webcam HD desc', 'ar' => 'وصف الكاميرا'],
            'slug' => 'webcam-hd',
            'sku' => 'CAM-HD-1',
            'price' => 50,
            'stock_quantity' => 10,
            'status' => 'published',
        ]);

        $orderItem = OrderItem::create([
            'order_id' => $order->id,
            'product_id' => $product->id,
            'store_id' => $store->id,
            'product_name' => ['en' => 'Webcam HD', 'ar' => 'كاميرا ويب'],
            'price' => 50,
            'quantity' => 1,
            'vendor_earning' => 45,
            'fulfillment_status' => 'pending',
        ]);

        // Vendor visits order show page
        $response = $this->actingAs($vendor)->get("/vendor/orders/{$order->order_number}");
        $response->assertStatus(200);

        // Vendor accepts order
        $acceptResponse = $this->actingAs($vendor)->patch("/vendor/orders/{$orderItem->id}/accept");
        $acceptResponse->assertRedirect();
        $orderItem->refresh();
        $this->assertEquals('processing', $orderItem->fulfillment_status);

        // Vendor ships order
        $shipResponse = $this->actingAs($vendor)->patch("/vendor/orders/{$orderItem->id}/ship");
        $shipResponse->assertRedirect();
        $orderItem->refresh();
        $this->assertEquals('shipped', $orderItem->fulfillment_status);
    }

    public function test_admin_can_view_returns_read_only(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Store R', 'ar' => 'متجر ار'],
            'slug' => 'store-r',
            'status' => 'approved',
        ]);
        $customer = User::factory()->create(['role' => User::ROLE_USER]);

        $order = Order::create([
            'user_id' => $customer->id,
            'order_number' => 'ORD-RET-3344',
            'status' => 'delivered',
            'currency' => 'USD',
            'subtotal' => 80,
            'total' => 80,
            'payment_method' => 'card',
            'payment_status' => 'paid',
            'shipping_address' => ['street' => '123 Main St', 'city' => 'Metropolis', 'country' => 'USA'],
            'delivered_at' => now()->subDays(5),
        ]);

        $return = ReturnRequest::create([
            'return_number' => 'RET-ADMIN-001',
            'order_id' => $order->id,
            'user_id' => $customer->id,
            'store_id' => $store->id,
            'status' => ReturnRequest::STATUS_PENDING,
            'reason' => 'defective',
            'preferred_resolution' => 'refund',
            'refund_amount' => 80,
            'requested_at' => now(),
        ]);

        // Admin index (read-only inspection)
        $this->actingAs($admin)->get('/admin/returns')->assertStatus(200);

        // Admin show (read-only inspection)
        $this->actingAs($admin)->get("/admin/returns/{$return->return_number}")->assertStatus(200);

        // Admin cannot approve return (mutating actions belong solely to vendor)
        $approveResponse = $this->actingAs($admin)->patch("/admin/returns/{$return->id}/approve", [
            'admin_notes' => 'Approved by quality team.',
        ]);
        $approveResponse->assertStatus(404);
        $return->refresh();
        $this->assertEquals(ReturnRequest::STATUS_PENDING, $return->status);
    }

    public function test_vendor_can_view_returns_and_mark_received_and_complete(): void
    {
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Store VR', 'ar' => 'متجر في ار'],
            'slug' => 'store-vr',
            'status' => 'approved',
        ]);
        $customer = User::factory()->create(['role' => User::ROLE_USER]);

        $order = Order::create([
            'user_id' => $customer->id,
            'order_number' => 'ORD-VR-5566',
            'status' => 'delivered',
            'currency' => 'USD',
            'subtotal' => 40,
            'total' => 40,
            'payment_method' => 'card',
            'payment_status' => 'paid',
            'shipping_address' => ['street' => '123 Main St', 'city' => 'Metropolis', 'country' => 'USA'],
            'delivered_at' => now()->subDays(3),
        ]);

        $return = ReturnRequest::create([
            'return_number' => 'RET-VR-002',
            'order_id' => $order->id,
            'user_id' => $customer->id,
            'store_id' => $store->id,
            'status' => ReturnRequest::STATUS_IN_TRANSIT,
            'reason' => 'wrong_item',
            'preferred_resolution' => 'refund',
            'refund_amount' => 40,
            'tracking_number' => 'TRK-123456',
            'requested_at' => now(),
        ]);

        // Vendor show
        $this->actingAs($vendor)->get("/vendor/returns/{$return->return_number}")->assertStatus(200);

        // Vendor marks received
        $this->actingAs($vendor)->patch("/vendor/returns/{$return->id}/receive")->assertRedirect();
        $return->refresh();
        $this->assertEquals(ReturnRequest::STATUS_RECEIVED, $return->status);

        // Vendor completes refund
        $this->actingAs($vendor)->patch("/vendor/returns/{$return->id}/complete", [
            'vendor_notes' => 'Refund processed.',
        ])->assertRedirect();
        $return->refresh();
        $this->assertEquals(ReturnRequest::STATUS_COMPLETED, $return->status);
    }

    public function test_admin_order_details_includes_storefront_and_vendor_information(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $vendor = User::factory()->create([
            'role' => User::ROLE_VENDOR,
            'name' => 'Tariq Al-Mansoor',
            'email' => 'tariq@apex.test',
        ]);
        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Apex Audio Labs', 'ar' => 'معامل آيبكس'],
            'slug' => 'apex-audio-labs',
            'status' => 'approved',
        ]);
        $product = Product::factory()->create([
            'store_id' => $store->id,
            'name' => ['en' => 'Studio Headphones', 'ar' => 'سماعات استوديو'],
        ]);
        $customer = User::factory()->create(['role' => User::ROLE_USER]);

        $order = Order::create([
            'user_id' => $customer->id,
            'order_number' => 'ORD-VENDOR-SHOW-01',
            'status' => 'processing',
            'currency' => 'USD',
            'subtotal' => 200,
            'total' => 200,
            'payment_method' => 'card',
            'payment_status' => 'paid',
            'shipping_address' => ['street' => '123 Main St', 'city' => 'Metropolis', 'country' => 'USA'],
        ]);

        OrderItem::factory()->create([
            'order_id' => $order->id,
            'product_id' => $product->id,
            'store_id' => $store->id,
            'product_name' => $product->name,
            'price' => 200,
            'quantity' => 1,
            'vendor_earning' => 180,
            'fulfillment_status' => 'processing',
        ]);

        $response = $this->actingAs($admin)->get("/admin/orders/{$order->order_number}");
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('admin/orders/show')
            ->where('order.items.0.store.name.en', 'Apex Audio Labs')
            ->where('order.items.0.store.user.name', 'Tariq Al-Mansoor')
            ->where('order.items.0.store.user.email', 'tariq@apex.test')
        );
    }

    public function test_admin_can_view_store_details_page_and_perform_status_actions(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $vendor = User::factory()->create([
            'role' => User::ROLE_VENDOR,
            'name' => 'Samira Al-Husseini',
            'email' => 'samira@orient.test',
        ]);
        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Orient Emporium', 'ar' => 'سوق الشرق'],
            'slug' => 'orient-emporium',
            'description' => ['en' => 'Finest artisan goods.', 'ar' => 'أجود المنتجات الحرفية.'],
            'status' => 'pending',
            'balance' => 450.00,
            'commission_rate' => 10.00,
        ]);
        $product = Product::factory()->create([
            'store_id' => $store->id,
            'name' => ['en' => 'Silk Rug', 'ar' => 'سجادة حرير'],
        ]);

        // 1. Admin visits store details page
        $response = $this->actingAs($admin)->get("/admin/stores/{$store->id}");
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('admin/stores/show')
            ->where('store.slug', 'orient-emporium')
            ->where('store.name.en', 'Orient Emporium')
            ->where('store.user.name', 'Samira Al-Husseini')
            ->where('store.products.0.name.en', 'Silk Rug')
        );

        // 2. Admin approves store
        $approveRes = $this->actingAs($admin)->patch("/admin/stores/{$store->id}/status", [
            'status' => 'approved',
        ]);
        $approveRes->assertStatus(303);
        $this->assertEquals('approved', $store->fresh()->status);

        // 3. Admin blocks store
        $blockRes = $this->actingAs($admin)->patch("/admin/stores/{$store->id}/status", [
            'status' => 'suspended',
        ]);
        $blockRes->assertStatus(303);
        $this->assertEquals('suspended', $store->fresh()->status);
    }
}
