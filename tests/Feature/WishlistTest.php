<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use App\Models\Wishlist;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class WishlistTest extends TestCase
{
    use RefreshDatabase;

    protected User $user;
    protected Store $store;
    protected Category $category;
    protected Product $product;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->create([
            'role' => 'user',
        ]);

        $vendor = User::factory()->create(['role' => 'vendor']);

        $this->store = Store::factory()->create([
            'user_id' => $vendor->id,
            'status' => 'approved',
        ]);

        $this->category = Category::factory()->create([
            'is_active' => true,
        ]);

        $this->product = Product::factory()->create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'status' => 'published',
            'slug' => 'test-gadget-wishlist',
            'price' => 199.99,
            'stock_quantity' => 15,
        ]);
    }

    public function test_user_can_view_wishlist_page(): void
    {
        Wishlist::create([
            'user_id' => $this->user->id,
            'product_id' => $this->product->id,
        ]);

        $response = $this->actingAs($this->user)->get(route('wishlist.index'));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('wishlist/index')
            ->has('wishlistProducts', 1)
            ->where('wishlistProducts.0.slug', 'test-gadget-wishlist')
        );
    }

    public function test_user_can_toggle_product_in_wishlist(): void
    {
        // Toggle in
        $response = $this->actingAs($this->user)->post(route('wishlist.toggle', $this->product->id));
        $response->assertRedirect();

        $this->assertDatabaseHas('wishlists', [
            'user_id' => $this->user->id,
            'product_id' => $this->product->id,
        ]);

        // Toggle out
        $response = $this->actingAs($this->user)->post(route('wishlist.toggle', $this->product->id));
        $response->assertRedirect();

        $this->assertDatabaseMissing('wishlists', [
            'user_id' => $this->user->id,
            'product_id' => $this->product->id,
        ]);
    }

    public function test_ajax_toggle_returns_json_state(): void
    {
        $response = $this->actingAs($this->user)
            ->postJson(route('wishlist.toggle', $this->product->id));

        $response->assertOk();
        $response->assertJson([
            'success' => true,
            'isWishlisted' => true,
        ]);

        $response2 = $this->actingAs($this->user)
            ->postJson(route('wishlist.toggle', $this->product->id));

        $response2->assertOk();
        $response2->assertJson([
            'success' => true,
            'isWishlisted' => false,
        ]);
    }

    public function test_guest_can_toggle_wishlist_in_session(): void
    {
        $response = $this->post(route('wishlist.toggle', $this->product->id));
        $response->assertRedirect();
        $response->assertSessionHas('guest_wishlist', [$this->product->id]);

        // Toggle out
        $response2 = $this->post(route('wishlist.toggle', $this->product->id));
        $response2->assertRedirect();
        $response2->assertSessionHas('guest_wishlist', []);
    }

    public function test_user_can_remove_product_from_wishlist(): void
    {
        Wishlist::create([
            'user_id' => $this->user->id,
            'product_id' => $this->product->id,
        ]);

        $response = $this->actingAs($this->user)->delete(route('wishlist.destroy', $this->product->id));

        $response->assertRedirect();
        $this->assertDatabaseMissing('wishlists', [
            'user_id' => $this->user->id,
            'product_id' => $this->product->id,
        ]);
    }

    public function test_user_can_clear_wishlist(): void
    {
        $product2 = Product::factory()->create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'status' => 'published',
        ]);

        Wishlist::create(['user_id' => $this->user->id, 'product_id' => $this->product->id]);
        Wishlist::create(['user_id' => $this->user->id, 'product_id' => $product2->id]);

        $response = $this->actingAs($this->user)->delete(route('wishlist.clear'));

        $response->assertRedirect();
        $this->assertEquals(0, Wishlist::where('user_id', $this->user->id)->count());
    }
}
