<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CustomerOrderTrackingTest extends TestCase
{
    use RefreshDatabase;

    public function test_product_thumbnail_falls_back_to_primary_image_when_thumbnail_column_is_null(): void
    {
        $vendor = User::factory()->create();
        $store = Store::factory()->create(['user_id' => $vendor->id]);

        $product = Product::factory()->create([
            'store_id' => $store->id,
            'thumbnail' => null,
        ]);

        ProductImage::create([
            'product_id' => $product->id,
            'image_path' => 'https://picsum.photos/seed/test1/800/800',
            'is_primary' => true,
            'order' => 0,
        ]);

        $product->load('images');

        $this->assertEquals('https://picsum.photos/seed/test1/800/800', $product->thumbnail);
    }

    public function test_order_model_provides_tracking_number_carrier_and_milestones(): void
    {
        $customer = User::factory()->create();
        $order = Order::factory()->create([
            'user_id' => $customer->id,
            'order_number' => 'ORD-TEST-9988',
            'status' => 'delivered',
            'tracking_number' => null,
            'shipping_carrier' => null,
        ]);

        $this->assertEquals('TRK-TEST-9988', $order->tracking_number);
        $this->assertNotEmpty($order->shipping_carrier);
        $this->assertCount(4, $order->tracking_milestones);

        // Fourth milestone should be delivered and completed
        $this->assertTrue($order->tracking_milestones[3]['completed']);
        $this->assertEquals('delivered', $order->tracking_milestones[3]['step']);
    }

    public function test_vendor_can_deliver_all_items_and_parent_order_becomes_delivered(): void
    {
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $store = Store::factory()->create(['user_id' => $vendor->id]);
        $customer = User::factory()->create(['role' => User::ROLE_USER]);

        $product1 = Product::factory()->create(['store_id' => $store->id]);
        $product2 = Product::factory()->create(['store_id' => $store->id]);

        $order = Order::factory()->create([
            'user_id' => $customer->id,
            'status' => 'processing',
        ]);

        $item1 = OrderItem::factory()->create([
            'order_id' => $order->id,
            'store_id' => $store->id,
            'product_id' => $product1->id,
            'fulfillment_status' => 'processing',
        ]);

        $item2 = OrderItem::factory()->create([
            'order_id' => $order->id,
            'store_id' => $store->id,
            'product_id' => $product2->id,
            'fulfillment_status' => 'shipped',
        ]);

        $response = $this->actingAs($vendor)->patch(route('vendor.orders.deliver-all', $order));

        $response->assertRedirect();

        $this->assertEquals('delivered', $item1->fresh()->fulfillment_status);
        $this->assertEquals('delivered', $item2->fresh()->fulfillment_status);
        $this->assertEquals('delivered', $order->fresh()->status);
        $this->assertNotNull($order->fresh()->delivered_at);
    }

    public function test_customer_can_view_order_details_with_tracking_and_images(): void
    {
        $customer = User::factory()->create();
        $vendor = User::factory()->create();
        $store = Store::factory()->create(['user_id' => $vendor->id]);

        $product = Product::factory()->create([
            'store_id' => $store->id,
            'thumbnail' => null,
        ]);

        ProductImage::create([
            'product_id' => $product->id,
            'image_path' => 'https://picsum.photos/seed/orderimg/800/800',
            'is_primary' => true,
            'order' => 0,
        ]);

        $order = Order::factory()->create([
            'user_id' => $customer->id,
            'order_number' => 'ORD-20261108-XYZ',
            'status' => 'delivered',
        ]);

        OrderItem::factory()->create([
            'order_id' => $order->id,
            'store_id' => $store->id,
            'product_id' => $product->id,
            'fulfillment_status' => 'delivered',
        ]);

        $response = $this->actingAs($customer)->get("/orders/{$order->order_number}");

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) =>
            $page->component('customer/orders/show')
                ->has('order.tracking_number')
                ->has('order.shipping_carrier')
                ->has('order.tracking_milestones')
                ->has('order.items.0.product.images')
                ->where('order.status', 'delivered')
                ->where('order.items.0.fulfillment_status', 'delivered')
        );
    }

    public function test_pending_order_does_not_expose_fake_tracking_number_before_vendor_dispatches(): void
    {
        $customer = User::factory()->create();
        $vendor = User::factory()->vendor()->create();
        $store = Store::factory()->create(['user_id' => $vendor->id]);

        $order = Order::factory()->create([
            'user_id' => $customer->id,
            'order_number' => 'ORD-NEW-PENDING',
            'status' => 'pending',
            'tracking_number' => null,
            'shipping_carrier' => null,
        ]);

        $this->assertNull($order->tracking_number);
        $this->assertNull($order->shipping_carrier);

        // Milestone 3 (shipped) must not be completed and must not claim package was dispatched
        $milestones = $order->tracking_milestones;
        $this->assertFalse($milestones[2]['completed']);
        $this->assertStringContainsString('Courier Dispatch', $milestones[2]['title']);
        $this->assertStringNotContainsString('Package handed to courier', $milestones[2]['description']);

        $response = $this->actingAs($customer)->get("/orders/{$order->order_number}");
        $response->assertOk();
        $response->assertInertia(fn ($page) =>
            $page->component('customer/orders/show')
                ->where('order.tracking_number', null)
                ->where('order.shipping_carrier', null)
                ->where('order.status', 'pending')
        );
    }
}
