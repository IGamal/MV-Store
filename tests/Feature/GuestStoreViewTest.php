<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GuestStoreViewTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_can_view_approved_store_page(): void
    {
        $vendor = User::factory()->create(['role' => 'vendor']);
        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Tech Horizon', 'ar' => 'أفق التقنية'],
            'slug' => 'tech-horizon',
            'status' => 'approved',
        ]);

        $category = Category::create([
            'name' => ['en' => 'Electronics', 'ar' => 'إلكترونيات'],
            'slug' => 'electronics',
            'is_active' => true,
        ]);

        Product::create([
            'store_id' => $store->id,
            'category_id' => $category->id,
            'name' => ['en' => 'Laptop Pro', 'ar' => 'لابتوب برو'],
            'description' => ['en' => 'Laptop Desc', 'ar' => 'وصف'],
            'slug' => 'laptop-pro',
            'sku' => 'LAP-001',
            'price' => 999.00,
            'stock_quantity' => 5,
            'status' => 'published',
        ]);

        $response = $this->get('/stores/tech-horizon');
        $response->assertOk();
    }
}
