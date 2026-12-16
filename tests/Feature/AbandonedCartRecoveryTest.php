<?php

namespace Tests\Feature;

use App\Mail\AbandonedCartReminderMail;
use App\Models\AbandonedCart;
use App\Models\Category;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use App\Models\UserAddress;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class AbandonedCartRecoveryTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_user_can_track_cart_snapshot(): void
    {
        $customer = User::factory()->create([
            'email' => 'shopper@mv-store.com',
        ]);

        $items = [
            [
                'id' => 10,
                'name' => ['en' => 'Mechanical Keyboard', 'ar' => 'لوحة مفاتيح'],
                'price' => 89.99,
                'quantity' => 1,
            ],
            [
                'id' => 12,
                'name' => ['en' => 'Gaming Mouse', 'ar' => 'فأرة ألعاب'],
                'price' => 45.00,
                'quantity' => 2,
            ],
        ];

        $response = $this->actingAs($customer)->postJson('/api/cart/track', [
            'cart_items' => $items,
            'subtotal' => 179.99,
        ]);

        $response->assertOk()
            ->assertJson(['status' => 'tracked']);

        $this->assertDatabaseHas('abandoned_carts', [
            'user_id' => $customer->id,
            'email' => 'shopper@mv-store.com',
            'subtotal' => 179.99,
            'reminder_sent_at' => null,
            'recovered_at' => null,
        ]);
    }

    public function test_guest_with_email_can_track_cart_snapshot(): void
    {
        $items = [
            [
                'id' => 5,
                'name' => 'Portable Charger',
                'price' => 29.50,
                'quantity' => 1,
            ],
        ];

        $response = $this->postJson('/api/cart/track', [
            'email' => 'guest@example.com',
            'cart_items' => $items,
            'subtotal' => 29.50,
        ]);

        $response->assertOk()
            ->assertJson(['status' => 'tracked']);

        $this->assertDatabaseHas('abandoned_carts', [
            'user_id' => null,
            'email' => 'guest@example.com',
            'subtotal' => 29.50,
        ]);
    }

    public function test_clearing_cart_removes_pending_abandoned_cart_record(): void
    {
        $customer = User::factory()->create();

        AbandonedCart::factory()->create([
            'user_id' => $customer->id,
            'email' => $customer->email,
            'recovered_at' => null,
        ]);

        $response = $this->actingAs($customer)->postJson('/api/cart/track', [
            'cart_items' => [],
            'subtotal' => 0.00,
        ]);

        $response->assertOk()
            ->assertJson(['status' => 'cleared']);

        $this->assertDatabaseMissing('abandoned_carts', [
            'user_id' => $customer->id,
            'recovered_at' => null,
        ]);
    }

    public function test_command_does_not_send_reminder_if_cart_is_newer_than_12_hours(): void
    {
        Mail::fake();

        $customer = User::factory()->create();

        // Cart updated 5 hours ago (threshold is 12 hours)
        AbandonedCart::factory()->create([
            'user_id' => $customer->id,
            'email' => $customer->email,
            'updated_at' => now()->subHours(5),
            'reminder_sent_at' => null,
            'recovered_at' => null,
        ]);

        $this->artisan('carts:send-reminders --hours=12')
            ->expectsOutputToContain('No abandoned carts older than 12 hours found.')
            ->assertSuccessful();

        Mail::assertNothingSent();
    }

    public function test_command_sends_email_and_marks_reminder_sent_for_12_hour_abandoned_cart(): void
    {
        Mail::fake();

        $customer = User::factory()->create([
            'name' => 'Alice Shopper',
            'email' => 'alice@example.com',
        ]);

        $cart = AbandonedCart::factory()->create([
            'user_id' => $customer->id,
            'email' => $customer->email,
            'cart_items' => [
                [
                    'id' => 1,
                    'name' => 'Wireless Noise Canceling Headphones',
                    'price' => 199.99,
                    'quantity' => 1,
                    'image' => 'https://via.placeholder.com/200',
                ],
            ],
            'subtotal' => 199.99,
            'updated_at' => now()->subHours(13),
            'reminder_sent_at' => null,
            'recovered_at' => null,
        ]);

        $this->artisan('carts:send-reminders --hours=12')
            ->expectsOutputToContain('Found 1 abandoned cart(s) eligible for a 12-hour reminder.')
            ->expectsOutputToContain('Successfully dispatched 1 reminder email(s).')
            ->assertSuccessful();

        Mail::assertQueued(AbandonedCartReminderMail::class, function ($mail) use ($customer) {
            return $mail->hasTo('alice@example.com');
        });

        $cart->refresh();
        $this->assertNotNull($cart->reminder_sent_at);
    }

    public function test_command_does_not_resend_reminder_if_already_sent_or_recovered(): void
    {
        Mail::fake();

        $customer = User::factory()->create();

        // Already sent
        AbandonedCart::factory()->create([
            'user_id' => $customer->id,
            'email' => $customer->email,
            'updated_at' => now()->subHours(20),
            'reminder_sent_at' => now()->subHours(8),
            'recovered_at' => null,
        ]);

        // Already recovered
        AbandonedCart::factory()->create([
            'user_id' => $customer->id,
            'email' => $customer->email,
            'updated_at' => now()->subHours(20),
            'reminder_sent_at' => null,
            'recovered_at' => now()->subHours(2),
        ]);

        $this->artisan('carts:send-reminders --hours=12')
            ->expectsOutputToContain('No abandoned carts older than 12 hours found.')
            ->assertSuccessful();

        Mail::assertNothingSent();
    }

    public function test_mailable_renders_view_with_items_and_total(): void
    {
        $customer = User::factory()->create([
            'name' => 'John Cart',
        ]);

        $cart = AbandonedCart::factory()->create([
            'user_id' => $customer->id,
            'email' => $customer->email,
            'cart_items' => [
                [
                    'name' => 'Smart Watch Pro',
                    'price' => 149.50,
                    'quantity' => 2,
                    'storeName' => 'Tech Haven',
                ],
            ],
            'subtotal' => 299.00,
        ]);

        $mailable = new AbandonedCartReminderMail($cart);
        $mailable->assertSeeInHtml('Smart Watch Pro');
        $mailable->assertSeeInHtml('Tech Haven');
        $mailable->assertSeeInHtml('299.00');
        $mailable->assertSeeInHtml(url('/checkout'));
    }

    public function test_checkout_marks_abandoned_cart_as_recovered(): void
    {
        $customer = User::factory()->create();
        $store = Store::factory()->create();
        $category = Category::factory()->create();
        $product = Product::factory()->create([
            'store_id' => $store->id,
            'category_id' => $category->id,
            'price' => 50.00,
            'stock_quantity' => 10,
            'status' => 'active',
        ]);

        $cart = AbandonedCart::factory()->create([
            'user_id' => $customer->id,
            'email' => $customer->email,
            'recovered_at' => null,
        ]);

        $response = $this->actingAs($customer)->post(route('checkout.store'), [
            'items' => [
                ['id' => $product->id, 'quantity' => 1],
            ],
            'shipping_type' => 'regular',
            'shipping_address' => [
                'full_name' => 'Alice Customer',
                'phone' => '+1234567890',
                'country' => 'United States',
                'city' => 'New York',
                'street_address' => '123 Market St',
                'district' => 'Manhattan',
                'postal_code' => '10001',
            ],
            'payment_method' => 'card',
        ]);

        $response->assertSessionHasNoErrors();
        $cart->refresh();
        $this->assertNotNull($cart->recovered_at);
    }
}
