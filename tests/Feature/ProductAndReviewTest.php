<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\Review;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ProductAndReviewTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;
    protected User $vendor;
    protected User $customer;
    protected Store $store;
    protected Category $category;
    protected Product $product;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create([
            'role' => 'admin',
        ]);

        $this->vendor = User::factory()->create([
            'role' => 'vendor',
        ]);

        $this->customer = User::factory()->create([
            'role' => 'user',
        ]);

        $this->store = Store::factory()->create([
            'user_id' => $this->vendor->id,
            'status' => 'approved',
        ]);

        $this->category = Category::factory()->create([
            'is_active' => true,
        ]);

        $this->product = Product::factory()->create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'status' => 'published',
            'slug' => 'test-gadget-pro',
            'price' => 299.99,
            'stock_quantity' => 20,
        ]);
    }

    public function test_guest_can_view_product_details_page(): void
    {
        // Add an approved review
        Review::factory()->approved()->create([
            'product_id' => $this->product->id,
            'user_id' => $this->customer->id,
            'rating' => 5,
            'comment' => 'Exceptional performance and battery life!',
        ]);

        $response = $this->get(route('products.show', $this->product->slug));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('products/show')
            ->has('product')
            ->where('product.slug', 'test-gadget-pro')
            ->has('reviews', 1)
            ->where('userReview', null)
            ->has('relatedProducts')
        );
    }

    public function test_related_products_display_actual_product_images(): void
    {
        $related = Product::factory()->create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'status' => 'published',
            'slug' => 'test-related-item',
            'thumbnail' => null, // Intentionally null in products table
        ]);

        \App\Models\ProductImage::factory()->primary()->create([
            'product_id' => $related->id,
            'image_path' => 'https://example.com/actual-product-image.jpg',
        ]);

        $response = $this->get(route('products.show', $this->product->slug));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('products/show')
            ->has('relatedProducts', 1)
            ->where('relatedProducts.0.thumbnail', 'https://example.com/actual-product-image.jpg')
        );
    }

    public function test_authenticated_user_can_submit_review_which_defaults_to_pending_approval(): void
    {
        $response = $this->actingAs($this->customer)->post(route('reviews.store', $this->product->id), [
            'rating' => 4,
            'comment' => 'Very solid build quality, highly recommended!',
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('reviews', [
            'product_id' => $this->product->id,
            'user_id' => $this->customer->id,
            'rating' => 4,
            'comment' => 'Very solid build quality, highly recommended!',
            'is_approved' => false,
        ]);

        // Product cache should still be 0 since the review is unapproved
        $this->product->refresh();
        $this->assertEquals(0, $this->product->reviews_count);
    }

    public function test_customer_can_see_their_own_pending_review_on_product_page(): void
    {
        Review::factory()->pending()->create([
            'product_id' => $this->product->id,
            'user_id' => $this->customer->id,
            'rating' => 5,
            'comment' => 'Waiting for moderation.',
        ]);

        $response = $this->actingAs($this->customer)->get(route('products.show', $this->product->slug));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('products/show')
            ->where('reviews', []) // No approved reviews for public
            ->where('userReview.comment', 'Waiting for moderation.')
            ->where('userReview.is_approved', false)
        );
    }

    public function test_customer_can_edit_their_review_and_it_resets_to_pending(): void
    {
        $review = Review::factory()->approved()->create([
            'product_id' => $this->product->id,
            'user_id' => $this->customer->id,
            'rating' => 5,
            'comment' => 'Initial comment',
        ]);

        $response = $this->actingAs($this->customer)->put(route('reviews.update', $review->id), [
            'rating' => 4,
            'comment' => 'Updated comment after longer usage',
        ]);

        $response->assertRedirect();

        $review->refresh();
        $this->assertEquals(4, $review->rating);
        $this->assertEquals('Updated comment after longer usage', $review->comment);
        $this->assertFalse((bool) $review->is_approved);
    }

    public function test_customer_can_delete_their_review(): void
    {
        $review = Review::factory()->approved()->create([
            'product_id' => $this->product->id,
            'user_id' => $this->customer->id,
            'rating' => 5,
            'comment' => 'To be deleted',
        ]);

        $response = $this->actingAs($this->customer)->delete(route('reviews.destroy', $review->id));

        $response->assertRedirect();
        $this->assertDatabaseMissing('reviews', [
            'id' => $review->id,
        ]);
    }

    public function test_admin_can_access_reviews_moderation_page(): void
    {
        Review::factory()->count(3)->create([
            'product_id' => $this->product->id,
            'is_approved' => false,
        ]);

        $response = $this->actingAs($this->admin)->get(route('admin.reviews.index'));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('admin/reviews/index')
            ->has('reviews', 3)
            ->where('pendingCount', 3)
        );
    }

    public function test_admin_can_toggle_approval_status_of_review(): void
    {
        $review = Review::factory()->pending()->create([
            'product_id' => $this->product->id,
            'user_id' => $this->customer->id,
            'rating' => 5,
        ]);

        // Toggle from pending -> approved
        $response = $this->actingAs($this->admin)->patch(route('admin.reviews.toggle-approval', $review->id));

        $response->assertRedirect();

        $review->refresh();
        $this->assertTrue((bool) $review->is_approved);

        // Product rating cache should now include this approved review
        $this->product->refresh();
        $this->assertEquals(1, $this->product->reviews_count);
        $this->assertEquals(5.0, (float) $this->product->rating_cache);

        // Toggle from approved -> pending
        $this->actingAs($this->admin)->patch(route('admin.reviews.toggle-approval', $review->id));
        $review->refresh();
        $this->assertFalse((bool) $review->is_approved);

        $this->product->refresh();
        $this->assertEquals(0, $this->product->reviews_count);
    }
}
