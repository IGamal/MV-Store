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

        // Test explicit direction=asc and direction=desc
        $responseDirectionDesc = $this->get('/search?q=Mic&sort=price_asc&direction=desc');
        $responseDirectionDesc->assertStatus(200);
        $responseDirectionDesc->assertInertia(fn (Assert $page) => $page
            ->component('search')
            ->where('products.data.0.slug', 'expensive-mic')
            ->where('products.data.1.slug', 'budget-mic')
            ->where('filters.direction', 'desc')
        );

        $responseDirectionAsc = $this->get('/search?q=Mic&sort=price_desc&direction=asc');
        $responseDirectionAsc->assertStatus(200);
        $responseDirectionAsc->assertInertia(fn (Assert $page) => $page
            ->component('search')
            ->where('products.data.0.slug', 'budget-mic')
            ->where('products.data.1.slug', 'expensive-mic')
            ->where('filters.direction', 'asc')
        );
    }

    public function test_search_page_displays_accurate_category_and_brand_counts_matching_query(): void
    {
        $catA = Category::create([
            'name' => ['en' => 'Audio Category A', 'ar' => 'تصنيف صوتي أ'],
            'slug' => 'audio-cat-a',
            'is_active' => true,
        ]);
        $catB = Category::create([
            'name' => ['en' => 'Wearables B', 'ar' => 'ملبوسات ب'],
            'slug' => 'wearables-b',
            'is_active' => true,
        ]);

        $brandA = Brand::create([
            'name' => ['en' => 'Brand Alpha', 'ar' => 'براند ألفا'],
            'slug' => 'brand-alpha',
            'is_active' => true,
        ]);
        $brandB = Brand::create([
            'name' => ['en' => 'Brand Beta', 'ar' => 'براند بيتا'],
            'slug' => 'brand-beta',
            'is_active' => true,
        ]);

        // 2 matching products in Cat A / Brand A
        Product::create([
            'store_id' => $this->store->id,
            'category_id' => $catA->id,
            'brand_id' => $brandA->id,
            'name' => ['en' => 'Wireless Studio Headphones', 'ar' => 'سماعات رأس لاسلكية'],
            'slug' => 'wireless-studio-headphones',
            'description' => ['en' => 'High fidelity sound', 'ar' => 'صوت عالي الدقة'],
            'sku' => 'HP-01',
            'price' => 120.00,
            'stock_quantity' => 10,
            'status' => 'published',
        ]);
        Product::create([
            'store_id' => $this->store->id,
            'category_id' => $catA->id,
            'brand_id' => $brandA->id,
            'name' => ['en' => 'Bass Boosted Headphones', 'ar' => 'سماعات مضخمة للباس'],
            'slug' => 'bass-boosted-headphones',
            'description' => ['en' => 'Deep bass punch', 'ar' => 'باس عميق'],
            'sku' => 'HP-02',
            'price' => 90.00,
            'stock_quantity' => 15,
            'status' => 'published',
        ]);

        // 1 matching product in Cat B / Brand B
        Product::create([
            'store_id' => $this->store->id,
            'category_id' => $catB->id,
            'brand_id' => $brandB->id,
            'name' => ['en' => 'Sporty Fitness Headphones', 'ar' => 'سماعات رياضية'],
            'slug' => 'sporty-fitness-headphones',
            'description' => ['en' => 'Sweat proof', 'ar' => 'مقاومة للعرق'],
            'sku' => 'HP-03',
            'price' => 60.00,
            'stock_quantity' => 20,
            'status' => 'published',
        ]);

        // 1 non-matching product in Cat B / Brand B
        Product::create([
            'store_id' => $this->store->id,
            'category_id' => $catB->id,
            'brand_id' => $brandB->id,
            'name' => ['en' => 'Mechanical Typing Keyboard', 'ar' => 'لوحة مفاتيح'],
            'slug' => 'mechanical-typing-keyboard',
            'description' => ['en' => 'Mechanical switches', 'ar' => 'مفاتيح ميكانيكية'],
            'sku' => 'KB-01',
            'price' => 80.00,
            'stock_quantity' => 5,
            'status' => 'published',
        ]);

        // 1 draft product (should not count)
        Product::create([
            'store_id' => $this->store->id,
            'category_id' => $catA->id,
            'brand_id' => $brandA->id,
            'name' => ['en' => 'Draft Wireless Headphones', 'ar' => 'سماعات مسودة'],
            'slug' => 'draft-headphones',
            'description' => ['en' => 'Draft', 'ar' => 'مسودة'],
            'sku' => 'HP-DRAFT',
            'price' => 70.00,
            'stock_quantity' => 5,
            'status' => 'draft',
        ]);

        // 1 product from pending store (should not count)
        $pendingStore = Store::create([
            'user_id' => $this->vendor->id,
            'name' => ['en' => 'Pending Shop', 'ar' => 'متجر معلق'],
            'slug' => 'pending-shop',
            'status' => 'pending',
        ]);
        Product::create([
            'store_id' => $pendingStore->id,
            'category_id' => $catA->id,
            'brand_id' => $brandA->id,
            'name' => ['en' => 'Pending Store Headphones', 'ar' => 'سماعات متجر معلق'],
            'slug' => 'pending-headphones',
            'description' => ['en' => 'Pending', 'ar' => 'معلق'],
            'sku' => 'HP-PENDING',
            'price' => 50.00,
            'stock_quantity' => 5,
            'status' => 'published',
        ]);

        $response = $this->get('/search?q=Headphones');

        $response->assertStatus(200);
        $response->assertInertia(function (Assert $page) use ($catA, $catB, $brandA, $brandB) {
            $page->component('search')
                ->has('products.data', 3)
                ->where('categories', function ($categories) use ($catA, $catB) {
                    $catAItem = collect($categories)->firstWhere('id', $catA->id);
                    $catBItem = collect($categories)->firstWhere('id', $catB->id);

                    return $catAItem !== null
                        && $catAItem['products_count'] === 2
                        && $catBItem !== null
                        && $catBItem['products_count'] === 1;
                })
                ->where('brands', function ($brands) use ($brandA, $brandB) {
                    $brandAItem = collect($brands)->firstWhere('id', $brandA->id);
                    $brandBItem = collect($brands)->firstWhere('id', $brandB->id);

                    return $brandAItem !== null
                        && $brandAItem['products_count'] === 2
                        && $brandBItem !== null
                        && $brandBItem['products_count'] === 1;
                });
        });
    }

    public function test_search_page_filters_out_categories_and_brands_with_zero_matches_during_search(): void
    {
        $zeroCat = Category::create([
            'name' => ['en' => 'Zero Matches Cat', 'ar' => 'تصنيف صفر تطابق'],
            'slug' => 'zero-matches-cat',
            'is_active' => true,
        ]);

        $zeroBrand = Brand::create([
            'name' => ['en' => 'Zero Matches Brand', 'ar' => 'براند صفر تطابق'],
            'slug' => 'zero-matches-brand',
            'is_active' => true,
        ]);

        // Product that does not match search term "UniqueHeadset"
        Product::create([
            'store_id' => $this->store->id,
            'category_id' => $zeroCat->id,
            'brand_id' => $zeroBrand->id,
            'name' => ['en' => 'Completely Different Widget', 'ar' => 'قطعة مختلفة تماما'],
            'slug' => 'completely-different-widget',
            'description' => ['en' => 'No relation to headset', 'ar' => 'لا علاقة'],
            'sku' => 'WIDGET-01',
            'price' => 15.00,
            'stock_quantity' => 10,
            'status' => 'published',
        ]);

        // Product that matches search term "UniqueHeadset"
        Product::create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'brand_id' => $this->brand->id,
            'name' => ['en' => 'UniqueHeadset Pro Model', 'ar' => 'سماعة رأس فريدة برو'],
            'slug' => 'unique-headset-pro-model',
            'description' => ['en' => 'Exclusive headset', 'ar' => 'سماعة حصرية'],
            'sku' => 'UHP-01',
            'price' => 199.00,
            'stock_quantity' => 5,
            'status' => 'published',
        ]);

        $response = $this->get('/search?q=UniqueHeadset');

        $response->assertStatus(200);
        $response->assertInertia(function (Assert $page) use ($zeroCat, $zeroBrand) {
            $page->component('search')
                ->has('products.data', 1)
                ->where('categories', function ($categories) use ($zeroCat) {
                    return collect($categories)->where('id', $zeroCat->id)->isEmpty();
                })
                ->where('brands', function ($brands) use ($zeroBrand) {
                    return collect($brands)->where('id', $zeroBrand->id)->isEmpty();
                });
        });
    }

    public function test_category_page_displays_products_and_active_category(): void
    {
        Product::create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'brand_id' => $this->brand->id,
            'name' => ['en' => 'Wireless ANC Headphones', 'ar' => 'سماعات رأس لاسلكية'],
            'slug' => 'wireless-anc-headphones',
            'description' => ['en' => 'Superb sound quality.', 'ar' => 'جودة صوت ممتازة.'],
            'sku' => 'ANC-HEAD-01',
            'price' => 149.99,
            'stock_quantity' => 10,
            'status' => 'published',
        ]);

        $response = $this->get("/categories/{$this->category->slug}");

        $response->assertStatus(200);
        $response->assertInertia(function (Assert $page) {
            $page->component('search')
                ->has('products.data', 1)
                ->where('filters.category', $this->category->slug)
                ->where('activeCategory.slug', $this->category->slug)
                ->where('activeBrand', null);
        });
    }

    public function test_brand_page_displays_products_and_active_brand(): void
    {
        Product::create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'brand_id' => $this->brand->id,
            'name' => ['en' => 'SonyTech Soundbar Max', 'ar' => 'مكبر صوت ساوند بار سوني تك ماكس'],
            'slug' => 'sonytech-soundbar-max',
            'description' => ['en' => 'High fidelity soundbar.', 'ar' => 'مكبر صوت عالي النقاء.'],
            'sku' => 'SBAR-01',
            'price' => 299.99,
            'stock_quantity' => 4,
            'status' => 'published',
        ]);

        $response = $this->get("/brands/{$this->brand->slug}");

        $response->assertStatus(200);
        $response->assertInertia(function (Assert $page) {
            $page->component('search')
                ->has('products.data', 1)
                ->where('filters.brand', $this->brand->slug)
                ->where('activeBrand.slug', $this->brand->slug)
                ->where('activeCategory', null);
        });
    }

    public function test_category_page_supports_sorting_and_search_query(): void
    {
        Product::create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'brand_id' => $this->brand->id,
            'name' => ['en' => 'Audio Gear Earbuds Cheap', 'ar' => 'سماعات أذن رخيصة'],
            'slug' => 'audio-gear-earbuds-cheap',
            'description' => ['en' => 'Budget earbuds.', 'ar' => 'سماعات اقتصادية.'],
            'sku' => 'EAR-CHEAP',
            'price' => 29.99,
            'stock_quantity' => 20,
            'status' => 'published',
        ]);

        Product::create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'brand_id' => $this->brand->id,
            'name' => ['en' => 'Audio Gear Earbuds Luxury', 'ar' => 'سماعات أذن فاخرة'],
            'slug' => 'audio-gear-earbuds-luxury',
            'description' => ['en' => 'Luxury earbuds.', 'ar' => 'سماعات فاخرة.'],
            'sku' => 'EAR-LUX',
            'price' => 199.99,
            'stock_quantity' => 10,
            'status' => 'published',
        ]);

        $response = $this->get("/categories/{$this->category->slug}?q=Earbuds&sort=price_asc&direction=asc");

        $response->assertStatus(200);
        $response->assertInertia(function (Assert $page) {
            $page->component('search')
                ->has('products.data', 2)
                ->where('products.data.0.slug', 'audio-gear-earbuds-cheap')
                ->where('products.data.1.slug', 'audio-gear-earbuds-luxury')
                ->where('filters.category', $this->category->slug)
                ->where('filters.q', 'Earbuds')
                ->where('filters.sort', 'price_asc')
                ->where('filters.direction', 'asc');
        });
    }

    public function test_nav_catalog_api_returns_categories_and_brands(): void
    {
        Product::create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'brand_id' => $this->brand->id,
            'name' => ['en' => 'Active Catalog Product', 'ar' => 'منتج نشط'],
            'slug' => 'active-catalog-product',
            'description' => ['en' => 'Active item.', 'ar' => 'عنصر نشط.'],
            'sku' => 'ACT-01',
            'price' => 50.00,
            'stock_quantity' => 10,
            'status' => 'published',
        ]);

        $response = $this->getJson('/api/catalog/nav');

        $response->assertStatus(200);
        $response->assertJsonStructure([
            'categories' => [
                '*' => ['id', 'name', 'slug', 'products_count'],
            ],
            'brands' => [
                '*' => ['id', 'name', 'slug', 'products_count'],
            ],
        ]);
    }
}
