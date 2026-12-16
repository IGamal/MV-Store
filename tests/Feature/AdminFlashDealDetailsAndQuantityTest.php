<?php

namespace Tests\Feature;

use App\Models\FlashDeal;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminFlashDealDetailsAndQuantityTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_view_flash_deals_index(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $product = Product::factory()->create(['price' => 100.00]);

        $flashDeal = FlashDeal::create([
            'title' => ['en' => 'Weekend Bonanza', 'ar' => 'عروض نهاية الأسبوع'],
            'slug' => 'weekend-bonanza',
            'discount_percentage' => 25,
            'starts_at' => now(),
            'ends_at' => now()->addDays(3),
            'is_active' => true,
        ]);
        $flashDeal->products()->attach($product->id, ['quantity' => 15]);

        $response = $this->actingAs($admin)->get('/admin/flash-deals');
        $response->assertOk();
    }

    public function test_admin_can_create_flash_deal_with_product_quantities(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $product1 = Product::factory()->create(['price' => 50.00, 'stock_quantity' => 100]);
        $product2 = Product::factory()->create(['price' => 80.00, 'stock_quantity' => 50]);

        $response = $this->actingAs($admin)->post('/admin/flash-deals', [
            'title_en' => 'Super Flash Sale',
            'title_ar' => 'تخفيضات كبرى',
            'discount_percentage' => 40,
            'starts_at' => now()->toDateTimeString(),
            'ends_at' => now()->addDays(2)->toDateTimeString(),
            'products' => [
                ['id' => $product1->id, 'quantity' => 20],
                ['id' => $product2->id, 'quantity' => 35],
            ],
        ]);

        $response->assertSessionHasNoErrors();
        $this->assertDatabaseHas('flash_deals', ['discount_percentage' => 40]);

        $createdDeal = FlashDeal::where('discount_percentage', 40)->first();
        $this->assertNotNull($createdDeal);
        $this->assertEquals(2, $createdDeal->products()->count());

        $this->assertDatabaseHas('flash_deal_products', [
            'flash_deal_id' => $createdDeal->id,
            'product_id' => $product1->id,
            'quantity' => 20,
        ]);

        $this->assertDatabaseHas('flash_deal_products', [
            'flash_deal_id' => $createdDeal->id,
            'product_id' => $product2->id,
            'quantity' => 35,
        ]);
    }

    public function test_admin_can_view_flash_deal_details_page(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $product = Product::factory()->create(['price' => 120.00, 'stock_quantity' => 30]);

        $flashDeal = FlashDeal::create([
            'title' => ['en' => 'Cyber Tech Deals', 'ar' => 'عروض التقنية'],
            'slug' => 'cyber-tech-deals',
            'discount_percentage' => 15,
            'starts_at' => now(),
            'ends_at' => now()->addDays(5),
            'is_active' => true,
        ]);
        $flashDeal->products()->attach($product->id, ['quantity' => 12]);

        $response = $this->actingAs($admin)->get("/admin/flash-deals/{$flashDeal->id}");
        $response->assertOk();
    }

    public function test_admin_can_add_product_with_quantity_to_flash_deal(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $product = Product::factory()->create(['price' => 200.00, 'status' => 'published']);

        $flashDeal = FlashDeal::create([
            'title' => ['en' => 'VIP Exclusive', 'ar' => 'عرض حصري'],
            'slug' => 'vip-exclusive',
            'discount_percentage' => 50,
            'starts_at' => now(),
            'ends_at' => now()->addDays(1),
            'is_active' => true,
        ]);

        $response = $this->actingAs($admin)->post("/admin/flash-deals/{$flashDeal->id}/products", [
            'product_id' => $product->id,
            'quantity' => 45,
        ]);

        $response->assertSessionHasNoErrors();
        $this->assertDatabaseHas('flash_deal_products', [
            'flash_deal_id' => $flashDeal->id,
            'product_id' => $product->id,
            'quantity' => 45,
        ]);
    }

    public function test_admin_can_update_product_quantity_in_flash_deal(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $product = Product::factory()->create(['price' => 99.00]);

        $flashDeal = FlashDeal::create([
            'title' => ['en' => 'Midnight Madness', 'ar' => 'جنون منتصف الليل'],
            'slug' => 'midnight-madness',
            'discount_percentage' => 35,
            'starts_at' => now(),
            'ends_at' => now()->addDays(2),
            'is_active' => true,
        ]);
        $flashDeal->products()->attach($product->id, ['quantity' => 10]);

        $response = $this->actingAs($admin)->patch("/admin/flash-deals/{$flashDeal->id}/products/{$product->id}", [
            'quantity' => 77,
        ]);

        $response->assertSessionHasNoErrors();
        $this->assertDatabaseHas('flash_deal_products', [
            'flash_deal_id' => $flashDeal->id,
            'product_id' => $product->id,
            'quantity' => 77,
        ]);
    }

    public function test_admin_can_remove_product_from_flash_deal(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $product = Product::factory()->create(['price' => 50.00]);

        $flashDeal = FlashDeal::create([
            'title' => ['en' => 'Quick Clearance', 'ar' => 'تصفية سريعة'],
            'slug' => 'quick-clearance',
            'discount_percentage' => 60,
            'starts_at' => now(),
            'ends_at' => now()->addDays(1),
            'is_active' => true,
        ]);
        $flashDeal->products()->attach($product->id, ['quantity' => 18]);

        $response = $this->actingAs($admin)->delete("/admin/flash-deals/{$flashDeal->id}/products/{$product->id}");
        $response->assertSessionHasNoErrors();

        $this->assertDatabaseMissing('flash_deal_products', [
            'flash_deal_id' => $flashDeal->id,
            'product_id' => $product->id,
        ]);
    }

    public function test_admin_can_update_flash_deal_details_and_products(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $product1 = Product::factory()->create();
        $product2 = Product::factory()->create();

        $flashDeal = FlashDeal::create([
            'title' => ['en' => 'Old Title', 'ar' => 'عنوان قديم'],
            'slug' => 'old-title',
            'discount_percentage' => 10,
            'starts_at' => now(),
            'ends_at' => now()->addDays(2),
            'is_active' => true,
        ]);
        $flashDeal->products()->attach($product1->id, ['quantity' => 5]);

        $response = $this->actingAs($admin)->put("/admin/flash-deals/{$flashDeal->id}", [
            'title_en' => 'Updated Flash Title',
            'title_ar' => 'عنوان محدث',
            'discount_percentage' => 45,
            'starts_at' => now()->toDateTimeString(),
            'ends_at' => now()->addDays(4)->toDateTimeString(),
            'products' => [
                ['id' => $product2->id, 'quantity' => 30],
            ],
        ]);

        $response->assertSessionHasNoErrors();
        $flashDeal->refresh();
        $this->assertEquals(45, (int)$flashDeal->discount_percentage);
        $this->assertEquals('Updated Flash Title', $flashDeal->title['en']);

        $this->assertDatabaseHas('flash_deal_products', [
            'flash_deal_id' => $flashDeal->id,
            'product_id' => $product2->id,
            'quantity' => 30,
        ]);
    }
}
