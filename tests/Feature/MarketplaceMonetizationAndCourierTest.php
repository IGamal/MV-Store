<?php

namespace Tests\Feature;

use App\Models\AdCampaign;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderShipment;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use App\Models\VendorTier;
use App\Models\VendorTierSubscription;
use App\Services\Shipping\CourierManager;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MarketplaceMonetizationAndCourierTest extends TestCase
{
    use RefreshDatabase;

    public function test_vendor_can_create_and_toggle_sponsored_ad_campaign(): void
    {
        $vendor = User::factory()->vendor()->create();
        $store = Store::factory()->create(['user_id' => $vendor->id, 'balance' => 100.00]);
        $product = Product::factory()->create(['store_id' => $store->id, 'status' => 'published']);

        // Vendor creates ad campaign
        $response = $this->actingAs($vendor)->post(route('vendor.ads.store'), [
            'store_id' => $store->id,
            'product_id' => $product->id,
            'campaign_name' => 'High Performance Wireless Headphones Promo',
            'placement' => 'all',
            'daily_budget' => 15.00,
            'total_budget' => 60.00,
            'cpc_bid' => 0.60,
        ]);

        $response->assertSessionHasNoErrors();
        $this->assertDatabaseHas('ad_campaigns', [
            'store_id' => $store->id,
            'product_id' => $product->id,
            'campaign_name' => 'High Performance Wireless Headphones Promo',
            'status' => 'active',
        ]);

        $campaign = AdCampaign::first();

        // Vendor toggles status to paused
        $this->actingAs($vendor)->patch(route('vendor.ads.toggle-status', $campaign));
        $this->assertEquals('paused', $campaign->fresh()->status);

        // Vendor toggles status back to active
        $this->actingAs($vendor)->patch(route('vendor.ads.toggle-status', $campaign));
        $this->assertEquals('active', $campaign->fresh()->status);
    }

    public function test_sponsored_ad_click_records_analytics_and_redirects_to_product(): void
    {
        $vendor = User::factory()->vendor()->create();
        $store = Store::factory()->create(['user_id' => $vendor->id, 'balance' => 50.00]);
        $product = Product::factory()->create(['store_id' => $store->id, 'status' => 'published']);

        $campaign = AdCampaign::factory()->create([
            'store_id' => $store->id,
            'product_id' => $product->id,
            'cpc_bid' => 0.50,
            'spent_amount' => 0.00,
            'clicks' => 0,
            'status' => 'active',
        ]);

        $customer = User::factory()->create();

        // Customer clicks the sponsored ad link
        $response = $this->actingAs($customer)->get(route('ads.click', $campaign));

        $response->assertRedirect(route('products.show', $product->slug));

        $campaign->refresh();
        $this->assertEquals(1, $campaign->clicks);
        $this->assertEquals(0.50, (float) $campaign->spent_amount);
        $this->assertEquals(49.50, (float) $store->fresh()->balance);

        $this->assertDatabaseHas('ad_clicks', [
            'ad_campaign_id' => $campaign->id,
            'product_id' => $product->id,
            'user_id' => $customer->id,
            'cpc_cost' => 0.50,
        ]);
    }

    public function test_vendor_can_upgrade_subscription_tier_and_enjoy_reduced_commissions(): void
    {
        $vendor = User::factory()->vendor()->create();
        $store = Store::factory()->create([
            'user_id' => $vendor->id,
            'commission_rate' => 15.00,
            'balance' => 200.00,
        ]);

        $proTier = VendorTier::factory()->pro()->create([
            'price_monthly' => 49.00,
            'commission_rate' => 8.00,
            'has_verified_badge' => true,
        ]);

        // Vendor subscribes to Pro Tier
        $response = $this->actingAs($vendor)->post(route('vendor.subscription.subscribe'), [
            'vendor_tier_id' => $proTier->id,
            'billing_cycle' => 'monthly',
            'payment_method' => 'store_balance',
        ]);

        $response->assertSessionHasNoErrors();

        $store->refresh();
        $this->assertEquals($proTier->id, $store->vendor_tier_id);
        $this->assertTrue((bool) $store->is_verified);
        $this->assertEquals(151.00, (float) $store->balance);
        $this->assertEquals(8.00, $store->effectiveCommissionRate());

        $this->assertDatabaseHas('vendor_tier_subscriptions', [
            'store_id' => $store->id,
            'vendor_tier_id' => $proTier->id,
            'amount_paid' => 49.00,
            'status' => 'active',
        ]);
    }

    public function test_reduced_tier_commission_is_applied_during_checkout(): void
    {
        $vendor = User::factory()->vendor()->create();
        $proTier = VendorTier::factory()->pro()->create([
            'commission_rate' => 8.00,
        ]);

        $store = Store::factory()->create([
            'user_id' => $vendor->id,
            'vendor_tier_id' => $proTier->id,
            'is_verified' => true,
            'commission_rate' => 15.00,
        ]);

        $product = Product::factory()->create([
            'store_id' => $store->id,
            'price' => 100.00,
            'stock_quantity' => 10,
            'status' => 'published',
        ]);

        $customer = User::factory()->create();

        // Customer checks out 1 item
        $response = $this->actingAs($customer)->post(route('checkout.store'), [
            'items' => [
                ['id' => $product->id, 'quantity' => 1],
            ],
            'shipping_type' => 'regular',
            'shipping_address' => [
                'full_name' => 'John Doe',
                'phone' => '+966500000000',
                'street_address' => 'King Fahd Rd',
                'city' => 'Riyadh',
                'country' => 'Saudi Arabia',
            ],
        ]);

        $response->assertSessionHasNoErrors();

        // Verify order item was recorded with 8.00% commission and $92.00 vendor earnings
        $this->assertDatabaseHas('order_items', [
            'product_id' => $product->id,
            'store_id' => $store->id,
            'vendor_commission_rate' => 8.00,
            'vendor_earning' => 92.00,
        ]);
    }

    public function test_vendor_can_generate_courier_shipping_label_and_track_milestones(): void
    {
        $vendor = User::factory()->vendor()->create();
        $store = Store::factory()->create(['user_id' => $vendor->id]);
        $customer = User::factory()->create();

        $order = Order::factory()->create([
            'user_id' => $customer->id,
            'status' => 'processing',
        ]);

        $orderItem = OrderItem::factory()->create([
            'order_id' => $order->id,
            'store_id' => $store->id,
            'fulfillment_status' => 'processing',
        ]);

        // Vendor generates Aramex shipping label
        $response = $this->actingAs($vendor)->post(route('vendor.orders.shipment.generate', $order->order_number), [
            'carrier' => 'aramex',
            'weight_kg' => 2.5,
        ]);

        $response->assertSessionHasNoErrors();

        $this->assertDatabaseHas('order_shipments', [
            'order_id' => $order->id,
            'store_id' => $store->id,
            'carrier' => 'aramex',
            'status' => 'label_created',
        ]);

        $shipment = OrderShipment::where('order_id', $order->id)->first();
        $this->assertNotNull($shipment->tracking_number);
        $this->assertNotNull($shipment->awb_number);

        // Order and item should be updated to shipped
        $this->assertEquals('shipped', $order->fresh()->status);
        $this->assertEquals('shipped', $orderItem->fresh()->fulfillment_status);

        // Vendor can view printable shipping label
        $labelResponse = $this->actingAs($vendor)->get(route('vendor.orders.shipping-label', [
            'orderNumber' => $order->order_number,
            'shipment' => $shipment->id,
        ]));
        $labelResponse->assertOk();
        $labelResponse->assertSee($shipment->tracking_number);
        $labelResponse->assertSee($shipment->awb_number);

        // Customer or courier can view live tracking page
        $trackingResponse = $this->get(route('orders.track', $shipment->tracking_number));
        $trackingResponse->assertOk();

        // Courier webhook delivers package
        $webhookResponse = $this->postJson(route('shipping.webhook', 'aramex'), [
            'tracking_number' => $shipment->tracking_number,
            'status' => 'delivered',
            'description' => 'Package handed over and signed by recipient',
        ]);

        $webhookResponse->assertOk();
        $this->assertEquals('delivered', $shipment->fresh()->status);
        $this->assertEquals('delivered', $order->fresh()->status);
        $this->assertEquals('delivered', $orderItem->fresh()->fulfillment_status);

        // Admin can view shipments table with order details
        $admin = User::factory()->admin()->create();
        $adminResponse = $this->actingAs($admin)->get(route('admin.shipments.index'));
        $adminResponse->assertOk();
        $adminResponse->assertInertia(fn (\Inertia\Testing\AssertableInertia $page) => $page
            ->component('admin/shipments/index')
            ->has('shipments.data', 1)
            ->where('shipments.data.0.order.order_number', $order->order_number)
        );
    }

    public function test_vendor_cannot_generate_shipping_label_before_accepting_order(): void
    {
        $vendor = User::factory()->vendor()->create();
        $store = Store::factory()->create(['user_id' => $vendor->id]);
        $customer = User::factory()->create();

        $order = Order::factory()->create([
            'user_id' => $customer->id,
            'status' => 'pending',
            'total' => 120.00,
        ]);

        $orderItem = OrderItem::factory()->create([
            'order_id' => $order->id,
            'store_id' => $store->id,
            'fulfillment_status' => 'pending',
        ]);

        // Attempt generating shipment while pending
        $blockedResponse = $this->actingAs($vendor)->post(route('vendor.orders.shipment.generate', $order->order_number), [
            'carrier' => 'aramex',
            'weight_kg' => 1.5,
        ]);

        $blockedResponse->assertSessionHasErrors(['carrier']);
        $this->assertEquals(0, OrderShipment::where('order_id', $order->id)->count());

        // Vendor accepts all pending items
        $acceptResponse = $this->actingAs($vendor)->patch(route('vendor.orders.accept-all', $order));
        $acceptResponse->assertSessionHasNoErrors();
        $this->assertEquals('processing', $orderItem->fresh()->fulfillment_status);
        $this->assertEquals('processing', $order->fresh()->status);

        // Now vendor can successfully generate shipment
        $successResponse = $this->actingAs($vendor)->post(route('vendor.orders.shipment.generate', $order->order_number), [
            'carrier' => 'aramex',
            'weight_kg' => 1.5,
        ]);

        $successResponse->assertSessionHasNoErrors();
        $shipment = OrderShipment::where('order_id', $order->id)->firstOrFail();

        // Public tracking page works without total_amount query exception
        $trackResponse = $this->get(route('orders.track', $shipment->tracking_number));
        $trackResponse->assertOk();
        $trackResponse->assertInertia(fn (\Inertia\Testing\AssertableInertia $page) => $page
            ->component('storefront/track')
            ->where('shipment.tracking_number', $shipment->tracking_number)
            ->where('shipment.order.total', '120.00')
        );

        // Vendor cannot generate a duplicate second waybill for the same store
        $duplicateResponse = $this->actingAs($vendor)->post(route('vendor.orders.shipment.generate', $order->order_number), [
            'carrier' => 'dhl',
            'weight_kg' => 2.0,
        ]);
        $duplicateResponse->assertSessionHasErrors(['carrier']);
        $this->assertEquals(1, OrderShipment::where('order_id', $order->id)->count());
    }

    public function test_multi_vendor_order_remains_processing_until_all_vendor_items_are_shipped(): void
    {
        $vendor1 = User::factory()->vendor()->create();
        $store1 = Store::factory()->create(['user_id' => $vendor1->id]);

        $vendor2 = User::factory()->vendor()->create();
        $store2 = Store::factory()->create(['user_id' => $vendor2->id]);

        $customer = User::factory()->create();

        $order = Order::factory()->create([
            'user_id' => $customer->id,
            'status' => 'pending',
            'total' => 200.00,
        ]);

        $item1 = OrderItem::factory()->create([
            'order_id' => $order->id,
            'store_id' => $store1->id,
            'fulfillment_status' => 'pending',
        ]);

        $item2 = OrderItem::factory()->create([
            'order_id' => $order->id,
            'store_id' => $store2->id,
            'fulfillment_status' => 'pending',
        ]);

        // Vendor 1 accepts and generates waybill
        $this->actingAs($vendor1)->patch(route('vendor.orders.accept-all', $order));
        $this->actingAs($vendor1)->post(route('vendor.orders.shipment.generate', $order->order_number), [
            'carrier' => 'aramex',
            'weight_kg' => 1.5,
        ]);

        // Item 1 is shipped, but Item 2 is still pending with Vendor 2
        $this->assertEquals('shipped', $item1->fresh()->fulfillment_status);
        $this->assertEquals('pending', $item2->fresh()->fulfillment_status);

        // Parent order MUST be processing (not shipped)
        $this->assertEquals('processing', $order->fresh()->status);

        // Customer page renders with partial dispatch info
        $customerResponse = $this->actingAs($customer)->get(route('orders.show', $order->order_number));
        $customerResponse->assertOk();

        // Vendor 2 accepts and generates waybill
        $this->actingAs($vendor2)->patch(route('vendor.orders.accept-all', $order));
        $this->actingAs($vendor2)->post(route('vendor.orders.shipment.generate', $order->order_number), [
            'carrier' => 'dhl',
            'weight_kg' => 2.0,
        ]);

        // Now both items are shipped -> Parent order advances to shipped
        $this->assertEquals('shipped', $item1->fresh()->fulfillment_status);
        $this->assertEquals('shipped', $item2->fresh()->fulfillment_status);
        $this->assertEquals('shipped', $order->fresh()->status);
    }
}
