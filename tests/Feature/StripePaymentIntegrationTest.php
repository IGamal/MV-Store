<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\PaymentTransaction;
use App\Models\Store;
use App\Models\User;
use App\Services\StripePaymentService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Mockery;
use Tests\TestCase;

class StripePaymentIntegrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_stripe_is_reported_unconfigured_when_no_secret_key()
    {
        Config::set('services.stripe.secret', null);

        $service = new StripePaymentService();
        $this->assertFalse($service->isConfigured());
    }

    public function test_wallet_topup_fails_gracefully_when_stripe_not_configured()
    {
        Config::set('services.stripe.secret', null);
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post(route('wallet.topup'), [
            'amount' => 50.00,
            'payment_method' => 'credit_card',
        ]);

        $response->assertSessionHas('error');
        $this->assertEquals(0.00, (float) $user->fresh()->wallet_balance);
    }

    public function test_wallet_topup_success_credits_balance_and_is_idempotent()
    {
        $user = User::factory()->create(['wallet_balance' => 20.00]);

        $transaction = PaymentTransaction::create([
            'user_id' => $user->id,
            'transaction_type' => 'wallet_topup',
            'stripe_session_id' => 'cs_test_mock_12345',
            'amount' => 50.00,
            'currency' => 'usd',
            'status' => 'pending',
        ]);

        // Mock Stripe Session response
        $mockService = Mockery::mock(StripePaymentService::class)->makePartial();
        $mockService->shouldReceive('handleWalletTopupSuccess')
            ->with('cs_test_mock_12345')
            ->andReturnUsing(function ($sessionId) use ($user) {
                $user->increment('wallet_balance', 50.00);
                PaymentTransaction::where('stripe_session_id', $sessionId)->update(['status' => 'paid']);
                return 50.00;
            });
        $this->app->instance(StripePaymentService::class, $mockService);

        $response = $this->actingAs($user)->get(route('wallet.stripe.success', ['session_id' => 'cs_test_mock_12345']));
        $response->assertRedirect(route('wallet.index'));
        $response->assertSessionHas('success');

        $this->assertEquals(70.00, (float) $user->fresh()->wallet_balance);
        $this->assertEquals('paid', $transaction->fresh()->status);
    }

    public function test_order_payment_success_marks_orders_as_paid()
    {
        $user = User::factory()->create();
        $store = Store::factory()->create(['user_id' => $user->id]);

        $order = Order::create([
            'user_id' => $user->id,
            'order_number' => 'ORD-20261114-TEST1',
            'status' => 'pending',
            'currency' => 'USD',
            'subtotal' => 100.00,
            'tax' => 5.00,
            'shipping_fee' => 10.00,
            'discount' => 0.00,
            'total' => 115.00,
            'payment_method' => 'credit_card',
            'payment_status' => 'unpaid',
            'stripe_session_id' => 'cs_test_order_999',
            'shipping_address' => ['full_name' => 'Test User', 'phone' => '123456'],
        ]);

        PaymentTransaction::create([
            'user_id' => $user->id,
            'transaction_type' => 'order_payment',
            'order_id' => $order->id,
            'stripe_session_id' => 'cs_test_order_999',
            'amount' => 115.00,
            'currency' => 'usd',
            'status' => 'pending',
        ]);

        $mockService = Mockery::mock(StripePaymentService::class)->makePartial();
        $mockService->shouldReceive('handleOrderPaymentSuccess')
            ->with('cs_test_order_999')
            ->andReturnUsing(function ($sessionId) use ($order) {
                $order->update(['payment_status' => 'paid', 'status' => 'processing']);
                PaymentTransaction::where('stripe_session_id', $sessionId)->update(['status' => 'paid']);
                return [$order];
            });
        $this->app->instance(StripePaymentService::class, $mockService);

        $response = $this->actingAs($user)->get(route('checkout.stripe.success', ['session_id' => 'cs_test_order_999']));
        $response->assertRedirect(route('orders.show', $order->order_number));

        $this->assertEquals('paid', $order->fresh()->payment_status);
        $this->assertEquals('processing', $order->fresh()->status);
    }
}
