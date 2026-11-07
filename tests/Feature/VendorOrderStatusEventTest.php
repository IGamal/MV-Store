<?php

namespace Tests\Feature;

use App\Events\OrderStatusUpdated;
use App\Listeners\OrderStatusUpdated as OrderStatusUpdatedListener;
use App\Mail\OrderStatusMail;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class VendorOrderStatusEventTest extends TestCase
{
    use RefreshDatabase;

    private User $customer;
    private User $vendor;
    private Store $store;
    private Product $product;
    private Order $order;
    private OrderItem $orderItem;

    protected function setUp(): void
    {
        parent::setUp();

        $this->customer = User::factory()->create([
            'role' => User::ROLE_USER,
            'name' => 'Charlie Customer',
            'email' => 'charlie@example.com',
        ]);

        $this->vendor = User::factory()->create([
            'role' => User::ROLE_VENDOR,
            'name' => 'Vicky Vendor',
            'email' => 'vendor@example.com',
        ]);

        $this->store = Store::create([
            'user_id' => $this->vendor->id,
            'name' => ['en' => 'Vicky Tech Store', 'ar' => 'متجر فيكي للتقنية'],
            'slug' => 'vicky-tech-store',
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
            'name' => ['en' => 'Wireless Keyboard Pro', 'ar' => 'لوحة مفاتيح لاسلكية برو'],
            'slug' => 'wireless-keyboard-pro',
            'description' => ['en' => 'Professional keyboard.', 'ar' => 'لوحة مفاتيح احترافية.'],
            'sku' => 'KEY-PRO-01',
            'price' => 120.00,
            'stock_quantity' => 15,
            'status' => 'published',
        ]);

        $this->order = Order::create([
            'user_id' => $this->customer->id,
            'order_number' => 'ORD-VEND-100',
            'status' => 'pending',
            'currency' => 'USD',
            'subtotal' => 120.00,
            'shipping_fee' => 10.00,
            'tax' => 6.00,
            'discount' => 0.00,
            'total' => 136.00,
            'payment_method' => 'cash_on_delivery',
            'shipping_address' => [
                'full_name' => 'Charlie Customer',
                'phone' => '+1 555-0155',
                'country' => 'United States',
                'city' => 'Seattle',
                'street_address' => '400 Pine St',
            ],
        ]);

        $this->orderItem = OrderItem::create([
            'order_id' => $this->order->id,
            'store_id' => $this->store->id,
            'product_id' => $this->product->id,
            'product_name' => $this->product->name,
            'price' => 120.00,
            'quantity' => 1,
            'vendor_commission_rate' => 10.00,
            'vendor_earning' => 108.00,
            'fulfillment_status' => 'pending',
        ]);
    }

    public function test_vendor_accept_order_item_fires_order_status_updated_event(): void
    {
        Event::fake([OrderStatusUpdated::class]);

        $response = $this->actingAs($this->vendor)->patch("/vendor/orders/{$this->orderItem->id}/status", [
            'status' => 'processing',
        ]);

        $response->assertRedirect();

        $this->orderItem->refresh();
        $this->assertEquals('processing', $this->orderItem->fulfillment_status);

        $this->order->refresh();
        $this->assertEquals('processing', $this->order->status);

        Event::assertDispatched(OrderStatusUpdated::class, function ($event) {
            return $event->order->id === $this->order->id &&
                   $event->status === 'processing' &&
                   $event->orderItem->id === $this->orderItem->id &&
                   $event->store->id === $this->store->id;
        });
    }

    public function test_vendor_accept_order_using_helper_endpoint(): void
    {
        Event::fake([OrderStatusUpdated::class]);

        $response = $this->actingAs($this->vendor)->patch("/vendor/orders/{$this->orderItem->id}/accept");

        $response->assertRedirect();

        $this->orderItem->refresh();
        $this->assertEquals('processing', $this->orderItem->fulfillment_status);

        Event::assertDispatched(OrderStatusUpdated::class, function ($event) {
            return $event->status === 'processing';
        });
    }

    public function test_vendor_ship_order_item_updates_order_status_to_shipped_and_fires_event(): void
    {
        Event::fake([OrderStatusUpdated::class]);

        $response = $this->actingAs($this->vendor)->patch("/vendor/orders/{$this->orderItem->id}/ship");

        $response->assertRedirect();

        $this->orderItem->refresh();
        $this->assertEquals('shipped', $this->orderItem->fulfillment_status);

        // Verifies 'shipped' is saved to orders table status enum
        $this->order->refresh();
        $this->assertEquals('shipped', $this->order->status);

        Event::assertDispatched(OrderStatusUpdated::class, function ($event) {
            return $event->order->id === $this->order->id &&
                   $event->status === 'shipped';
        });
    }

    public function test_vendor_decline_order_item_fires_event_and_updates_status(): void
    {
        Event::fake([OrderStatusUpdated::class]);

        $response = $this->actingAs($this->vendor)->patch("/vendor/orders/{$this->orderItem->id}/decline");

        $response->assertRedirect();

        $this->orderItem->refresh();
        $this->assertEquals('cancelled', $this->orderItem->fulfillment_status);

        $this->order->refresh();
        $this->assertEquals('declined', $this->order->status);

        Event::assertDispatched(OrderStatusUpdated::class, function ($event) {
            return $event->order->id === $this->order->id &&
                   $event->status === 'declined';
        });
    }

    public function test_order_status_updated_listener_sends_email_to_customer_for_processing(): void
    {
        Mail::fake();

        $listener = new OrderStatusUpdatedListener();
        $listener->handle(new OrderStatusUpdated(
            order: $this->order,
            status: 'processing',
            orderItem: $this->orderItem,
            store: $this->store
        ));

        Mail::assertQueued(OrderStatusMail::class, function ($mail) {
            return $mail->hasTo('charlie@example.com') &&
                   $mail->status === 'processing' &&
                   str_contains($mail->envelope()->subject, 'Accepted');
        });
    }

    public function test_order_status_updated_listener_sends_email_to_customer_for_shipped(): void
    {
        Mail::fake();

        $listener = new OrderStatusUpdatedListener();
        $listener->handle(new OrderStatusUpdated(
            order: $this->order,
            status: 'shipped',
            orderItem: $this->orderItem,
            store: $this->store
        ));

        Mail::assertQueued(OrderStatusMail::class, function ($mail) {
            return $mail->hasTo('charlie@example.com') &&
                   $mail->status === 'shipped' &&
                   str_contains($mail->envelope()->subject, 'Shipped');
        });
    }

    public function test_order_status_updated_listener_sends_email_to_customer_for_declined(): void
    {
        Mail::fake();

        $listener = new OrderStatusUpdatedListener();
        $listener->handle(new OrderStatusUpdated(
            order: $this->order,
            status: 'declined',
            orderItem: $this->orderItem,
            store: $this->store
        ));

        Mail::assertQueued(OrderStatusMail::class, function ($mail) {
            return $mail->hasTo('charlie@example.com') &&
                   $mail->status === 'declined' &&
                   str_contains($mail->envelope()->subject, 'Declined');
        });
    }

    public function test_vendor_cannot_update_order_item_belonging_to_another_vendor(): void
    {
        $otherVendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        Store::create([
            'user_id' => $otherVendor->id,
            'name' => ['en' => 'Other Store', 'ar' => 'متجر آخر'],
            'slug' => 'other-store',
            'status' => 'approved',
        ]);

        $response = $this->actingAs($otherVendor)->patch("/vendor/orders/{$this->orderItem->id}/status", [
            'status' => 'processing',
        ]);

        $response->assertStatus(403);
    }
}
