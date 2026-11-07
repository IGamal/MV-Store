<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminPanelTest extends TestCase
{
    use RefreshDatabase;

    public function test_regular_user_cannot_access_admin_dashboard(): void
    {
        $user = User::factory()->create(['role' => User::ROLE_USER]);

        $response = $this->actingAs($user)->get('/admin/dashboard');

        $response->assertStatus(403);
    }

    public function test_admin_can_access_admin_dashboard(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);

        $response = $this->actingAs($admin)->get('/admin/dashboard');

        $response->assertStatus(200);
    }

    public function test_admin_can_create_category_with_bilingual_fields(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);

        $response = $this->actingAs($admin)->post('/admin/categories', [
            'name_en' => 'Laptops & Computers',
            'name_ar' => 'أجهزة الكمبيوتر المحمولة',
            'description_en' => 'High performance computing',
            'description_ar' => 'أجهزة كمبيوتر عالية الأداء',
            'icon' => 'Laptop',
            'is_active' => true,
        ]);

        $response->assertRedirect();

        $category = Category::where('slug', 'laptops-computers')->first();
        $this->assertNotNull($category);
        $this->assertEquals('Laptops & Computers', $category->name['en']);
        $this->assertEquals('أجهزة الكمبيوتر المحمولة', $category->name['ar']);
        $this->assertTrue($category->is_active);
    }

    public function test_admin_can_toggle_category_draft_and_published_status(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $category = Category::create([
            'name' => ['en' => 'Gaming', 'ar' => 'ألعاب'],
            'slug' => 'gaming',
            'is_active' => true,
        ]);

        $response = $this->actingAs($admin)->patch("/admin/categories/{$category->id}/toggle-status");

        $response->assertRedirect();
        $this->assertFalse($category->fresh()->is_active);

        $this->actingAs($admin)->patch("/admin/categories/{$category->id}/toggle-status");
        $this->assertTrue($category->fresh()->is_active);
    }

    public function test_admin_can_create_brand_with_bilingual_fields(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);

        $response = $this->actingAs($admin)->post('/admin/brands', [
            'name_en' => 'Dell Technologies',
            'name_ar' => 'ديل تكنولوجيز',
            'website' => 'https://dell.com',
            'is_active' => true,
        ]);

        $response->assertRedirect();

        $brand = Brand::where('slug', 'dell-technologies')->first();
        $this->assertNotNull($brand);
        $this->assertEquals('Dell Technologies', $brand->name['en']);
        $this->assertEquals('ديل تكنولوجيز', $brand->name['ar']);
    }

    public function test_admin_can_add_vendor_account(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);

        $response = $this->actingAs($admin)->post('/admin/vendors', [
            'name' => 'Kareem Nader',
            'email' => 'kareem@merchant.com',
            'phone' => '+966500000002',
            'password' => 'Password123!',
            'store_name_en' => 'Kareem Gear Store',
            'store_name_ar' => 'متجر كريم للمعدات',
            'commission_rate' => 12.00,
        ]);

        $response->assertRedirect();

        $vendorUser = User::where('email', 'kareem@merchant.com')->first();
        $this->assertNotNull($vendorUser);
        $this->assertTrue($vendorUser->isVendor());

        $store = Store::where('user_id', $vendorUser->id)->first();
        $this->assertNotNull($store);
        $this->assertEquals('Kareem Gear Store', $store->name['en']);
        $this->assertEquals('متجر كريم للمعدات', $store->name['ar']);
    }

    public function test_admin_can_approve_or_block_stores(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Test Store', 'ar' => 'متجر تجريبي'],
            'slug' => 'test-store',
            'status' => 'pending',
        ]);

        // Approve
        $response = $this->actingAs($admin)->patch("/admin/stores/{$store->id}/status", [
            'status' => 'approved',
        ]);
        $response->assertRedirect();
        $this->assertEquals('approved', $store->fresh()->status);

        // Block / Suspend
        $response = $this->actingAs($admin)->patch("/admin/stores/{$store->id}/status", [
            'status' => 'suspended',
        ]);
        $response->assertRedirect();
        $this->assertEquals('suspended', $store->fresh()->status);
    }

    public function test_admin_can_accept_and_decline_products(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Store C', 'ar' => 'متجر ج'],
            'slug' => 'store-c',
        ]);
        $category = Category::create(['name' => ['en' => 'Tech', 'ar' => 'تقنية'], 'slug' => 'tech']);

        $product = Product::create([
            'store_id' => $store->id,
            'category_id' => $category->id,
            'name' => ['en' => 'Microphone', 'ar' => 'ميكروفون'],
            'slug' => 'microphone',
            'description' => ['en' => 'Studio mic', 'ar' => 'مايك ستوديو'],
            'sku' => 'MIC-001',
            'price' => 120.00,
            'status' => 'draft',
        ]);

        // Accept (publish)
        $this->actingAs($admin)->patch("/admin/products/{$product->id}/accept");
        $this->assertEquals('published', $product->fresh()->status);

        // Decline
        $this->actingAs($admin)->patch("/admin/products/{$product->id}/decline");
        $this->assertEquals('declined', $product->fresh()->status);
    }
}
