<?php

namespace Tests\Feature;

use App\Mail\CustomerReviewStatusMail;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ReturnItem;
use App\Models\ReturnRequest;
use App\Models\Review;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class WalletAndAdminCatalogDetailsTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private User $vendorUser;
    private Store $vendorStore;
    private User $customer;
    private Product $sampleProduct;
    private Category $sampleCategory;
    private Brand $sampleBrand;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create([
            'role' => User::ROLE_ADMIN,
            'is_active' => true,
        ]);

        $this->vendorUser = User::factory()->create([
            'role' => User::ROLE_VENDOR,
            'is_active' => true,
        ]);

        $this->vendorStore = Store::factory()->create([
            'user_id' => $this->vendorUser->id,
            'status' => 'approved',
        ]);

        $this->customer = User::factory()->create([
            'role' => User::ROLE_USER,
            'is_active' => true,
            'wallet_balance' => 0.00,
        ]);

        $this->sampleCategory = Category::factory()->create([
            'name' => ['en' => 'Audio & Sound', 'ar' => 'صوتيات'],
            'is_active' => true,
        ]);

        $this->sampleBrand = Brand::factory()->create([
            'name' => ['en' => 'Sony Pro', 'ar' => 'سوني برو'],
            'is_active' => true,
        ]);

        $this->sampleProduct = Product::factory()->create([
            'store_id' => $this->vendorStore->id,
            'category_id' => $this->sampleCategory->id,
            'brand_id' => $this->sampleBrand->id,
            'name' => ['en' => 'Wireless Headphones', 'ar' => 'سماعات لاسلكية'],
            'price' => 100.00,
            'stock_quantity' => 10,
            'status' => 'published',
            'sku' => 'WH-1000XM',
            'description' => ['en' => 'Great sound', 'ar' => 'صوت ممتاز'],
            'is_featured' => false,
        ]);
    }

    public function test_customer_can_see_wallet_balance_on_payment_methods_page(): void
    {
        $this->customer->update(['wallet_balance' => 75.50]);

        $response = $this->actingAs($this->customer)->get('/payment-methods');

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('customer/payment-methods/index')
            ->where('walletBalance', 75.5)
        );
    }

    public function test_vendor_completing_return_credits_customer_wallet_balance(): void
    {
        Mail::fake();

        $order = Order::factory()->create([
            'user_id' => $this->customer->id,
            'status' => 'delivered',
            'subtotal' => 100.00,
            'total' => 115.00,
        ]);

        $orderItem = OrderItem::factory()->create([
            'order_id' => $order->id,
            'product_id' => $this->sampleProduct->id,
            'store_id' => $this->vendorStore->id,
            'price' => 100.00,
            'quantity' => 1,
        ]);

        $returnRequest = ReturnRequest::factory()->create([
            'order_id' => $order->id,
            'user_id' => $this->customer->id,
            'store_id' => $this->vendorStore->id,
            'status' => ReturnRequest::STATUS_RECEIVED,
            'refund_amount' => 100.00,
        ]);

        ReturnItem::create([
            'return_request_id' => $returnRequest->id,
            'order_item_id' => $orderItem->id,
            'quantity' => 1,
            'price' => 100.00,
            'subtotal' => 100.00,
            'condition' => 'opened',
        ]);

        $this->assertEquals(0.00, (float) $this->customer->fresh()->wallet_balance);

        $response = $this->actingAs($this->vendorUser)->patch("/vendor/returns/{$returnRequest->id}/complete", [
            'refund_amount' => 100.00,
        ]);

        $response->assertRedirect();
        $this->assertEquals(100.00, (float) $this->customer->fresh()->wallet_balance);
        $this->assertEquals(ReturnRequest::STATUS_COMPLETED, $returnRequest->fresh()->status);
    }

    public function test_customer_can_pay_using_wallet_balance_at_checkout(): void
    {
        $this->customer->update(['wallet_balance' => 50.00]);

        $response = $this->actingAs($this->customer)->post('/checkout', [
            'items' => [
                [
                    'id' => $this->sampleProduct->id,
                    'quantity' => 1,
                ],
            ],
            'shipping_type' => 'regular',
            'shipping_address' => [
                'full_name' => 'John Doe',
                'phone' => '+1234567890',
                'country' => 'United States',
                'city' => 'New York',
                'street_address' => '123 Main St',
            ],
            'use_wallet_balance' => true,
            'payment_method' => 'cash_on_delivery',
        ]);

        $response->assertRedirect();

        $order = Order::latest()->first();
        $this->assertNotNull($order);
        $this->assertEquals(50.00, (float) $order->wallet_balance_applied);
        // $100 subtotal + $10 shipping + $5 tax = $115 total before wallet; after $50 wallet -> $65
        $this->assertEquals(65.00, (float) $order->total);
        $this->assertEquals(0.00, (float) $this->customer->fresh()->wallet_balance);
    }

    public function test_order_return_eligibility_is_disabled_once_return_is_submitted(): void
    {
        $order = Order::factory()->create([
            'user_id' => $this->customer->id,
            'status' => 'delivered',
            'delivered_at' => now()->subDays(2),
        ]);

        $this->assertTrue($order->isEligibleForReturn());
        $this->assertFalse($order->hasReturnRequest());

        // Create return request
        ReturnRequest::factory()->create([
            'order_id' => $order->id,
            'user_id' => $this->customer->id,
            'store_id' => $this->vendorStore->id,
            'status' => ReturnRequest::STATUS_PENDING,
        ]);

        $order->refresh();
        $this->assertTrue($order->hasReturnRequest());

        $response = $this->actingAs($this->customer)->get("/orders/{$order->order_number}");
        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('customer/orders/show')
            ->where('order.has_return_request', true)
            ->has('order.return_requests', 1)
        );
    }

    public function test_admin_category_show_page_renders_with_assigned_products(): void
    {
        $response = $this->actingAs($this->admin)->get("/admin/categories/{$this->sampleCategory->id}");

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('admin/categories/show')
            ->has('category')
            ->has('products.data', 1)
        );
    }

    public function test_admin_brand_show_page_renders_with_assigned_products(): void
    {
        $response = $this->actingAs($this->admin)->get("/admin/brands/{$this->sampleBrand->id}");

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('admin/brands/show')
            ->has('brand')
            ->has('products.data', 1)
        );
    }

    public function test_admin_product_show_page_renders_full_details_and_actions(): void
    {
        $this->sampleProduct->update([
            'variants' => [
                'colors' => [
                    [
                        'name_en' => 'Midnight Black',
                        'name_ar' => 'أسود ليلي',
                        'value' => 'midnight-black',
                        'hex' => '#111827',
                        'image' => '/storage/uploads/products/black.jpg',
                    ],
                ],
                'configurations' => [
                    [
                        'name_en' => '256 GB',
                        'name_ar' => '256 جيجابايت',
                        'value' => '256gb',
                        'price_diff' => 100,
                    ],
                ],
                'sizes' => [
                    [
                        'name_en' => 'Medium',
                        'name_ar' => 'وسط',
                        'value' => 'm',
                        'price_diff' => 15,
                    ],
                ],
            ],
        ]);

        ProductImage::create([
            'product_id' => $this->sampleProduct->id,
            'image_path' => '/storage/uploads/products/gallery1.jpg',
            'variant_color' => 'midnight-black',
            'order' => 0,
            'is_primary' => true,
        ]);

        $response = $this->actingAs($this->admin)->get("/admin/products/{$this->sampleProduct->id}");

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('admin/products/show')
            ->where('product.id', $this->sampleProduct->id)
            ->has('product.images', 1)
            ->has('product.variants.colors', 1)
            ->has('product.variants.configurations', 1)
            ->has('product.variants.sizes', 1)
            ->has('product.store.user')
            ->has('product.category')
            ->has('product.brand')
            ->has('stats')
        );
    }

    public function test_admin_can_toggle_featured_status(): void
    {
        $this->assertFalse((bool) $this->sampleProduct->is_featured);

        $response = $this->actingAs($this->admin)->patch("/admin/products/{$this->sampleProduct->id}/toggle-featured");
        $response->assertRedirect();

        $this->assertTrue((bool) $this->sampleProduct->fresh()->is_featured);
    }

    public function test_admin_approving_review_sends_email_to_customer(): void
    {
        Mail::fake();

        $review = Review::factory()->create([
            'product_id' => $this->sampleProduct->id,
            'user_id' => $this->customer->id,
            'rating' => 5,
            'comment' => 'This is an outstanding product with crystal-clear audio!',
            'is_approved' => false,
        ]);

        $response = $this->actingAs($this->admin)->patch("/admin/reviews/{$review->id}/toggle-approval");

        $response->assertRedirect();
        $this->assertTrue($review->fresh()->is_approved);

        Mail::assertQueued(CustomerReviewStatusMail::class, function ($mail) {
            return $mail->status === 'approved' && $mail->hasTo($this->customer->email);
        });
    }

    public function test_admin_deleting_review_sends_email_to_customer(): void
    {
        Mail::fake();

        $review = Review::factory()->create([
            'product_id' => $this->sampleProduct->id,
            'user_id' => $this->customer->id,
            'rating' => 1,
            'comment' => 'Inappropriate comment that violates guidelines.',
            'is_approved' => false,
        ]);

        $response = $this->actingAs($this->admin)->delete("/admin/reviews/{$review->id}");

        $response->assertRedirect();
        $this->assertDatabaseMissing('reviews', ['id' => $review->id]);

        Mail::assertQueued(CustomerReviewStatusMail::class, function ($mail) {
            return $mail->status === 'deleted' && $mail->hasTo($this->customer->email);
        });
    }

    public function test_customer_can_access_wallet_dashboard(): void
    {
        $this->customer->update(['wallet_balance' => 45.00]);

        $response = $this->actingAs($this->customer)->get('/wallet');

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('customer/wallet/index')
            ->where('wallet_balance', 45)
        );
    }

    public function test_customer_wallet_url_redirects_to_wallet(): void
    {
        $response = $this->get('/customer/wallet');

        $response->assertRedirect('/wallet');
    }
}
