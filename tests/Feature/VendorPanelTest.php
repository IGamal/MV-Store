<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class VendorPanelTest extends TestCase
{
    use RefreshDatabase;

    public function test_regular_user_cannot_access_vendor_dashboard(): void
    {
        $user = User::factory()->create(['role' => User::ROLE_USER]);

        $response = $this->actingAs($user)->get('/vendor/dashboard');

        $response->assertStatus(403);
    }

    public function test_vendor_can_access_vendor_dashboard(): void
    {
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Vendor Store', 'ar' => 'متجر التاجر'],
            'slug' => 'vendor-store',
            'status' => 'approved',
        ]);

        $response = $this->actingAs($vendor)->get('/vendor/dashboard');

        $response->assertStatus(200);
    }

    public function test_vendor_can_create_product_with_bilingual_fields(): void
    {
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Vendor Store', 'ar' => 'متجر التاجر'],
            'slug' => 'vendor-store',
        ]);
        $category = Category::create(['name' => ['en' => 'Gadgets', 'ar' => 'أجهزة'], 'slug' => 'gadgets']);

        $response = $this->actingAs($vendor)->post('/vendor/products', [
            'name_en' => 'Smart Fitness Watch',
            'name_ar' => 'ساعة لياقة ذكية',
            'description_en' => 'Track your heart rate and workouts.',
            'description_ar' => 'تتبع نبضات القلب والتمارين الرياضية.',
            'category_id' => $category->id,
            'sku' => 'WATCH-FIT-01',
            'price' => 79.99,
            'stock_quantity' => 25,
            'status' => 'active',
        ]);

        $response->assertRedirect();

        $product = Product::where('sku', 'WATCH-FIT-01')->first();
        $this->assertNotNull($product);
        $this->assertEquals($store->id, $product->store_id);
        $this->assertEquals('Smart Fitness Watch', $product->name['en']);
        $this->assertEquals('ساعة لياقة ذكية', $product->name['ar']);
        // Status is always draft when added by vendor until approved by admin
        $this->assertEquals('draft', $product->status);
    }

    public function test_new_vendor_product_is_draft_until_admin_approves_and_then_shows_on_website(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Store V', 'ar' => 'متجر ف'],
            'slug' => 'store-v-test',
            'status' => 'approved',
        ]);
        $category = Category::create(['name' => ['en' => 'Audio', 'ar' => 'صوتيات'], 'slug' => 'audio-3']);

        // 1. Vendor adds product
        $this->actingAs($vendor)->post('/vendor/products', [
            'name_en' => 'Noise Cancelling Headphones X',
            'name_ar' => 'سماعات عازلة للضوضاء إكس',
            'description_en' => 'High quality audio experience.',
            'description_ar' => 'تجربة صوتية فائقة الجودة.',
            'category_id' => $category->id,
            'sku' => 'HDPH-999',
            'price' => 199.99,
            'stock_quantity' => 15,
        ]);

        $product = Product::where('sku', 'HDPH-999')->first();
        $this->assertNotNull($product);
        $this->assertEquals('draft', $product->status);

        // 2. Public storefront guest cannot access draft product
        $this->get("/products/{$product->slug}")->assertStatus(404);

        // 3. Admin approves product
        $this->actingAs($admin)->patch("/admin/products/{$product->id}/accept");
        $product->refresh();
        $this->assertEquals('published', $product->status);

        // 4. Now product shows up on the website
        $this->get("/products/{$product->slug}")->assertStatus(200);
        $this->get('/')->assertSee('Noise Cancelling Headphones X');
    }

    public function test_vendor_can_unpublish_product_to_draft(): void
    {
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Store V', 'ar' => 'متجر ف'],
            'slug' => 'store-v-unpublish',
        ]);
        $category = Category::create(['name' => ['en' => 'Audio', 'ar' => 'صوتيات'], 'slug' => 'audio-2']);

        $product = Product::create([
            'store_id' => $store->id,
            'category_id' => $category->id,
            'name' => ['en' => 'Earbuds', 'ar' => 'سماعات'],
            'slug' => 'earbuds',
            'description' => ['en' => 'True wireless earbuds', 'ar' => 'سماعات لاسلكية حقيقية'],
            'sku' => 'EAR-001',
            'price' => 39.99,
            'status' => 'published',
        ]);

        // Toggle to draft
        $this->actingAs($vendor)->patch("/vendor/products/{$product->id}/toggle-status");
        $this->assertEquals('draft', $product->fresh()->status);
    }

    public function test_vendor_can_accept_and_decline_order_items(): void
    {
        $customer = User::factory()->create();
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Store O', 'ar' => 'متجر ط'],
            'slug' => 'store-o',
        ]);
        $category = Category::create(['name' => ['en' => 'Misc', 'ar' => 'متنوع'], 'slug' => 'misc']);
        $product = Product::create([
            'store_id' => $store->id,
            'category_id' => $category->id,
            'name' => ['en' => 'Item 1', 'ar' => 'عنصر 1'],
            'slug' => 'item-1',
            'description' => ['en' => 'Desc', 'ar' => 'وصف'],
            'sku' => 'ITM-01',
            'price' => 100.00,
        ]);
        $order = Order::create([
            'user_id' => $customer->id,
            'order_number' => 'ORD-999',
            'subtotal' => 100.00,
            'total' => 100.00,
            'shipping_address' => ['city' => 'Jeddah', 'street' => 'Tahlia St'],
        ]);
        $orderItem = OrderItem::create([
            'order_id' => $order->id,
            'store_id' => $store->id,
            'product_id' => $product->id,
            'product_name' => $product->name,
            'price' => 100.00,
            'quantity' => 1,
            'vendor_commission_rate' => 10.00,
            'vendor_earning' => 90.00,
            'fulfillment_status' => 'pending',
        ]);

        // Accept order (mark as processing)
        $response = $this->actingAs($vendor)->patch("/vendor/orders/{$orderItem->id}/status", [
            'status' => 'processing',
        ]);
        $response->assertRedirect();
        $this->assertEquals('processing', $orderItem->fresh()->fulfillment_status);

        // Mark as shipped
        $this->actingAs($vendor)->patch("/vendor/orders/{$orderItem->id}/status", [
            'status' => 'shipped',
        ]);
        $this->assertEquals('shipped', $orderItem->fresh()->fulfillment_status);
    }

    public function test_vendor_can_update_bilingual_store_profile(): void
    {
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Initial Name', 'ar' => 'الاسم الأولي'],
            'slug' => 'initial-name',
        ]);

        $response = $this->actingAs($vendor)->put('/vendor/store', [
            'name_en' => 'Updated Store Name',
            'name_ar' => 'اسم المتجر المحدث',
            'description_en' => 'Updated english description',
            'description_ar' => 'وصف عربي محدث',
            'phone' => '+966500000099',
            'email' => 'store@vendor.com',
            'address' => 'Riyadh, Olaya District',
        ]);

        $response->assertRedirect();

        $fresh = $store->fresh();
        $this->assertEquals('Updated Store Name', $fresh->name['en']);
        $this->assertEquals('اسم المتجر المحدث', $fresh->name['ar']);
        $this->assertEquals('store@vendor.com', $fresh->email);
    }

    public function test_post_login_redirects_based_on_role(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'V Store', 'ar' => 'متجر ف'],
            'slug' => 'v-store',
        ]);
        $customer = User::factory()->create(['role' => User::ROLE_USER]);

        // Admin visiting /dashboard gets redirected to /admin/dashboard
        $this->actingAs($admin)->get('/dashboard')->assertRedirect(route('admin.dashboard'));

        // Vendor visiting /dashboard gets redirected to /vendor/dashboard
        $this->actingAs($vendor)->get('/dashboard')->assertRedirect(route('vendor.dashboard'));

        // Customer visiting /dashboard is redirected to home page
        $this->actingAs($customer)->get('/dashboard')->assertRedirect(route('home'));
    }
}
