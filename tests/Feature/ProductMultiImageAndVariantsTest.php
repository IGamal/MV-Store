<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ProductMultiImageAndVariantsTest extends TestCase
{
    use RefreshDatabase;

    public function test_vendor_can_create_product_with_multiple_images_and_color_assignment(): void
    {
        Storage::fake('public');

        $vendor = User::factory()->create(['role' => 'vendor', 'email_verified_at' => now()]);
        $store = Store::factory()->create(['user_id' => $vendor->id]);
        $category = Category::factory()->create(['is_active' => true]);

        $variants = [
            'colors' => [
                [
                    'name_en' => 'Midnight Black',
                    'name_ar' => 'أسود ليلي',
                    'value' => 'midnight-black',
                    'hex' => '#111827',
                    'image' => '/storage/uploads/products/black.jpg',
                ],
                [
                    'name_en' => 'Silver White',
                    'name_ar' => 'فضي أبيض',
                    'value' => 'silver-white',
                    'hex' => '#f3f4f6',
                    'image' => '/storage/uploads/products/silver.jpg',
                ],
            ],
            'configurations' => [
                [
                    'name_en' => '256 GB',
                    'name_ar' => '256 جيجابايت',
                    'value' => '256gb',
                    'price_diff' => 100,
                ],
                [
                    'name_en' => '512 GB',
                    'name_ar' => '512 جيجابايت',
                    'value' => '512gb',
                    'price_diff' => 200,
                ],
            ],
            'sizes' => [
                [
                    'name_en' => 'Standard',
                    'name_ar' => 'قياسي',
                    'value' => 'standard',
                    'price_diff' => 0,
                ],
            ],
        ];

        $galleryImages = [
            [
                'image_path' => '/storage/uploads/products/black.jpg',
                'variant_color' => 'midnight-black',
                'is_primary' => true,
                'order' => 0,
            ],
            [
                'image_path' => '/storage/uploads/products/silver.jpg',
                'variant_color' => 'silver-white',
                'is_primary' => false,
                'order' => 1,
            ],
            [
                'image_path' => '/storage/uploads/products/angle3.jpg',
                'variant_color' => null,
                'is_primary' => false,
                'order' => 2,
            ],
        ];

        $response = $this->actingAs($vendor)->post(route('vendor.products.store'), [
            'store_id' => $store->id,
            'name_en' => 'Flagship Phone Ultra',
            'name_ar' => 'الهاتف الرائد الترا',
            'description_en' => 'Super high performance device.',
            'description_ar' => 'جهاز فائق الأداء والسرعة.',
            'category_id' => $category->id,
            'sku' => 'SKU-FLAGSHIP-01',
            'price' => 999.00,
            'stock_quantity' => 50,
            'variants' => $variants,
            'gallery_images' => $galleryImages,
        ]);

        $response->assertRedirect();

        $product = Product::where('sku', 'SKU-FLAGSHIP-01')->first();
        $this->assertNotNull($product);

        // Verify product variants JSON
        $this->assertIsArray($product->variants);
        $this->assertCount(2, $product->variants['colors']);
        $this->assertEquals('midnight-black', $product->variants['colors'][0]['value']);
        $this->assertEquals('/storage/uploads/products/black.jpg', $product->variants['colors'][0]['image']);
        $this->assertEquals('silver-white', $product->variants['colors'][1]['value']);
        $this->assertEquals('/storage/uploads/products/silver.jpg', $product->variants['colors'][1]['image']);

        // Verify configurations & sizes
        $this->assertCount(2, $product->variants['configurations']);
        $this->assertEquals(100.0, (float) $product->variants['configurations'][0]['price_diff']);
        $this->assertCount(1, $product->variants['sizes']);

        // Verify multiple product images in database
        $images = ProductImage::where('product_id', $product->id)->orderBy('order')->get();
        $this->assertCount(3, $images);
        $this->assertTrue($images[0]->is_primary);
        $this->assertEquals('midnight-black', $images[0]->variant_color);
        $this->assertEquals('silver-white', $images[1]->variant_color);
        $this->assertNull($images[2]->variant_color);

        // Verify thumbnail set to primary
        $this->assertEquals('/storage/uploads/products/black.jpg', $product->thumbnail);
    }

    public function test_vendor_can_update_product_variants_and_gallery(): void
    {
        $vendor = User::factory()->create(['role' => 'vendor', 'email_verified_at' => now()]);
        $store = Store::factory()->create(['user_id' => $vendor->id]);
        $category = Category::factory()->create(['is_active' => true]);

        $product = Product::factory()->create([
            'store_id' => $store->id,
            'category_id' => $category->id,
            'price' => 500,
            'stock_quantity' => 20,
        ]);

        $updatedVariants = [
            'colors' => [
                [
                    'name_en' => 'Ocean Blue',
                    'name_ar' => 'أزرق محيطي',
                    'value' => 'ocean-blue',
                    'hex' => '#0284c7',
                    'image' => '/storage/uploads/products/blue.jpg',
                ],
            ],
            'configurations' => [
                [
                    'name_en' => '1 TB Extreme',
                    'name_ar' => '1 تيرابايت فائق',
                    'value' => '1tb-extreme',
                    'price_diff' => 350,
                ],
            ],
            'sizes' => [],
        ];

        $updatedGallery = [
            [
                'image_path' => '/storage/uploads/products/blue.jpg',
                'variant_color' => 'ocean-blue',
                'is_primary' => true,
                'order' => 0,
            ],
        ];

        $response = $this->actingAs($vendor)->put(route('vendor.products.update', $product), [
            'store_id' => $store->id,
            'name_en' => $product->name['en'],
            'name_ar' => $product->name['ar'],
            'description_en' => $product->description['en'],
            'description_ar' => $product->description['ar'],
            'category_id' => $category->id,
            'sku' => $product->sku,
            'price' => 550,
            'stock_quantity' => 15,
            'variants' => $updatedVariants,
            'gallery_images' => $updatedGallery,
        ]);

        $response->assertRedirect();

        $product->refresh();
        $this->assertEquals(1, count($product->variants['colors']));
        $this->assertEquals('ocean-blue', $product->variants['colors'][0]['value']);
        $this->assertEquals('/storage/uploads/products/blue.jpg', $product->variants['colors'][0]['image']);

        $images = ProductImage::where('product_id', $product->id)->get();
        $this->assertCount(1, $images);
        $this->assertEquals('ocean-blue', $images[0]->variant_color);
        $this->assertTrue($images[0]->is_primary);
    }

    public function test_storefront_displays_product_with_variants_and_images(): void
    {
        $vendor = User::factory()->create(['role' => 'vendor']);
        $store = Store::factory()->create(['user_id' => $vendor->id, 'status' => 'approved']);
        $category = Category::factory()->create(['is_active' => true]);

        $product = Product::factory()->create([
            'store_id' => $store->id,
            'category_id' => $category->id,
            'status' => 'published',
            'slug' => 'demo-variant-phone',
            'variants' => [
                'colors' => [
                    ['name' => ['en' => 'Graphite', 'ar' => 'غرافيت'], 'value' => 'graphite', 'hex' => '#333333', 'image' => '/storage/products/graphite.jpg'],
                    ['name' => ['en' => 'Gold', 'ar' => 'ذهبي'], 'value' => 'gold', 'hex' => '#ffd700', 'image' => '/storage/products/gold.jpg'],
                ],
                'configurations' => [
                    ['name' => ['en' => '128GB', 'ar' => '128 جيجابايت'], 'value' => '128gb', 'price_diff' => 0],
                ],
            ],
        ]);

        ProductImage::create([
            'product_id' => $product->id,
            'image_path' => '/storage/products/graphite.jpg',
            'variant_color' => 'graphite',
            'is_primary' => true,
            'order' => 0,
        ]);

        ProductImage::create([
            'product_id' => $product->id,
            'image_path' => '/storage/products/gold.jpg',
            'variant_color' => 'gold',
            'is_primary' => false,
            'order' => 1,
        ]);

        $response = $this->get(route('products.show', $product->slug));
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) =>
            $page->component('products/show')
                ->has('product.variants.colors', 2)
                ->where('product.variants.colors.0.value', 'graphite')
                ->where('product.variants.colors.1.value', 'gold')
                ->has('product.images', 2)
                ->where('product.images.0.variant_color', 'graphite')
                ->where('product.images.1.variant_color', 'gold')
        );
    }
}
