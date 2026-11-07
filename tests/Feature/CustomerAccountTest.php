<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use App\Models\UserAddress;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CustomerAccountTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_access_customer_pages(): void
    {
        $this->get('/orders')->assertRedirect('/login');
        $this->get('/addresses')->assertRedirect('/login');
        $this->get('/payment-methods')->assertRedirect('/login');
    }

    public function test_user_can_view_orders_index(): void
    {
        $user = User::factory()->create();
        Order::factory()->count(2)->create(['user_id' => $user->id]);

        $response = $this->actingAs($user)->get('/orders');

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('customer/orders/index')
            ->has('orders.data', 2)
        );
    }

    public function test_user_can_view_order_details(): void
    {
        $user = User::factory()->create();
        $store = Store::factory()->create();
        $product = Product::factory()->create(['store_id' => $store->id]);
        $order = Order::factory()->create(['user_id' => $user->id]);

        OrderItem::factory()->create([
            'order_id' => $order->id,
            'store_id' => $store->id,
            'product_id' => $product->id,
        ]);

        $response = $this->actingAs($user)->get("/orders/{$order->order_number}");

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('customer/orders/show')
            ->where('order.order_number', $order->order_number)
            ->has('order.items', 1)
        );
    }

    public function test_user_cannot_view_another_users_order(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $order = Order::factory()->create(['user_id' => $otherUser->id]);

        $response = $this->actingAs($user)->get("/orders/{$order->order_number}");

        $response->assertStatus(404);
    }

    public function test_user_can_manage_addresses_crud(): void
    {
        $user = User::factory()->create();

        // 1. Index
        $this->actingAs($user)->get('/addresses')->assertStatus(200);

        // 2. Create
        $response = $this->actingAs($user)->post('/addresses', [
            'type' => 'shipping',
            'full_name' => 'Alice Doe',
            'phone' => '+1 555-0123',
            'country' => 'United States',
            'city' => 'Los Angeles',
            'district' => 'Downtown',
            'street_address' => '456 Grand Ave',
            'postal_code' => '90012',
            'is_default' => true,
        ]);

        $response->assertRedirect('/addresses');
        $address = UserAddress::where('user_id', $user->id)->first();
        $this->assertNotNull($address);
        $this->assertEquals('Alice Doe', $address->full_name);
        $this->assertTrue($address->is_default);

        // 3. Update
        $this->actingAs($user)->put("/addresses/{$address->id}", [
            'type' => 'billing',
            'full_name' => 'Alice Updated',
            'phone' => '+1 555-9999',
            'country' => 'United States',
            'city' => 'Los Angeles',
            'district' => 'Downtown',
            'street_address' => '789 Hope St',
            'postal_code' => '90017',
            'is_default' => true,
        ])->assertRedirect('/addresses');

        $address->refresh();
        $this->assertEquals('Alice Updated', $address->full_name);
        $this->assertEquals('billing', $address->type);

        // 4. Create second address & Set Default
        $second = UserAddress::factory()->create([
            'user_id' => $user->id,
            'is_default' => false,
        ]);

        $this->actingAs($user)->patch("/addresses/{$second->id}/default")
            ->assertRedirect('/addresses');

        $second->refresh();
        $address->refresh();
        $this->assertTrue($second->is_default);
        $this->assertFalse($address->is_default);

        // 5. Delete
        $this->actingAs($user)->delete("/addresses/{$second->id}")
            ->assertRedirect('/addresses');
        $this->assertDatabaseMissing('user_addresses', ['id' => $second->id]);
    }

    public function test_user_cannot_modify_other_users_address(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $address = UserAddress::factory()->create(['user_id' => $otherUser->id]);

        $this->actingAs($user)->put("/addresses/{$address->id}", [
            'type' => 'shipping',
            'full_name' => 'Hacker',
            'phone' => '123456',
            'country' => 'US',
            'city' => 'NY',
            'street_address' => 'Hack st',
        ])->assertStatus(403);

        $this->actingAs($user)->delete("/addresses/{$address->id}")->assertStatus(403);
    }

    public function test_user_can_manage_payment_methods_crud(): void
    {
        $user = User::factory()->create();

        // 1. Index
        $this->actingAs($user)->get('/payment-methods')->assertStatus(200);

        // 2. Create Card
        $response = $this->actingAs($user)->post('/payment-methods', [
            'type' => 'credit_card',
            'holder_name' => 'John Doe',
            'card_number' => '4242 4242 4242 1234',
            'card_brand' => 'Visa',
            'expiry_month' => 11,
            'expiry_year' => (int) date('Y') + 3,
            'is_default' => true,
        ]);

        $response->assertRedirect('/payment-methods');
        $pm = PaymentMethod::where('user_id', $user->id)->first();
        $this->assertNotNull($pm);
        $this->assertEquals('1234', $pm->last_four);
        $this->assertEquals('Visa', $pm->card_brand);
        $this->assertTrue($pm->is_default);

        // 3. Update
        $this->actingAs($user)->put("/payment-methods/{$pm->id}", [
            'holder_name' => 'Johnathan Doe Updated',
            'expiry_month' => 12,
            'expiry_year' => (int) date('Y') + 4,
            'is_default' => true,
        ])->assertRedirect('/payment-methods');

        $pm->refresh();
        $this->assertEquals('Johnathan Doe Updated', $pm->holder_name);
        $this->assertEquals(12, $pm->expiry_month);

        // 4. Create PayPal and toggle default
        $paypal = PaymentMethod::factory()->paypal()->create([
            'user_id' => $user->id,
            'is_default' => false,
        ]);

        $this->actingAs($user)->patch("/payment-methods/{$paypal->id}/default")
            ->assertRedirect('/payment-methods');

        $paypal->refresh();
        $pm->refresh();
        $this->assertTrue($paypal->is_default);
        $this->assertFalse($pm->is_default);

        // 5. Delete
        $this->actingAs($user)->delete("/payment-methods/{$paypal->id}")
            ->assertRedirect('/payment-methods');
        $this->assertDatabaseMissing('payment_methods', ['id' => $paypal->id]);
    }

    public function test_user_cannot_modify_other_users_payment_method(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $pm = PaymentMethod::factory()->create(['user_id' => $otherUser->id]);

        $this->actingAs($user)->put("/payment-methods/{$pm->id}", [
            'holder_name' => 'Attacker',
        ])->assertStatus(403);

        $this->actingAs($user)->delete("/payment-methods/{$pm->id}")->assertStatus(403);
    }
}
