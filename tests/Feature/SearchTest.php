<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SearchTest extends TestCase
{
    use RefreshDatabase;

    private User $vendor;
    private Store $store;
    private Category $category;
    private Brand $brand;

    protected function setUp(): void
    {
        parent::setUp();

        $this->vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $this->store = Store::create([
            'user_id' => $this->vendor->id,
            'name' => ['en' => 'Audio Plus Store', 'ar' => 'متجر أوديو بلس'],
            'slug' => 'audio-plus-store',
            'status' => 'approved',
        ]);

        $this->category = Category::create([
            'name' => ['en' => 'Audio Gear', 'ar' => 'أجهزة صوتية'],
            'slug' => 'audio-gear',
            'is_active' => true,
        ]);

        $this->brand = Brand::create([
            'name' => ['en' => 'SonyTech', 'ar' => 'سوني تك'],
            'slug' => 'sonytech',
            'is_active' => true,
        ]);
    }

    public function test_suggestions_endpoint_returns_empty_when_no_query(): void
    {
        $response = $this->getJson('/search/suggestions?q=');

        $response->assertStatus(200);
        $response->assertJson([]);
    }

    public function test_suggestions_endpoint_returns_published_matching_products(): void
    {
        $publishedProduct = Product::create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'brand_id' => $this->brand->id,
            'name' => ['en' => 'Wireless Bluetooth Earbuds Pro', 'ar' => 'سماعات أذن بلوتوث لاسلكية برو'],
            'slug' => 'wireless-bluetooth-earbuds-pro',
            'description' => ['en' => 'Crystal clear audio.', 'ar' => 'صوت نقي فائق الجودة.'],
            'sku' => 'EAR-PRO-01',
            'price' => 89.99,
            'compare_at_price' => 129.99,
            'stock_quantity' => 15,
            'status' => 'published',
        ]);

        $draftProduct = Product::create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'name' => ['en' => 'Draft Wireless Earbuds V2', 'ar' => 'سماعات أذن مسودة'],
            'slug' => 'draft-wireless-earbuds-v2',
            'description' => ['en' => 'Draft item.', 'ar' => 'عنصر مسودة.'],
            'sku' => 'EAR-DRAFT-02',
            'price' => 49.99,
            'stock_quantity' => 5,
            'status' => 'draft',
        ]);

        $response = $this->getJson('/search/suggestions?q=Earbuds');

        $response->assertStatus(200);
        $data = $response->json();

        $this->assertCount(1, $data);
        $this->assertEquals($publishedProduct->id, $data[0]['id']);
        $this->assertEquals('wireless-bluetooth-earbuds-pro', $data[0]['slug']);
    }

    public function test_suggestions_matches_arabic_name(): void
    {
        Product::create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'name' => ['en' => 'Noise Cancelling Headphones', 'ar' => 'سماعات عازلة للضوضاء'],
            'slug' => 'noise-cancelling-headphones',
            'description' => ['en' => 'Superb noise cancellation.', 'ar' => 'عزل صوتي متقدم.'],
            'sku' => 'NOISE-01',
            'price' => 149.99,
            'stock_quantity' => 10,
            'status' => 'published',
        ]);

        $response = $this->getJson('/search/suggestions?q=' . urlencode('عازلة للضوضاء'));

        $response->assertStatus(200);
        $data = $response->json();

        $this->assertCount(1, $data);
        $this->assertEquals('noise-cancelling-headphones', $data[0]['slug']);
    }

    public function test_suggestions_does_not_return_products_from_unapproved_stores(): void
    {
        $suspendedStore = Store::create([
            'user_id' => $this->vendor->id,
            'name' => ['en' => 'Suspended Shop', 'ar' => 'متجر موقوف'],
            'slug' => 'suspended-shop',
            'status' => 'suspended',
        ]);

        Product::create([
            'store_id' => $suspendedStore->id,
            'category_id' => $this->category->id,
            'name' => ['en' => 'Suspended Earbuds', 'ar' => 'سماعات المتجر الموقوف'],
            'slug' => 'suspended-earbuds',
            'description' => ['en' => 'Item from suspended store.', 'ar' => 'منتج متجر موقوف.'],
            'sku' => 'SUSP-01',
            'price' => 29.99,
            'stock_quantity' => 10,
            'status' => 'published',
        ]);

        $response = $this->getJson('/search/suggestions?q=Earbuds');

        $response->assertStatus(200);
        $this->assertCount(0, $response->json());
    }

    public function test_search_results_page_displays_matching_products(): void
    {
        $product = Product::create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'brand_id' => $this->brand->id,
            'name' => ['en' => 'Mechanical Gaming Keyboard', 'ar' => 'لوحة مفاتيح ميكانيكية للألعاب'],
            'slug' => 'mechanical-gaming-keyboard',
            'description' => ['en' => 'RGB backlit mechanical keyboard.', 'ar' => 'لوحة مفاتيح بإضاءة آر جي بي.'],
            'sku' => 'KEY-RGB-01',
            'price' => 119.99,
            'stock_quantity' => 20,
            'status' => 'published',
        ]);

        $response = $this->get('/search?q=Mechanical');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('search')
            ->has('products.data', 1)
            ->where('products.data.0.slug', 'mechanical-gaming-keyboard')
            ->where('filters.q', 'Mechanical')
        );
    }

    public function test_search_page_filters_by_category_and_brand(): void
    {
        $product1 = Product::create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'brand_id' => $this->brand->id,
            'name' => ['en' => 'Audio Monitor X1', 'ar' => 'شاشة صوتية إكس 1'],
            'slug' => 'audio-monitor-x1',
            'description' => ['en' => 'Studio monitor speakers.', 'ar' => 'سماعات استوديو.'],
            'sku' => 'MON-01',
            'price' => 250.00,
            'stock_quantity' => 8,
            'status' => 'published',
        ]);

        $otherCat = Category::create([
            'name' => ['en' => 'Peripherals', 'ar' => 'ملحقات'],
            'slug' => 'peripherals',
            'is_active' => true,
        ]);

        $product2 = Product::create([
            'store_id' => $this->store->id,
            'category_id' => $otherCat->id,
            'brand_id' => $this->brand->id,
            'name' => ['en' => 'Audio Monitor Stand', 'ar' => 'حامل شاشة صوتية'],
            'slug' => 'audio-monitor-stand',
            'description' => ['en' => 'Heavy duty monitor stand.', 'ar' => 'حامل متين.'],
            'sku' => 'STAND-01',
            'price' => 50.00,
            'stock_quantity' => 15,
            'status' => 'published',
        ]);

        // Filter by category slug 'audio-gear'
        $response = $this->get('/search?q=Audio&category=audio-gear');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('search')
            ->has('products.data', 1)
            ->where('products.data.0.slug', 'audio-monitor-x1')
        );
    }

    public function test_search_page_sorts_by_price(): void
    {
        Product::create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'name' => ['en' => 'Expensive Mic', 'ar' => 'ميكروفون غالي'],
            'slug' => 'expensive-mic',
            'description' => ['en' => 'Studio mic.', 'ar' => 'ميكروفون استوديو.'],
            'sku' => 'MIC-EXP',
            'price' => 399.00,
            'stock_quantity' => 5,
            'status' => 'published',
        ]);

        Product::create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'name' => ['en' => 'Budget Mic', 'ar' => 'ميكروفون اقتصادي'],
            'slug' => 'budget-mic',
            'description' => ['en' => 'Entry level mic.', 'ar' => 'ميكروفون اقتصادي.'],
            'sku' => 'MIC-BUD',
            'price' => 39.00,
            'stock_quantity' => 25,
            'status' => 'published',
        ]);

        $responseAsc = $this->get('/search?q=Mic&sort=price_asc');
        $responseAsc->assertStatus(200);
        $responseAsc->assertInertia(fn (Assert $page) => $page
            ->component('search')
            ->where('products.data.0.slug', 'budget-mic')
            ->where('products.data.1.slug', 'expensive-mic')
        );

        $responseDesc = $this->get('/search?q=Mic&sort=price_desc');
        $responseDesc->assertStatus(200);
        $responseDesc->assertInertia(fn (Assert $page) => $page
            ->component('search')
            ->where('products.data.0.slug', 'expensive-mic')
            ->where('products.data.1.slug', 'budget-mic')
        );
    }
}
