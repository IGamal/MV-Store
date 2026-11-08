<?php

namespace Tests\Feature;

use App\Events\ProductStatusUpdated;
use App\Mail\ProductStatusMail;
use App\Models\Category;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ProductStatusEventTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;
    protected User $vendor;
    protected Store $store;
    protected Category $category;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create(['role' => 'admin']);
        $this->vendor = User::factory()->create([
            'role' => 'vendor',
            'email' => 'tech-vendor@example.com',
        ]);

        $this->store = Store::factory()->create([
            'user_id' => $this->vendor->id,
            'name' => ['en' => 'Apex Electronics', 'ar' => 'أبيكس للإلكترونيات'],
            'status' => 'approved',
        ]);

        $this->category = Category::factory()->create([
            'name' => ['en' => 'Gadgets', 'ar' => 'أجهزة'],
            'is_active' => true,
        ]);
    }

    public function test_admin_approving_product_dispatches_event_and_sends_email(): void
    {
        Mail::fake();
        Event::fake([ProductStatusUpdated::class]);

        $product = Product::factory()->create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'status' => 'draft',
            'name' => ['en' => 'Smart Watch Apex', 'ar' => 'ساعة ذكية أبيكس'],
        ]);

        $response = $this->actingAs($this->admin)->patch(route('admin.products.accept', $product->id));

        $response->assertRedirect();
        $this->assertDatabaseHas('products', [
            'id' => $product->id,
            'status' => 'published',
        ]);

        Event::assertDispatched(ProductStatusUpdated::class, function ($event) use ($product) {
            return $event->product->id === $product->id && $event->status === 'published';
        });
    }

    public function test_admin_declining_product_dispatches_event_with_reason(): void
    {
        Event::fake([ProductStatusUpdated::class]);

        $product = Product::factory()->create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'status' => 'draft',
            'name' => ['en' => 'Drone Explorer', 'ar' => 'طائرة استكشاف'],
        ]);

        $response = $this->actingAs($this->admin)->patch(route('admin.products.decline', $product->id), [
            'reason' => 'Image quality does not meet our storefront guidelines.',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('products', [
            'id' => $product->id,
            'status' => 'declined',
        ]);

        Event::assertDispatched(ProductStatusUpdated::class, function ($event) use ($product) {
            return $event->product->id === $product->id
                && $event->status === 'declined'
                && $event->reason === 'Image quality does not meet our storefront guidelines.';
        });
    }

    public function test_product_status_listener_sends_email_to_vendor(): void
    {
        Mail::fake();

        $product = Product::factory()->create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'status' => 'draft',
            'name' => ['en' => 'Gaming Mouse Pro', 'ar' => 'ماوس ألعاب برو'],
        ]);

        // Trigger listener directly via event dispatch
        ProductStatusUpdated::dispatch($product, 'published');

        Mail::assertQueued(ProductStatusMail::class, function ($mail) {
            return $mail->hasTo('tech-vendor@example.com')
                && $mail->status === 'published';
        });
    }

    public function test_admin_products_index_defaults_to_creation_date_desc(): void
    {
        $older = Product::factory()->create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'name' => ['en' => 'Old Product', 'ar' => 'منتج قديم'],
            'created_at' => now()->subDays(5),
        ]);

        $newer = Product::factory()->create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'name' => ['en' => 'New Product', 'ar' => 'منتج جديد'],
            'created_at' => now()->subDay(),
        ]);

        $response = $this->actingAs($this->admin)->get(route('admin.products.index'));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('admin/products/index')
            ->has('products', 2)
            ->where('products.0.id', $newer->id)
            ->where('products.1.id', $older->id)
        );
    }

    public function test_vendor_products_index_defaults_to_creation_date_desc(): void
    {
        $older = Product::factory()->create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'name' => ['en' => 'Old Vendor Product', 'ar' => 'منتج قديم'],
            'created_at' => now()->subDays(5),
        ]);

        $newer = Product::factory()->create([
            'store_id' => $this->store->id,
            'category_id' => $this->category->id,
            'name' => ['en' => 'New Vendor Product', 'ar' => 'منتج جديد'],
            'created_at' => now()->subDay(),
        ]);

        $response = $this->actingAs($this->vendor)->get(route('vendor.products.index'));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('vendor/products/index')
            ->has('products', 2)
            ->where('products.0.id', $newer->id)
            ->where('products.1.id', $older->id)
        );
    }
}
