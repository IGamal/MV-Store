<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ReturnItem;
use App\Models\ReturnRequest;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ReturnTest extends TestCase
{
    use RefreshDatabase;

    private User $customer;
    private User $vendor;
    private Store $store;
    private Product $product;
    private Order $deliveredOrder;
    private OrderItem $orderItem;

    protected function setUp(): void
    {
        parent::setUp();

        $this->customer = User::factory()->create([
            'role' => User::ROLE_USER,
            'email_verified_at' => now(),
        ]);

        $this->vendor = User::factory()->create([
            'role' => User::ROLE_VENDOR,
            'email_verified_at' => now(),
        ]);

        $this->store = Store::create([
            'user_id' => $this->vendor->id,
            'name' => ['en' => 'Audio Store', 'ar' => 'متجر أوديو'],
            'slug' => 'audio-store',
            'status' => 'approved',
        ]);

        $category = Category::create([
            'name' => ['en' => 'Headphones', 'ar' => 'سماعات'],
            'slug' => 'headphones',
            'is_active' => true,
        ]);

        $brand = Brand::create([
            'name' => ['en' => 'SoundPro', 'ar' => 'ساوند برو'],
            'slug' => 'soundpro',
            'is_active' => true,
        ]);

        $this->product = Product::create([
            'store_id' => $this->store->id,
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'name' => ['en' => 'Wireless ANC Earbuds', 'ar' => 'سماعات أذن لاسلكية'],
            'slug' => 'wireless-anc-earbuds',
            'description' => ['en' => 'Earbuds description', 'ar' => 'وصف'],
            'sku' => 'EAR-ANC-01',
            'price' => 100.00,
            'stock_quantity' => 20,
            'status' => 'published',
        ]);

        // Create an order delivered 5 days ago (eligible for return within 30 days)
        $this->deliveredOrder = Order::create([
            'user_id' => $this->customer->id,
            'order_number' => 'ORD-DELIV-1001',
            'status' => 'delivered',
            'delivered_at' => now()->subDays(5),
            'currency' => 'USD',
            'subtotal' => 200.00,
            'tax' => 30.00,
            'shipping_fee' => 15.00,
            'discount' => 0.00,
            'total' => 245.00,
            'payment_method' => 'credit_card',
            'payment_status' => 'paid',
            'shipping_address' => [
                'full_name' => 'John Customer',
                'street' => '123 Market St',
                'city' => 'Riyadh',
                'country' => 'Saudi Arabia',
            ],
        ]);

        $this->orderItem = OrderItem::create([
            'order_id' => $this->deliveredOrder->id,
            'store_id' => $this->store->id,
            'product_id' => $this->product->id,
            'product_name' => ['en' => 'Wireless ANC Earbuds', 'ar' => 'سماعات أذن لاسلكية'],
            'price' => 100.00,
            'quantity' => 2,
            'vendor_commission_rate' => 10.00,
            'vendor_earning' => 180.00,
            'fulfillment_status' => 'delivered',
        ]);
    }

    public function test_customer_can_view_returns_index_page(): void
    {
        ReturnRequest::factory()->create([
            'user_id' => $this->customer->id,
            'order_id' => $this->deliveredOrder->id,
            'store_id' => $this->store->id,
            'status' => ReturnRequest::STATUS_PENDING,
            'refund_amount' => 100.00,
        ]);

        $response = $this->actingAs($this->customer)->get('/returns');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('customer/returns/index')
            ->has('returns.data', 1)
            ->where('stats.pending', 1)
            ->has('eligibleOrders', 1)
        );
    }

    public function test_delivered_order_within_30_days_is_eligible_for_return(): void
    {
        $this->assertTrue($this->deliveredOrder->isDelivered());
        $this->assertTrue($this->deliveredOrder->isEligibleForReturn());
        $this->assertEquals(25, $this->deliveredOrder->returnDaysRemaining());

        $response = $this->actingAs($this->customer)->get("/orders/{$this->deliveredOrder->order_number}/return");
        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('customer/returns/create')
            ->where('order.order_number', 'ORD-DELIV-1001')
            ->has('order.items', 1)
        );
    }

    public function test_order_older_than_30_days_is_not_eligible_for_return(): void
    {
        $expiredOrder = Order::create([
            'user_id' => $this->customer->id,
            'order_number' => 'ORD-EXP-2002',
            'status' => 'delivered',
            'delivered_at' => now()->subDays(35),
            'currency' => 'USD',
            'subtotal' => 100.00,
            'total' => 100.00,
            'payment_status' => 'paid',
            'shipping_address' => [],
        ]);

        $this->assertFalse($expiredOrder->isEligibleForReturn());
        $this->assertEquals(0, $expiredOrder->returnDaysRemaining());

        $response = $this->actingAs($this->customer)->get("/orders/{$expiredOrder->order_number}/return");
        $response->assertRedirect("/orders/{$expiredOrder->order_number}");
        $response->assertSessionHas('error');
    }

    public function test_non_delivered_order_cannot_be_returned(): void
    {
        $shippedOrder = Order::create([
            'user_id' => $this->customer->id,
            'order_number' => 'ORD-SHIP-3003',
            'status' => 'shipped',
            'currency' => 'USD',
            'subtotal' => 100.00,
            'total' => 100.00,
            'payment_status' => 'paid',
            'shipping_address' => [],
        ]);

        $this->assertFalse($shippedOrder->isEligibleForReturn());

        $response = $this->actingAs($this->customer)->get("/orders/{$shippedOrder->order_number}/return");
        $response->assertRedirect("/orders/{$shippedOrder->order_number}");
        $response->assertSessionHas('error');
    }

    public function test_customer_can_submit_return_request(): void
    {
        $response = $this->actingAs($this->customer)->post("/orders/{$this->deliveredOrder->order_number}/return", [
            'items' => [
                [
                    'order_item_id' => $this->orderItem->id,
                    'quantity' => 1,
                    'condition' => 'opened_like_new',
                    'reason_details' => 'Sound quality does not fit my needs.',
                ],
            ],
            'reason' => 'not_as_described',
            'preferred_resolution' => 'refund',
            'customer_notes' => 'Please refund to my card.',
        ]);

        $response->assertRedirect();

        $this->assertDatabaseHas('return_requests', [
            'user_id' => $this->customer->id,
            'order_id' => $this->deliveredOrder->id,
            'store_id' => $this->store->id,
            'status' => ReturnRequest::STATUS_PENDING,
            'reason' => 'not_as_described',
            'refund_amount' => 100.00,
        ]);

        $this->assertDatabaseHas('return_items', [
            'order_item_id' => $this->orderItem->id,
            'quantity' => 1,
            'price' => 100.00,
            'condition' => 'opened_like_new',
        ]);
    }

    public function test_customer_can_view_return_request_details(): void
    {
        $returnRequest = ReturnRequest::create([
            'return_number' => 'RET-20261107-TEST01',
            'user_id' => $this->customer->id,
            'order_id' => $this->deliveredOrder->id,
            'store_id' => $this->store->id,
            'status' => ReturnRequest::STATUS_APPROVED,
            'reason' => 'wrong_item',
            'preferred_resolution' => 'refund',
            'refund_amount' => 100.00,
            'requested_at' => now(),
        ]);

        ReturnItem::create([
            'return_request_id' => $returnRequest->id,
            'order_item_id' => $this->orderItem->id,
            'quantity' => 1,
            'price' => 100.00,
            'subtotal' => 100.00,
            'condition' => 'unopened',
        ]);

        $response = $this->actingAs($this->customer)->get("/returns/{$returnRequest->return_number}");

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('customer/returns/show')
            ->where('returnRequest.return_number', 'RET-20261107-TEST01')
            ->where('returnRequest.status', 'approved')
            ->has('returnRequest.items', 1)
        );
    }

    public function test_customer_can_update_return_tracking_when_approved(): void
    {
        $returnRequest = ReturnRequest::create([
            'return_number' => 'RET-20261107-TRK001',
            'user_id' => $this->customer->id,
            'order_id' => $this->deliveredOrder->id,
            'store_id' => $this->store->id,
            'status' => ReturnRequest::STATUS_APPROVED,
            'reason' => 'damaged_or_defective',
            'preferred_resolution' => 'refund',
            'refund_amount' => 100.00,
            'requested_at' => now(),
        ]);

        $response = $this->actingAs($this->customer)->post("/returns/{$returnRequest->return_number}/track", [
            'shipping_carrier' => 'DHL Express',
            'tracking_number' => 'DHL-987654321',
        ]);

        $response->assertRedirect();
        $returnRequest->refresh();

        $this->assertEquals(ReturnRequest::STATUS_IN_TRANSIT, $returnRequest->status);
        $this->assertEquals('DHL Express', $returnRequest->shipping_carrier);
        $this->assertEquals('DHL-987654321', $returnRequest->tracking_number);
        $this->assertNotNull($returnRequest->shipped_at);
    }

    public function test_customer_can_cancel_pending_return_request(): void
    {
        $returnRequest = ReturnRequest::create([
            'return_number' => 'RET-20261107-CAN001',
            'user_id' => $this->customer->id,
            'order_id' => $this->deliveredOrder->id,
            'store_id' => $this->store->id,
            'status' => ReturnRequest::STATUS_PENDING,
            'reason' => 'changed_mind',
            'preferred_resolution' => 'refund',
            'refund_amount' => 100.00,
            'requested_at' => now(),
        ]);

        $response = $this->actingAs($this->customer)->post("/returns/{$returnRequest->return_number}/cancel");

        $response->assertRedirect();
        $returnRequest->refresh();

        $this->assertEquals(ReturnRequest::STATUS_CANCELLED, $returnRequest->status);
    }

    public function test_vendor_can_view_and_process_returns_workflow(): void
    {
        $returnRequest = ReturnRequest::create([
            'return_number' => 'RET-20261107-VEND01',
            'user_id' => $this->customer->id,
            'order_id' => $this->deliveredOrder->id,
            'store_id' => $this->store->id,
            'status' => ReturnRequest::STATUS_PENDING,
            'reason' => 'damaged_or_defective',
            'preferred_resolution' => 'refund',
            'refund_amount' => 100.00,
            'requested_at' => now(),
        ]);

        ReturnItem::create([
            'return_request_id' => $returnRequest->id,
            'order_item_id' => $this->orderItem->id,
            'quantity' => 1,
            'price' => 100.00,
            'subtotal' => 100.00,
            'condition' => 'damaged',
        ]);

        // 1. Vendor views /vendor/returns
        $response = $this->actingAs($this->vendor)->get('/vendor/returns');
        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('vendor/returns/index')
            ->has('returns', 1)
        );

        // 2. Vendor approves return
        $approveResponse = $this->actingAs($this->vendor)->patch("/vendor/returns/{$returnRequest->id}/approve", [
            'vendor_notes' => 'Approved. Ship to warehouse.',
        ]);
        $approveResponse->assertRedirect();
        $returnRequest->refresh();
        $this->assertEquals(ReturnRequest::STATUS_APPROVED, $returnRequest->status);

        // 3. Vendor marks return received
        $receiveResponse = $this->actingAs($this->vendor)->patch("/vendor/returns/{$returnRequest->id}/receive");
        $receiveResponse->assertRedirect();
        $returnRequest->refresh();
        $this->assertEquals(ReturnRequest::STATUS_RECEIVED, $returnRequest->status);

        // 4. Vendor completes return & issues refund
        $completeResponse = $this->actingAs($this->vendor)->patch("/vendor/returns/{$returnRequest->id}/complete", [
            'vendor_notes' => 'Inspected. Refund confirmed.',
        ]);
        $completeResponse->assertRedirect();
        $returnRequest->refresh();
        $this->assertEquals(ReturnRequest::STATUS_COMPLETED, $returnRequest->status);
        $this->orderItem->refresh();
        $this->assertEquals('refunded', $this->orderItem->fulfillment_status);
    }

    public function test_admin_and_vendor_can_view_return_details_page(): void
    {
        $returnRequest = ReturnRequest::create([
            'return_number' => 'RET-SHOW-TEST',
            'user_id' => $this->customer->id,
            'order_id' => $this->deliveredOrder->id,
            'store_id' => $this->store->id,
            'status' => ReturnRequest::STATUS_PENDING,
            'reason' => 'damaged_or_defective',
            'preferred_resolution' => 'refund',
            'refund_amount' => 120.00,
            'requested_at' => now(),
        ]);

        ReturnItem::create([
            'return_request_id' => $returnRequest->id,
            'order_item_id' => $this->orderItem->id,
            'quantity' => 1,
            'price' => 120.00,
            'subtotal' => 120.00,
            'condition' => 'opened_like_new',
        ]);

        // Admin view
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $adminRes = $this->actingAs($admin)->get("/admin/returns/{$returnRequest->return_number}");
        $adminRes->assertOk();
        $adminRes->assertInertia(fn (Assert $page) => $page
            ->component('admin/returns/show')
            ->where('returnRequest.return_number', 'RET-SHOW-TEST')
        );

        // Vendor view
        $vendorRes = $this->actingAs($this->vendor)->get("/vendor/returns/{$returnRequest->return_number}");
        $vendorRes->assertOk();
        $vendorRes->assertInertia(fn (Assert $page) => $page
            ->component('vendor/returns/show')
            ->where('returnRequest.return_number', 'RET-SHOW-TEST')
        );
    }
}
