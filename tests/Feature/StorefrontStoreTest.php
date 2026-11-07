<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\Review;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StorefrontStoreTest extends TestCase
{
    use RefreshDatabase;

    public function test_product_page_shows_sold_by_store_link_and_merchant_card()
    {
        $vendor = User::factory()->vendor()->create();
        $store = Store::factory()->create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Apex Electronics', 'ar' => 'إلكترونيات أبكس'],
            'slug' => 'apex-electronics',
            'status' => 'approved',
        ]);

        $product = Product::factory()->create([
            'store_id' => $store->id,
            'status' => 'published',
            'slug' => 'apex-wireless-headset',
        ]);

        $response = $this->get(route('products.show', $product->slug));

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('products/show')
            ->where('product.store.slug', 'apex-electronics')
        );
    }

    public function test_user_can_load_store_page_and_browse_products()
    {
        $vendor = User::factory()->vendor()->create();
        $store = Store::factory()->create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Horizon Gear', 'ar' => 'معدات هورايزون'],
            'slug' => 'horizon-gear',
            'status' => 'approved',
        ]);

        $category = Category::factory()->create(['slug' => 'gadgets']);

        Product::factory()->count(3)->create([
            'store_id' => $store->id,
            'category_id' => $category->id,
            'status' => 'published',
        ]);

        $response = $this->get(route('stores.show', $store->slug));

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('stores/show')
            ->where('store.slug', 'horizon-gear')
            ->has('products.data', 3)
            ->has('categories', 1)
        );
    }

    public function test_user_can_search_and_filter_products_within_store()
    {
        $vendor = User::factory()->vendor()->create();
        $store = Store::factory()->create(['user_id' => $vendor->id, 'status' => 'approved']);

        $catA = Category::factory()->create(['slug' => 'audio']);
        $catB = Category::factory()->create(['slug' => 'gaming']);

        Product::factory()->create([
            'store_id' => $store->id,
            'category_id' => $catA->id,
            'name' => ['en' => 'Noise Cancelling Headphones', 'ar' => 'سماعات عازلة للضوضاء'],
            'status' => 'published',
            'price' => 150.00,
        ]);

        Product::factory()->create([
            'store_id' => $store->id,
            'category_id' => $catB->id,
            'name' => ['en' => 'Pro Gaming Keyboard', 'ar' => 'لوحة مفاتيح ألعاب'],
            'status' => 'published',
            'price' => 90.00,
        ]);

        // 1. Search by keyword inside store
        $searchResponse = $this->get(route('stores.show', ['slug' => $store->slug, 'q' => 'Headphones']));
        $searchResponse->assertOk();
        $searchResponse->assertInertia(fn ($page) => $page
            ->has('products.data', 1)
            ->where('products.data.0.price', '150.00')
        );

        // 2. Filter by category slug inside store
        $catResponse = $this->get(route('stores.show', ['slug' => $store->slug, 'category' => 'gaming']));
        $catResponse->assertOk();
        $catResponse->assertInertia(fn ($page) => $page
            ->has('products.data', 1)
            ->where('products.data.0.price', '90.00')
        );

        // 3. Sort by price low to high
        $sortResponse = $this->get(route('stores.show', ['slug' => $store->slug, 'sort' => 'price_low']));
        $sortResponse->assertOk();
        $sortResponse->assertInertia(fn ($page) => $page
            ->has('products.data', 2)
            ->where('products.data.0.price', '90.00')
            ->where('products.data.1.price', '150.00')
        );
    }

    public function test_user_can_see_approved_reviews_of_products_sold_by_store()
    {
        $vendor = User::factory()->vendor()->create();
        $store = Store::factory()->create(['user_id' => $vendor->id, 'status' => 'approved']);

        $customer1 = User::factory()->create(['name' => 'Alice']);
        $customer2 = User::factory()->create(['name' => 'Bob']);

        $product = Product::factory()->create([
            'store_id' => $store->id,
            'status' => 'published',
        ]);

        // Approved review
        Review::factory()->create([
            'user_id' => $customer1->id,
            'product_id' => $product->id,
            'rating' => 5,
            'comment' => 'Exceptional merchant and fast delivery!',
            'is_approved' => true,
        ]);

        // Approved 4-star review
        Review::factory()->create([
            'user_id' => $customer2->id,
            'product_id' => $product->id,
            'rating' => 4,
            'comment' => 'Very solid product quality.',
            'is_approved' => true,
        ]);

        // Unapproved review (should not be shown)
        Review::factory()->create([
            'product_id' => $product->id,
            'rating' => 1,
            'comment' => 'Pending review test',
            'is_approved' => false,
        ]);

        $response = $this->get(route('stores.show', $store->slug));

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('stores/show')
            ->has('reviews.data', 2)
            ->where('stats.reviews_count', 2)
            ->where('stats.avg_rating', 4.5)
        );
    }

    public function test_stores_directory_page_lists_active_stores()
    {
        Store::factory()->count(3)->create(['status' => 'approved']);
        Store::factory()->create(['status' => 'blocked']);

        $response = $this->get(route('stores.index'));

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('stores/index')
            ->has('stores.data', 3)
        );
    }
}
