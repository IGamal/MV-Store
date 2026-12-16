<?php

namespace Tests\Feature;

use App\Models\Banner;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderDispute;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ReturnRequest;
use App\Models\Store;
use App\Models\SupportChat;
use App\Models\SupportMessage;
use App\Models\User;
use App\Services\ImageCleanupService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ImageCleanupTest extends TestCase
{
    use RefreshDatabase;

    public function test_image_cleanup_service_resolves_and_deletes_storage_paths(): void
    {
        Storage::fake('public');

        // Put a fake file on public disk
        Storage::disk('public')->put('uploads/stores/test_logo.png', 'content');
        $this->assertTrue(Storage::disk('public')->exists('uploads/stores/test_logo.png'));

        // 1. Delete using root storage URL
        $deleted = ImageCleanupService::delete('/storage/uploads/stores/test_logo.png');
        $this->assertTrue($deleted);
        $this->assertFalse(Storage::disk('public')->exists('uploads/stores/test_logo.png'));

        // 2. Delete using full HTTP URL
        Storage::disk('public')->put('uploads/banners/full_url_banner.jpg', 'content');
        $fullUrl = 'http://localhost/storage/uploads/banners/full_url_banner.jpg';
        $deleted = ImageCleanupService::delete($fullUrl);
        $this->assertTrue($deleted);
        $this->assertFalse(Storage::disk('public')->exists('uploads/banners/full_url_banner.jpg'));

        // 3. Delete using disk relative path
        Storage::disk('public')->put('uploads/products/relative_prod.png', 'content');
        $deleted = ImageCleanupService::delete('uploads/products/relative_prod.png');
        $this->assertTrue($deleted);
        $this->assertFalse(Storage::disk('public')->exists('uploads/products/relative_prod.png'));

        // 4. External URLs should never be deleted
        $this->assertFalse(ImageCleanupService::delete('https://images.unsplash.com/photo-12345'));
        $this->assertFalse(ImageCleanupService::delete('https://via.placeholder.com/150'));

        // 5. Public app static assets should never be deleted
        $this->assertFalse(ImageCleanupService::delete('/images/default-avatar.png'));
    }

    public function test_vendor_editing_store_image_deletes_the_old_image(): void
    {
        Storage::fake('public');

        $vendor = User::factory()->create(['role' => 'vendor', 'email_verified_at' => now()]);

        // Place initial logo and banner on disk
        Storage::disk('public')->put('uploads/stores/old_logo.png', 'old logo');
        Storage::disk('public')->put('uploads/banners/old_banner.jpg', 'old banner');

        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Quantum Tech', 'ar' => 'كوانتم تك'],
            'slug' => 'quantum-tech',
            'logo' => '/storage/uploads/stores/old_logo.png',
            'banner' => '/storage/uploads/banners/old_banner.jpg',
            'status' => 'approved',
        ]);

        $this->assertTrue(Storage::disk('public')->exists('uploads/stores/old_logo.png'));
        $this->assertTrue(Storage::disk('public')->exists('uploads/banners/old_banner.jpg'));

        // Upload a new logo file
        $newLogoFile = UploadedFile::fake()->image('new_logo.png', 300, 300);

        $response = $this->actingAs($vendor)->put(route('vendor.stores.update', $store), [
            'name_en' => 'Quantum Tech Updated',
            'name_ar' => 'كوانتم تك المحدث',
            'logo_file' => $newLogoFile,
        ]);

        $response->assertRedirect();

        $store->refresh();
        $this->assertStringNotContainsString('old_logo.png', $store->logo);

        // Old logo file should be deleted from storage
        $this->assertFalse(Storage::disk('public')->exists('uploads/stores/old_logo.png'));

        // Old banner file should still exist as it was not changed
        $this->assertTrue(Storage::disk('public')->exists('uploads/banners/old_banner.jpg'));

        // Now update banner as well
        $newBannerFile = UploadedFile::fake()->image('new_banner.jpg', 800, 300);
        $this->actingAs($vendor)->put(route('vendor.stores.update', $store), [
            'name_en' => 'Quantum Tech Updated',
            'name_ar' => 'كوانتم تك المحدث',
            'banner_file' => $newBannerFile,
        ]);

        $store->refresh();
        $this->assertStringNotContainsString('old_banner.jpg', $store->banner);

        // Old banner should now be deleted
        $this->assertFalse(Storage::disk('public')->exists('uploads/banners/old_banner.jpg'));
    }

    public function test_vendor_deleting_store_deletes_its_images(): void
    {
        Storage::fake('public');

        $vendor = User::factory()->create(['role' => 'vendor', 'email_verified_at' => now()]);

        // Create 2 stores so vendor can delete one
        Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Remaining Store', 'ar' => 'متجر متبقي'],
            'slug' => 'remaining-store',
            'status' => 'approved',
        ]);

        Storage::disk('public')->put('uploads/stores/store_to_delete_logo.png', 'logo');
        Storage::disk('public')->put('uploads/banners/store_to_delete_banner.jpg', 'banner');

        $storeToDelete = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Store To Delete', 'ar' => 'متجر للحذف'],
            'slug' => 'store-to-delete',
            'logo' => '/storage/uploads/stores/store_to_delete_logo.png',
            'banner' => '/storage/uploads/banners/store_to_delete_banner.jpg',
            'status' => 'approved',
        ]);

        $this->assertTrue(Storage::disk('public')->exists('uploads/stores/store_to_delete_logo.png'));
        $this->assertTrue(Storage::disk('public')->exists('uploads/banners/store_to_delete_banner.jpg'));

        // Delete the store
        $response = $this->actingAs($vendor)->delete("/vendor/stores/{$storeToDelete->id}");
        $response->assertRedirect('/vendor/stores');

        $this->assertSoftDeleted('stores', ['id' => $storeToDelete->id]);

        // Logo and banner files must be deleted from storage
        $this->assertFalse(Storage::disk('public')->exists('uploads/stores/store_to_delete_logo.png'));
        $this->assertFalse(Storage::disk('public')->exists('uploads/banners/store_to_delete_banner.jpg'));
    }

    public function test_vendor_updating_product_image_deletes_old_image(): void
    {
        Storage::fake('public');

        $vendor = User::factory()->create(['role' => 'vendor', 'email_verified_at' => now()]);
        $store = Store::factory()->create(['user_id' => $vendor->id]);
        $category = Category::factory()->create(['is_active' => true]);

        Storage::disk('public')->put('uploads/products/old_prod_img.png', 'old image');

        $product = Product::factory()->create([
            'store_id' => $store->id,
            'category_id' => $category->id,
            'thumbnail' => '/storage/uploads/products/old_prod_img.png',
            'price' => 100,
            'stock_quantity' => 10,
        ]);

        ProductImage::create([
            'product_id' => $product->id,
            'image_path' => '/storage/uploads/products/old_prod_img.png',
            'is_primary' => true,
            'order' => 0,
        ]);

        $this->assertTrue(Storage::disk('public')->exists('uploads/products/old_prod_img.png'));

        // Vendor updates product with a new image upload
        $newImage = UploadedFile::fake()->image('new_prod_img.png', 400, 400);

        $response = $this->actingAs($vendor)->put(route('vendor.products.update', $product), [
            'store_id' => $store->id,
            'name_en' => 'Updated Product Name',
            'name_ar' => 'اسم المنتج المحدث',
            'description_en' => 'Updated description.',
            'description_ar' => 'وصف محدث.',
            'category_id' => $category->id,
            'sku' => $product->sku,
            'price' => 120,
            'stock_quantity' => 10,
            'image_file' => $newImage,
        ]);

        $response->assertRedirect();

        // Old image file must be deleted from storage
        $this->assertFalse(Storage::disk('public')->exists('uploads/products/old_prod_img.png'));

        // New image must exist on storage
        $newImageRecord = ProductImage::where('product_id', $product->id)->first();
        $this->assertNotNull($newImageRecord);
        $relativePath = ImageCleanupService::toRelativePath($newImageRecord->image_path);
        $this->assertTrue(Storage::disk('public')->exists($relativePath));
    }

    public function test_updating_product_gallery_deletes_removed_images_and_preserves_kept_images(): void
    {
        Storage::fake('public');

        $vendor = User::factory()->create(['role' => 'vendor', 'email_verified_at' => now()]);
        $store = Store::factory()->create(['user_id' => $vendor->id]);
        $category = Category::factory()->create(['is_active' => true]);

        // Put 2 images in storage
        Storage::disk('public')->put('uploads/products/kept_image.jpg', 'kept');
        Storage::disk('public')->put('uploads/products/removed_image.jpg', 'removed');

        $product = Product::factory()->create([
            'store_id' => $store->id,
            'category_id' => $category->id,
            'thumbnail' => '/storage/uploads/products/kept_image.jpg',
        ]);

        ProductImage::create([
            'product_id' => $product->id,
            'image_path' => '/storage/uploads/products/kept_image.jpg',
            'is_primary' => true,
            'order' => 0,
        ]);

        ProductImage::create([
            'product_id' => $product->id,
            'image_path' => '/storage/uploads/products/removed_image.jpg',
            'is_primary' => false,
            'order' => 1,
        ]);

        $this->assertTrue(Storage::disk('public')->exists('uploads/products/kept_image.jpg'));
        $this->assertTrue(Storage::disk('public')->exists('uploads/products/removed_image.jpg'));

        // New gallery: keep kept_image.jpg, remove removed_image.jpg, add new_gallery_image.jpg
        Storage::disk('public')->put('uploads/products/new_gallery_image.jpg', 'new');

        $newGallery = [
            [
                'image_path' => '/storage/uploads/products/kept_image.jpg',
                'is_primary' => true,
                'order' => 0,
            ],
            [
                'image_path' => '/storage/uploads/products/new_gallery_image.jpg',
                'is_primary' => false,
                'order' => 1,
            ],
        ];

        $response = $this->actingAs($vendor)->put(route('vendor.products.update', $product), [
            'store_id' => $store->id,
            'name_en' => 'Gallery Product',
            'name_ar' => 'منتج معرض',
            'description_en' => 'Desc',
            'description_ar' => 'وصف',
            'category_id' => $category->id,
            'sku' => $product->sku,
            'price' => 50,
            'stock_quantity' => 10,
            'gallery_images' => $newGallery,
        ]);

        $response->assertRedirect();

        // Kept image must still exist on storage
        $this->assertTrue(Storage::disk('public')->exists('uploads/products/kept_image.jpg'));

        // Removed image must be deleted from storage
        $this->assertFalse(Storage::disk('public')->exists('uploads/products/removed_image.jpg'));

        // New image must still exist on storage
        $this->assertTrue(Storage::disk('public')->exists('uploads/products/new_gallery_image.jpg'));
    }

    public function test_deleting_product_deletes_its_thumbnail_and_gallery_images(): void
    {
        Storage::fake('public');

        $vendor = User::factory()->create(['role' => 'vendor', 'email_verified_at' => now()]);
        $store = Store::factory()->create(['user_id' => $vendor->id]);
        $category = Category::factory()->create(['is_active' => true]);

        Storage::disk('public')->put('uploads/products/prod_thumb.png', 'thumb');
        Storage::disk('public')->put('uploads/products/prod_gallery1.png', 'g1');
        Storage::disk('public')->put('uploads/products/prod_gallery2.png', 'g2');

        $product = Product::factory()->create([
            'store_id' => $store->id,
            'category_id' => $category->id,
            'thumbnail' => '/storage/uploads/products/prod_thumb.png',
        ]);

        ProductImage::create([
            'product_id' => $product->id,
            'image_path' => '/storage/uploads/products/prod_gallery1.png',
            'is_primary' => false,
            'order' => 0,
        ]);

        ProductImage::create([
            'product_id' => $product->id,
            'image_path' => '/storage/uploads/products/prod_gallery2.png',
            'is_primary' => false,
            'order' => 1,
        ]);

        $this->assertTrue(Storage::disk('public')->exists('uploads/products/prod_thumb.png'));
        $this->assertTrue(Storage::disk('public')->exists('uploads/products/prod_gallery1.png'));
        $this->assertTrue(Storage::disk('public')->exists('uploads/products/prod_gallery2.png'));

        // Vendor deletes the product
        $response = $this->actingAs($vendor)->delete(route('vendor.products.destroy', $product));
        $response->assertRedirect();

        $this->assertSoftDeleted('products', ['id' => $product->id]);

        // Thumbnail and all gallery images should be deleted from storage
        $this->assertFalse(Storage::disk('public')->exists('uploads/products/prod_thumb.png'));
        $this->assertFalse(Storage::disk('public')->exists('uploads/products/prod_gallery1.png'));
        $this->assertFalse(Storage::disk('public')->exists('uploads/products/prod_gallery2.png'));
    }

    public function test_brand_category_and_banner_delete_old_image_on_update_and_delete(): void
    {
        Storage::fake('public');

        // Brand
        Storage::disk('public')->put('uploads/brands/old_brand.png', 'brand');
        $brand = Brand::create([
            'name' => ['en' => 'Brand Test', 'ar' => 'ماركة'],
            'slug' => 'brand-test',
            'logo' => '/storage/uploads/brands/old_brand.png',
        ]);
        $this->assertTrue(Storage::disk('public')->exists('uploads/brands/old_brand.png'));

        // Update brand logo
        Storage::disk('public')->put('uploads/brands/new_brand.png', 'new brand');
        $brand->update(['logo' => '/storage/uploads/brands/new_brand.png']);
        $this->assertFalse(Storage::disk('public')->exists('uploads/brands/old_brand.png'));
        $this->assertTrue(Storage::disk('public')->exists('uploads/brands/new_brand.png'));

        // Delete brand
        $brand->delete();
        $this->assertFalse(Storage::disk('public')->exists('uploads/brands/new_brand.png'));

        // Category
        Storage::disk('public')->put('uploads/categories/cat.png', 'cat');
        $category = Category::create([
            'name' => ['en' => 'Cat Test', 'ar' => 'تصنيف'],
            'slug' => 'cat-test',
            'image' => '/storage/uploads/categories/cat.png',
        ]);
        $this->assertTrue(Storage::disk('public')->exists('uploads/categories/cat.png'));
        $category->delete();
        $this->assertFalse(Storage::disk('public')->exists('uploads/categories/cat.png'));

        // Banner
        Storage::disk('public')->put('uploads/banners/banner.png', 'banner');
        $banner = Banner::create([
            'title' => ['en' => 'Sale', 'ar' => 'خصم'],
            'image' => '/storage/uploads/banners/banner.png',
        ]);
        $this->assertTrue(Storage::disk('public')->exists('uploads/banners/banner.png'));
        $banner->delete();
        $this->assertFalse(Storage::disk('public')->exists('uploads/banners/banner.png'));
    }

    public function test_deleting_store_cascades_cleanup_to_all_child_product_and_variant_photos(): void
    {
        Storage::fake('public');

        $vendor = User::factory()->create(['role' => 'vendor', 'email_verified_at' => now()]);
        Store::factory()->create(['user_id' => $vendor->id, 'status' => 'approved']);

        Storage::disk('public')->put('uploads/stores/parent_store_logo.png', 'logo');
        Storage::disk('public')->put('uploads/banners/parent_store_banner.jpg', 'banner');
        Storage::disk('public')->put('uploads/products/child_thumb.png', 'thumb');
        Storage::disk('public')->put('uploads/products/child_gallery.png', 'gallery');
        Storage::disk('public')->put('uploads/products/child_variant_red.png', 'variant');

        $store = Store::factory()->create([
            'user_id' => $vendor->id,
            'logo' => '/storage/uploads/stores/parent_store_logo.png',
            'banner' => '/storage/uploads/banners/parent_store_banner.jpg',
            'status' => 'approved',
        ]);

        $category = Category::factory()->create(['is_active' => true]);
        $product = Product::factory()->create([
            'store_id' => $store->id,
            'category_id' => $category->id,
            'thumbnail' => '/storage/uploads/products/child_thumb.png',
            'variants' => [
                'colors' => [
                    ['name_en' => 'Red', 'name_ar' => 'أحمر', 'value' => 'red', 'image' => '/storage/uploads/products/child_variant_red.png'],
                ],
            ],
        ]);

        ProductImage::create([
            'product_id' => $product->id,
            'image_path' => '/storage/uploads/products/child_gallery.png',
            'is_primary' => false,
            'order' => 0,
        ]);

        $this->actingAs($vendor)->delete("/vendor/stores/{$store->id}")->assertRedirect('/vendor/stores');

        $this->assertFalse(Storage::disk('public')->exists('uploads/stores/parent_store_logo.png'));
        $this->assertFalse(Storage::disk('public')->exists('uploads/banners/parent_store_banner.jpg'));
        $this->assertFalse(Storage::disk('public')->exists('uploads/products/child_thumb.png'));
        $this->assertFalse(Storage::disk('public')->exists('uploads/products/child_gallery.png'));
        $this->assertFalse(Storage::disk('public')->exists('uploads/products/child_variant_red.png'));
    }

    public function test_deleting_parent_user_order_and_support_chat_cleans_all_child_photos(): void
    {
        Storage::fake('public');

        Storage::disk('public')->put('uploads/avatars/user_avatar.png', 'avatar');
        Storage::disk('public')->put('uploads/stores/owned_store_logo.png', 'owned store logo');
        Storage::disk('public')->put('uploads/products/owned_prod_thumb.png', 'owned prod thumb');
        Storage::disk('public')->put('returns/proof1.jpg', 'proof');
        Storage::disk('public')->put('uploads/general/dispute1.jpg', 'dispute');
        Storage::disk('public')->put('uploads/chat/msg_attachment.png', 'chat');

        $user = User::factory()->create([
            'role' => 'user',
            'avatar' => '/storage/uploads/avatars/user_avatar.png',
        ]);
        $vendor = User::factory()->create(['role' => 'vendor']);
        $vendorStore = Store::factory()->create([
            'user_id' => $vendor->id,
            'logo' => '/storage/uploads/stores/owned_store_logo.png',
        ]);
        $category = Category::factory()->create(['is_active' => true]);
        Product::factory()->create([
            'store_id' => $vendorStore->id,
            'category_id' => $category->id,
            'thumbnail' => '/storage/uploads/products/owned_prod_thumb.png',
        ]);

        $order = Order::create([
            'user_id' => $user->id,
            'order_number' => 'ORD-CLEANUP-1',
            'status' => 'delivered',
            'currency' => 'USD',
            'subtotal' => 50,
            'tax' => 0,
            'shipping_fee' => 0,
            'discount' => 0,
            'total' => 50,
            'payment_method' => 'cod',
            'payment_status' => 'paid',
            'shipping_address' => ['city' => 'Riyadh', 'street' => 'King Fahd Rd'],
        ]);

        ReturnRequest::create([
            'return_number' => 'RET-CLEANUP-1',
            'user_id' => $user->id,
            'order_id' => $order->id,
            'store_id' => $vendorStore->id,
            'status' => 'pending',
            'reason' => 'defective',
            'preferred_resolution' => 'refund',
            'refund_amount' => 50,
            'proof_images' => ['/storage/returns/proof1.jpg'],
        ]);

        OrderDispute::create([
            'dispute_number' => 'DSP-CLEANUP-1',
            'order_id' => $order->id,
            'store_id' => $vendorStore->id,
            'user_id' => $user->id,
            'reason' => 'damaged',
            'description' => 'Damaged item',
            'evidence_images' => ['/storage/uploads/general/dispute1.jpg'],
            'status' => 'open',
        ]);

        $chat = SupportChat::create([
            'user_id' => $user->id,
            'store_id' => $vendorStore->id,
            'order_id' => $order->id,
            'subject' => 'Help with item',
            'status' => 'open',
        ]);

        SupportMessage::create([
            'support_chat_id' => $chat->id,
            'sender_id' => $user->id,
            'sender_type' => 'user',
            'message' => 'Photo attached',
            'attachments' => [
                ['name' => 'msg_attachment.png', 'url' => '/storage/uploads/chat/msg_attachment.png', 'mime' => 'image/png', 'is_image' => true],
            ],
        ]);

        // Deleting parent SupportChat deletes child message attachments
        $chat->delete();
        $this->assertFalse(Storage::disk('public')->exists('uploads/chat/msg_attachment.png'));

        // Deleting parent Order deletes child return proof_images & dispute evidence_images
        $order->delete();
        $this->assertFalse(Storage::disk('public')->exists('returns/proof1.jpg'));
        $this->assertFalse(Storage::disk('public')->exists('uploads/general/dispute1.jpg'));

        // Deleting parent User deletes avatar
        $user->delete();
        $this->assertFalse(Storage::disk('public')->exists('uploads/avatars/user_avatar.png'));

        // Deleting parent Vendor User cascades to owned Store logo & child Product thumbnail
        $vendor->delete();
        $this->assertFalse(Storage::disk('public')->exists('uploads/stores/owned_store_logo.png'));
        $this->assertFalse(Storage::disk('public')->exists('uploads/products/owned_prod_thumb.png'));
    }

    public function test_deleting_or_updating_product_cleans_variant_color_images(): void
    {
        Storage::fake('public');

        $vendor = User::factory()->create(['role' => 'vendor']);
        $store = Store::factory()->create(['user_id' => $vendor->id]);
        $category = Category::factory()->create(['is_active' => true]);

        Storage::disk('public')->put('uploads/products/color_blue.png', 'blue');
        Storage::disk('public')->put('uploads/products/color_green.png', 'green');

        $product = Product::factory()->create([
            'store_id' => $store->id,
            'category_id' => $category->id,
            'variants' => [
                'colors' => [
                    ['name_en' => 'Blue', 'name_ar' => 'أزرق', 'value' => 'blue', 'image' => '/storage/uploads/products/color_blue.png'],
                ],
            ],
        ]);

        // Updating color variant deletes removed variant photo
        $product->update([
            'variants' => [
                'colors' => [
                    ['name_en' => 'Green', 'name_ar' => 'أخضر', 'value' => 'green', 'image' => '/storage/uploads/products/color_green.png'],
                ],
            ],
        ]);
        $this->assertFalse(Storage::disk('public')->exists('uploads/products/color_blue.png'));
        $this->assertTrue(Storage::disk('public')->exists('uploads/products/color_green.png'));

        // Deleting parent product deletes remaining variant photo
        $product->delete();
        $this->assertFalse(Storage::disk('public')->exists('uploads/products/color_green.png'));
    }
}
