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

class ImageUploadTest extends TestCase
{
    use RefreshDatabase;

    public function test_vendor_can_upload_image_via_media_endpoint(): void
    {
        Storage::fake('public');

        $vendor = User::factory()->create(['role' => 'vendor', 'email_verified_at' => now()]);
        $file = UploadedFile::fake()->image('logo.png', 400, 400);

        $response = $this->actingAs($vendor)->postJson(route('vendor.upload-image'), [
            'image' => $file,
            'folder' => 'stores',
        ]);

        $response->assertStatus(201);
        $response->assertJsonStructure(['success', 'url', 'path']);
        $this->assertTrue($response->json('success'));

        $path = $response->json('path');
        Storage::disk('public')->assertExists($path);
    }

    public function test_vendor_can_create_storefront_with_uploaded_logo_and_banner(): void
    {
        Storage::fake('public');

        $vendor = User::factory()->create(['role' => 'vendor', 'email_verified_at' => now()]);
        $logo = UploadedFile::fake()->image('store_logo.png', 500, 500);
        $banner = UploadedFile::fake()->image('store_banner.jpg', 1200, 400);

        $response = $this->actingAs($vendor)->post(route('vendor.stores.store'), [
            'name_en' => 'Quantum Gear Store',
            'name_ar' => 'متجر كوانتم',
            'slug' => 'quantum-gear-store',
            'logo_file' => $logo,
            'banner_file' => $banner,
            'email' => 'gear@quantum.test',
        ]);

        $response->assertRedirect(route('vendor.stores.index'));

        $store = Store::where('slug', 'quantum-gear-store')->first();
        $this->assertNotNull($store);
        $this->assertNotNull($store->logo);
        $this->assertNotNull($store->banner);
        $this->assertStringContainsString('/storage/uploads/stores/', $store->logo);
        $this->assertStringContainsString('/storage/uploads/banners/', $store->banner);
    }

    public function test_vendor_can_create_product_with_image_upload(): void
    {
        Storage::fake('public');

        $vendor = User::factory()->create(['role' => 'vendor', 'email_verified_at' => now()]);
        $store = Store::factory()->create(['user_id' => $vendor->id]);
        $category = Category::factory()->create(['is_active' => true]);

        $imageFile = UploadedFile::fake()->image('headphone.png', 600, 600);

        $response = $this->actingAs($vendor)->post(route('vendor.products.store'), [
            'store_id' => $store->id,
            'name_en' => 'Pro Wireless Earbuds',
            'name_ar' => 'سماعات أذن لاسلكية',
            'description_en' => 'High quality audio earbuds.',
            'description_ar' => 'سماعات صوتية عالية الجودة.',
            'category_id' => $category->id,
            'sku' => 'SKU-EARBUDS-01',
            'price' => 79.99,
            'stock_quantity' => 25,
            'image_file' => $imageFile,
        ]);

        $response->assertRedirect();

        $product = Product::where('sku', 'SKU-EARBUDS-01')->first();
        $this->assertNotNull($product);

        $image = ProductImage::where('product_id', $product->id)->first();
        $this->assertNotNull($image);
        $this->assertTrue($image->is_primary);
        $this->assertStringContainsString('/storage/uploads/products/', $image->image_path);
    }

    public function test_vendor_can_update_product_image_with_new_upload(): void
    {
        Storage::fake('public');

        $vendor = User::factory()->create(['role' => 'vendor', 'email_verified_at' => now()]);
        $store = Store::factory()->create(['user_id' => $vendor->id]);
        $category = Category::factory()->create(['is_active' => true]);

        $product = Product::factory()->create([
            'store_id' => $store->id,
            'category_id' => $category->id,
            'price' => 50,
            'stock_quantity' => 10,
        ]);

        ProductImage::create([
            'product_id' => $product->id,
            'image_path' => 'https://old.url/image.png',
            'is_primary' => true,
            'order' => 0,
        ]);

        $newImage = UploadedFile::fake()->image('updated_headphone.png', 600, 600);

        $response = $this->actingAs($vendor)->put(route('vendor.products.update', $product), [
            'store_id' => $store->id,
            'name_en' => 'Updated Product Name',
            'name_ar' => 'اسم محدث',
            'description_en' => 'Updated description.',
            'description_ar' => 'وصف محدث.',
            'category_id' => $category->id,
            'sku' => $product->sku,
            'price' => 60,
            'stock_quantity' => 15,
            'image_file' => $newImage,
        ]);

        $response->assertRedirect();

        $image = ProductImage::where('product_id', $product->id)->first();
        $this->assertNotNull($image);
        $this->assertStringContainsString('/storage/uploads/products/', $image->image_path);
    }
}
