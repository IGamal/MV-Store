<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Coupon;
use App\Models\CouponUsage;
use App\Models\Order;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use App\Models\UserAddress;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CheckoutTest extends TestCase
{
    use RefreshDatabase;

    private User $customer;
    private User $vendor;
    private Store $store;
    private Product $product;

    protected function setUp(): void
    {
        parent::setUp();

        $this->customer = User::factory()->create([
            'role' => User::ROLE_USER,
            'name' => 'Alice Customer',
            'email' => 'alice@example.com',
        ]);

        $this->vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $this->store = Store::create([
            'user_id' => $this->vendor->id,
            'name' => ['en' => 'Gadget Hub', 'ar' => 'مركز الأجهزة'],
            'slug' => 'gadget-hub',
            'status' => 'approved',
            'commission_rate' => 10.00,
        ]);

        $category = Category::create([
            'name' => ['en' => 'Gadgets', 'ar' => 'أجهزة'],
            'slug' => 'gadgets',
            'is_active' => true,
        ]);

        $this->product = Product::create([
            'store_id' => $this->store->id,
            'category_id' => $category->id,
            'name' => ['en' => 'Wireless Keyboard', 'ar' => 'لوحة مفاتيح لاسلكية'],
            'slug' => 'wireless-keyboard',
            'description' => ['en' => 'Ergonomic keyboard.', 'ar' => 'لوحة مفاتيح مريحة.'],
            'sku' => 'KEY-WIRELESS-01',
            'price' => 50.00,
            'stock_quantity' => 20,
            'status' => 'published',
        ]);
    }

    public function test_checkout_page_renders_for_guest(): void
    {
        $response = $this->get('/checkout');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('checkout')
            ->has('shippingOptions', 3)
            ->where('addresses', [])
        );
    }

    public function test_checkout_page_loads_saved_addresses_for_authenticated_customer(): void
    {
        $address = UserAddress::create([
            'user_id' => $this->customer->id,
            'type' => 'shipping',
            'full_name' => 'Alice Customer',
            'phone' => '+1 555-0100',
            'country' => 'United States',
            'city' => 'Chicago',
            'street_address' => '123 Michigan Ave',
            'is_default' => true,
        ]);

        $response = $this->actingAs($this->customer)->get('/checkout');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('checkout')
            ->has('addresses', 1)
            ->where('addresses.0.city', 'Chicago')
        );
    }

    public function test_validate_coupon_endpoint_returns_discount_for_valid_coupon(): void
    {
        Coupon::create([
            'code' => 'SAVE20',
            'name' => ['en' => '20% Off Promotion', 'ar' => 'خصم 20%'],
            'discount_type' => 'percentage',
            'discount_value' => 20.00,
            'min_order_amount' => 50.00,
            'is_active' => true,
        ]);

        $response = $this->postJson('/checkout/validate-coupon', [
            'code' => 'save20',
            'subtotal' => 100.00,
        ]);

        $response->assertStatus(200);
        $response->assertJson([
            'valid' => true,
            'code' => 'SAVE20',
            'discount_type' => 'percentage',
            'discount_amount' => 20.00,
        ]);
    }

    public function test_validate_coupon_fails_when_below_min_order_amount(): void
    {
        Coupon::create([
            'code' => 'BIG100',
            'name' => ['en' => 'Big Order Discount', 'ar' => 'خصم الطلبات الكبيرة'],
            'discount_type' => 'fixed_amount',
            'discount_value' => 30.00,
            'min_order_amount' => 150.00,
            'is_active' => true,
        ]);

        $response = $this->postJson('/checkout/validate-coupon', [
            'code' => 'BIG100',
            'subtotal' => 80.00,
        ]);

        $response->assertStatus(422);
        $response->assertJson([
            'valid' => false,
        ]);
    }

    public function test_customer_can_place_order_and_creates_records_with_realtime_shipping_and_coupon(): void
    {
        $coupon = Coupon::create([
            'code' => 'FLAT15',
            'name' => ['en' => 'Flat $15 Off', 'ar' => 'خصم 15 دولار'],
            'discount_type' => 'fixed_amount',
            'discount_value' => 15.00,
            'min_order_amount' => 50.00,
            'is_active' => true,
        ]);

        $payload = [
            'items' => [
                [
                    'id' => $this->product->id,
                    'quantity' => 2, // 2 * $50 = $100.00
                ],
            ],
            'shipping_type' => 'fast', // base $10 + $15 = $25.00
            'shipping_address' => [
                'full_name' => 'Alice Customer',
                'phone' => '+1 555-0100',
                'country' => 'United States',
                'city' => 'New York',
                'street_address' => '500 5th Avenue',
                'postal_code' => '10110',
            ],
            'coupon_code' => 'FLAT15',
            'payment_method' => 'cash_on_delivery',
            'notes' => 'Ring doorbell upon delivery.',
        ];

        $response = $this->actingAs($this->customer)->post('/checkout', $payload);

        $response->assertRedirect();

        // 1. Verify Order in database
        $order = Order::where('user_id', $this->customer->id)->first();
        $this->assertNotNull($order);
        $this->assertEquals(100.00, (float) $order->subtotal);
        $this->assertEquals(15.00, (float) $order->discount);
        $this->assertEquals(25.00, (float) $order->shipping_fee);
        // Tax 5% on ($100 - $15 = $85) => $4.25
        $this->assertEquals(4.25, (float) $order->tax);
        // Total = $85 + $25 + $4.25 = $114.25
        $this->assertEquals(114.25, (float) $order->total);
        $this->assertEquals('cash_on_delivery', $order->payment_method);
        $this->assertEquals('pending', $order->status);

        // 2. Verify OrderItems
        $this->assertCount(1, $order->items);
        $item = $order->items->first();
        $this->assertEquals($this->product->id, $item->product_id);
        $this->assertEquals(2, $item->quantity);
        $this->assertEquals(50.00, (float) $item->price);
        $this->assertEquals(10.00, (float) $item->vendor_commission_rate);
        // Vendor earning: $100 * (1 - 0.10) = $90.00
        $this->assertEquals(90.00, (float) $item->vendor_earning);

        // 3. Verify Product stock decremented
        $this->product->refresh();
        $this->assertEquals(18, $this->product->stock_quantity);

        // 4. Verify Coupon usage recorded
        $coupon->refresh();
        $this->assertEquals(1, $coupon->times_used);
        $this->assertDatabaseHas('coupon_usages', [
            'coupon_id' => $coupon->id,
            'user_id' => $this->customer->id,
            'order_id' => $order->id,
            'discount_amount' => 15.00,
        ]);
    }

    public function test_multi_vendor_checkout_splits_into_separate_orders_with_independent_shipping(): void
    {
        // 1. Create a second vendor and store
        $vendor2 = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $store2 = Store::create([
            'user_id' => $vendor2->id,
            'name' => ['en' => 'Apex Apparel', 'ar' => 'أبيكس للملابس'],
            'slug' => 'apex-apparel',
            'status' => 'approved',
            'commission_rate' => 15.00,
        ]);

        $product2 = Product::create([
            'store_id' => $store2->id,
            'category_id' => $this->product->category_id,
            'name' => ['en' => 'Leather Jacket', 'ar' => 'سترة جلدية'],
            'description' => ['en' => 'Quality leather jacket', 'ar' => 'سترة جلدية ممتازة'],
            'slug' => 'leather-jacket',
            'sku' => 'JKT-01',
            'price' => 200.00,
            'stock_quantity' => 10,
            'status' => 'published',
        ]);

        // 2. Customer checks out with items from Store 1 and Store 2
        // Store 1: Product 1 ($50 * 2 = $100.00) with 'regular' shipping ($10.00)
        // Store 2: Product 2 ($200 * 1 = $200.00) with 'fast' shipping ($25.00)
        $payload = [
            'items' => [
                ['id' => $this->product->id, 'quantity' => 2],
                ['id' => $product2->id, 'quantity' => 1],
            ],
            'shipping_type' => 'regular',
            'store_shipping' => [
                $this->store->id => 'regular',
                $store2->id => 'fast',
            ],
            'shipping_address' => [
                'full_name' => 'Alice Customer',
                'phone' => '+1 555-0100',
                'country' => 'United States',
                'city' => 'Chicago',
                'street_address' => '123 Michigan Ave',
                'postal_code' => '60601',
            ],
            'payment_method' => 'cash_on_delivery',
        ];

        $response = $this->actingAs($this->customer)->post('/checkout', $payload);

        // Should redirect to orders index because multiple orders were created
        $response->assertRedirect(route('orders.index'));
        $response->assertSessionHas('success');

        // 3. Verify exactly 2 separate Order records created in the database
        $orders = Order::where('user_id', $this->customer->id)->with('items')->get();
        $this->assertCount(2, $orders);

        $order1 = $orders->first(fn ($o) => $o->items->pluck('store_id')->contains($this->store->id));
        $order2 = $orders->first(fn ($o) => $o->items->pluck('store_id')->contains($store2->id));

        $this->assertNotNull($order1);
        $this->assertNotNull($order2);

        // Different order numbers
        $this->assertNotEquals($order1->order_number, $order2->order_number);

        // Verify Order 1 (Store 1: Gadget Hub)
        $this->assertEquals(100.00, (float) $order1->subtotal);
        $this->assertEquals(10.00, (float) $order1->shipping_fee); // regular base rate
        $this->assertEquals(5.00, (float) $order1->tax); // 5% of $100
        $this->assertEquals(115.00, (float) $order1->total);
        $this->assertCount(1, $order1->items);
        $this->assertEquals($this->product->id, $order1->items[0]->product_id);

        // Verify Order 2 (Store 2: Apex Apparel)
        $this->assertEquals(200.00, (float) $order2->subtotal);
        $this->assertEquals(25.00, (float) $order2->shipping_fee); // fast shipping = $10 + $15 = $25
        $this->assertEquals(10.00, (float) $order2->tax); // 5% of $200
        $this->assertEquals(235.00, (float) $order2->total);
        $this->assertCount(1, $order2->items);
        $this->assertEquals($product2->id, $order2->items[0]->product_id);

        // 4. Verify Vendor 1 can accept Order 1 and generate courier waybill without interfering with Order 2
        $this->actingAs($this->vendor)->patch(route('vendor.orders.accept-all', $order1->id));
        $order1->refresh();
        $this->assertEquals('processing', $order1->status);

        $awbResponse = $this->actingAs($this->vendor)->post(route('vendor.orders.shipment.generate', $order1->order_number), [
            'carrier' => 'aramex',
            'weight_kg' => 1.5,
        ]);
        $awbResponse->assertRedirect();

        $order1->refresh();
        $order2->refresh();

        $this->assertNotNull($order1->tracking_number);
        $this->assertStringContainsStringIgnoringCase('aramex', $order1->shipping_carrier);

        // Order 2 tracking number remains completely untouched and null
        $this->assertNull($order2->tracking_number);
        $this->assertNull($order2->shipping_carrier);
    }
}
