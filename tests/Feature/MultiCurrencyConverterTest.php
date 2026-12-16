<?php

namespace Tests\Feature;

use App\Http\Controllers\Storefront\CurrencyController;
use App\Models\Order;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MultiCurrencyConverterTest extends TestCase
{
    use RefreshDatabase;

    public function test_all_five_currencies_are_supported(): void
    {
        $currencies = array_keys(CurrencyController::SUPPORTED_CURRENCIES);

        $this->assertContains('USD', $currencies);
        $this->assertContains('SAR', $currencies);
        $this->assertContains('AED', $currencies);
        $this->assertContains('EUR', $currencies);
        $this->assertContains('EGP', $currencies);

        $this->assertEquals(1.0, CurrencyController::SUPPORTED_CURRENCIES['USD']['rate']);
        $this->assertEquals(3.75, CurrencyController::SUPPORTED_CURRENCIES['SAR']['rate']);
        $this->assertEquals(3.67, CurrencyController::SUPPORTED_CURRENCIES['AED']['rate']);
        $this->assertEquals(0.92, CurrencyController::SUPPORTED_CURRENCIES['EUR']['rate']);
        $this->assertEquals(48.50, CurrencyController::SUPPORTED_CURRENCIES['EGP']['rate']);
    }

    public function test_currency_switch_stores_in_session_and_redirects_back(): void
    {
        foreach (['SAR', 'AED', 'EUR', 'EGP', 'USD'] as $curr) {
            $response = $this->post(route('currency.switch'), ['currency' => $curr]);
            $response->assertSessionHas('currency', $curr);
            $response->assertRedirect();
        }
    }

    public function test_invalid_currency_is_rejected(): void
    {
        $response = $this->post(route('currency.switch'), ['currency' => 'GBP']);
        $response->assertSessionHasErrors('currency');
    }

    public function test_inertia_shares_active_currency_object_with_rates(): void
    {
        $response = $this->withSession(['currency' => 'EGP'])->get('/');

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) =>
            $page->has('currency', fn ($c) =>
                $c->where('code', 'EGP')
                    ->where('rate', 48.5)
                    ->where('symbol', 'EGP')
                    ->where('symbol_ar', 'ج.م')
                    ->has('name')
                    ->has('currencies')
            )
        );
    }

    public function test_order_creation_persists_active_session_currency(): void
    {
        $customer = User::factory()->create(['role' => 'user']);
        $vendor = User::factory()->create(['role' => 'vendor']);
        $store = Store::factory()->create(['user_id' => $vendor->id, 'status' => 'approved']);
        $product = Product::factory()->create(['store_id' => $store->id, 'price' => 500.00, 'status' => 'published']);

        $payload = [
            'items' => [
                ['id' => $product->id, 'quantity' => 1],
            ],
            'shipping_type' => 'regular',
            'shipping_address' => [
                'full_name' => 'Sarah Johnson',
                'phone' => '+20100000000',
                'country' => 'Egypt',
                'city' => 'Cairo',
                'street_address' => '123 Nile Street',
            ],
            'payment_method' => 'cash_on_delivery',
        ];

        $response = $this->actingAs($customer)
            ->withSession(['currency' => 'EGP'])
            ->post('/checkout', $payload);

        $response->assertRedirect();
        $order = Order::latest()->first();
        $this->assertNotNull($order);
        $this->assertEquals('EGP', $order->currency);
    }
}
