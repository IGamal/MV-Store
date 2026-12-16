<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AuditFixesRegressionTest extends TestCase
{
    use RefreshDatabase;

    private User $customer;
    private User $otherCustomer;
    private User $csUser;
    private User $vendor;
    private User $otherVendor;
    private Store $store;
    private Product $product;

    protected function setUp(): void
    {
        parent::setUp();

        $this->customer = User::factory()->create(['role' => User::ROLE_USER]);
        $this->otherCustomer = User::factory()->create(['role' => User::ROLE_USER]);
        $this->csUser = User::factory()->create(['role' => User::ROLE_CUSTOMER_SERVICE]);
        $this->vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $this->otherVendor = User::factory()->create(['role' => User::ROLE_VENDOR]);

        $this->store = Store::create([
            'user_id' => $this->vendor->id,
            'name' => ['en' => 'Variant Tech', 'ar' => 'تقنية الخيارات'],
            'slug' => 'variant-tech',
            'status' => 'approved',
            'commission_rate' => 10.00,
        ]);

        $category = Category::create([
            'name' => ['en' => 'Phones', 'ar' => 'هواتف'],
            'slug' => 'phones',
            'is_active' => true,
        ]);

        $this->product = Product::create([
            'store_id' => $this->store->id,
            'category_id' => $category->id,
            'name' => ['en' => 'Pro Phone', 'ar' => 'هاتف برو'],
            'slug' => 'pro-phone',
            'description' => ['en' => 'Flagship phone', 'ar' => 'هاتف رائد'],
            'sku' => 'PHN-PRO-01',
            'price' => 100.00,
            'compare_at_price' => 140.00,
            'stock_quantity' => 10,
            'status' => 'published',
            'variants' => [
                'sizes' => [
                    [
                        'name' => ['en' => '512 GB', 'ar' => '512 جيجابايت'],
                        'value' => '512gb',
                        'price_diff' => 35.00,
                    ],
                ],
                'configurations' => [
                    [
                        'name' => ['en' => 'Pro Care+', 'ar' => 'حماية برو'],
                        'value' => 'pro-care',
                        'price_diff' => 15.00,
                    ],
                ],
            ],
        ]);
    }

    public function test_checkout_applies_server_side_variant_price_diff(): void
    {
        $response = $this->actingAs($this->customer)->post(route('checkout.store'), [
            'items' => [
                [
                    'id' => $this->product->id,
                    'quantity' => 2,
                    'selected_options' => [
                        'Size' => '512 GB',
                        'Configuration' => 'Pro Care+',
                    ],
                ],
            ],
            'shipping_type' => 'regular',
            'payment_method' => 'cash_on_delivery',
            'shipping_address' => [
                'full_name' => 'Test Buyer',
                'phone' => '+966500000001',
                'country' => 'Saudi Arabia',
                'city' => 'Riyadh',
                'street_address' => 'King Fahd Rd 10',
            ],
        ]);

        $response->assertRedirect();

        $order = Order::with('items')->where('user_id', $this->customer->id)->firstOrFail();
        // Base 100 + Size (+35) + Configuration (+15) = 150.00 * 2 = 300.00 subtotal
        $this->assertEquals(150.00, (float) $order->items->first()->price);
        $this->assertEquals(300.00, (float) $order->subtotal);
    }

    public function test_flash_deals_page_returns_discounted_fallback_products_when_no_active_deals(): void
    {
        $response = $this->get(route('flash-deals.index'));

        $response->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('storefront/flash-deals/index')
            ->has('fallbackProducts', 1)
            ->where('fallbackProducts.0.slug', 'pro-phone')
        );
    }

    public function test_invoice_and_packing_slip_authorization_boundaries(): void
    {
        $order = Order::create([
            'order_number' => 'ORD-INV-TEST01',
            'user_id' => $this->customer->id,
            'status' => 'processing',
            'currency' => 'USD',
            'subtotal' => 100.00,
            'shipping_fee' => 10.00,
            'tax' => 0.00,
            'discount' => 0.00,
            'total' => 110.00,
            'payment_method' => 'cash_on_delivery',
            'payment_status' => 'unpaid',
            'shipping_address' => [
                'full_name' => 'Buyer',
                'phone' => '+966500000001',
                'country' => 'Saudi Arabia',
                'city' => 'Riyadh',
                'street_address' => 'Street 1',
            ],
        ]);

        OrderItem::create([
            'order_id' => $order->id,
            'store_id' => $this->store->id,
            'product_id' => $this->product->id,
            'product_name' => ['en' => 'Pro Phone', 'ar' => 'هاتف برو'],
            'price' => 100.00,
            'quantity' => 1,
            'vendor_commission_rate' => 10.00,
            'vendor_earning' => 90.00,
            'fulfillment_status' => 'processing',
        ]);

        // Unrelated customer cannot view invoice
        $this->actingAs($this->otherCustomer)
            ->get(route('orders.invoice', $order->order_number))
            ->assertNotFound();

        // CS agent CAN view invoice (previously fatal isCS() bug)
        $this->actingAs($this->csUser)
            ->get(route('orders.invoice', $order->order_number))
            ->assertOk();

        // Owner vendor can view packing slip, unrelated vendor gets 404
        $this->actingAs($this->vendor)
            ->get(route('vendor.orders.packing-slip', $order->order_number))
            ->assertOk();

        $this->actingAs($this->otherVendor)
            ->get(route('vendor.orders.packing-slip', $order->order_number))
            ->assertNotFound();
    }
}
