<?php

namespace App\Services;

use App\Models\Order;
use App\Models\PaymentTransaction;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Stripe\Checkout\Session as StripeSession;
use Stripe\Stripe;

class StripePaymentService
{
    public function __construct()
    {
        $secretKey = config('services.stripe.secret');
        if (!empty($secretKey)) {
            Stripe::setApiKey($secretKey);
        }
    }

    /**
     * Check if Stripe secret key is configured.
     */
    public function isConfigured(): bool
    {
        return !empty(config('services.stripe.secret'));
    }

    /**
     * Create a Stripe Checkout Session for one or multiple store orders.
     *
     * @param User $user
     * @param Order[]|Collection $orders
     * @param string $currency
     * @return StripeSession
     */
    public function createOrderCheckoutSession(User $user, $orders, string $currency = 'usd'): StripeSession
    {
        $orders = collect($orders);
        $totalAmount = (float) $orders->sum('total');

        $lineItems = [];
        foreach ($orders as $order) {
            if ($order->total > 0) {
                $lineItems[] = [
                    'price_data' => [
                        'currency' => strtolower($order->currency ?: $currency),
                        'product_data' => [
                            'name' => "MV-Store Order #{$order->order_number}",
                            'description' => "Payment for Order #{$order->order_number}",
                        ],
                        'unit_amount' => (int) round($order->total * 100),
                    ],
                    'quantity' => 1,
                ];
            }
        }

        // Fallback line item if sub-items were zero
        if (empty($lineItems)) {
            $lineItems[] = [
                'price_data' => [
                    'currency' => strtolower($currency),
                    'product_data' => [
                        'name' => 'MV-Store Multi-Vendor Order',
                    ],
                    'unit_amount' => (int) round($totalAmount * 100),
                ],
                'quantity' => 1,
            ];
        }

        $orderIds = $orders->pluck('id')->join(',');
        $orderNumbers = $orders->pluck('order_number')->join(',');

        $session = StripeSession::create([
            'payment_method_types' => ['card'],
            'mode' => 'payment',
            'customer_email' => $user->email,
            'client_reference_id' => (string) $orders->first()->id,
            'line_items' => $lineItems,
            'metadata' => [
                'type' => 'store_order',
                'user_id' => (string) $user->id,
                'order_ids' => $orderIds,
                'order_numbers' => $orderNumbers,
            ],
            'success_url' => route('checkout.stripe.success') . '?session_id={CHECKOUT_SESSION_ID}',
            'cancel_url' => route('checkout.stripe.cancel') . '?orders=' . urlencode($orderNumbers),
        ]);

        // Record pending transactions and attach session ID to orders
        foreach ($orders as $order) {
            $order->update(['stripe_session_id' => $session->id]);

            PaymentTransaction::create([
                'user_id' => $user->id,
                'transaction_type' => 'order_payment',
                'order_id' => $order->id,
                'stripe_session_id' => $session->id,
                'amount' => $order->total,
                'currency' => strtolower($order->currency ?: $currency),
                'status' => 'pending',
                'metadata' => [
                    'order_number' => $order->order_number,
                ],
            ]);
        }

        return $session;
    }

    /**
     * Create a Stripe Checkout Session for Wallet Top-up.
     *
     * @param User $user
     * @param float $amount
     * @param string $currency
     * @return StripeSession
     */
    public function createWalletTopupSession(User $user, float $amount, string $currency = 'usd'): StripeSession
    {
        $session = StripeSession::create([
            'payment_method_types' => ['card'],
            'mode' => 'payment',
            'customer_email' => $user->email,
            'line_items' => [[
                'price_data' => [
                    'currency' => strtolower($currency),
                    'product_data' => [
                        'name' => 'MV-Store Digital Wallet Balance Top-Up',
                        'description' => "Wallet balance deposit for {$user->name} ({$user->email})",
                    ],
                    'unit_amount' => (int) round($amount * 100),
                ],
                'quantity' => 1,
            ]],
            'metadata' => [
                'type' => 'wallet_topup',
                'user_id' => (string) $user->id,
                'amount' => (string) $amount,
            ],
            'success_url' => route('wallet.stripe.success') . '?session_id={CHECKOUT_SESSION_ID}',
            'cancel_url' => route('wallet.index') . '?canceled=1',
        ]);

        PaymentTransaction::create([
            'user_id' => $user->id,
            'transaction_type' => 'wallet_topup',
            'stripe_session_id' => $session->id,
            'amount' => $amount,
            'currency' => strtolower($currency),
            'status' => 'pending',
            'metadata' => [
                'amount' => $amount,
            ],
        ]);

        return $session;
    }

    /**
     * Mark orders as paid when Stripe Checkout session succeeds.
     *
     * @param string $sessionId
     * @return array List of updated order models
     */
    public function handleOrderPaymentSuccess(string $sessionId): array
    {
        $session = StripeSession::retrieve($sessionId);

        if ($session->payment_status !== 'paid') {
            return [];
        }

        $orderIdsString = $session->metadata->order_ids ?? '';
        if (empty($orderIdsString)) {
            return [];
        }

        $orderIds = array_filter(explode(',', $orderIdsString));
        $orders = Order::whereIn('id', $orderIds)->get();

        DB::transaction(function () use ($orders, $session, $sessionId) {
            foreach ($orders as $order) {
                if ($order->payment_status !== 'paid') {
                    $order->update([
                        'payment_status' => 'paid',
                        'payment_method' => 'credit_card',
                        'status' => 'processing',
                        'stripe_session_id' => $sessionId,
                        'stripe_payment_intent_id' => $session->payment_intent,
                    ]);
                }
            }

            PaymentTransaction::where('stripe_session_id', $sessionId)
                ->where('transaction_type', 'order_payment')
                ->update([
                    'status' => 'paid',
                    'stripe_payment_intent_id' => $session->payment_intent,
                ]);
        });

        return $orders->all();
    }

    /**
     * Credit customer's wallet balance when Stripe Checkout session succeeds.
     * Prevents double-crediting via idempotency check on PaymentTransaction.
     *
     * @param string $sessionId
     * @return float Amount credited
     */
    public function handleWalletTopupSuccess(string $sessionId): float
    {
        $session = StripeSession::retrieve($sessionId);

        if ($session->payment_status !== 'paid') {
            return 0.00;
        }

        $userId = (int) ($session->metadata->user_id ?? 0);
        $amount = (float) ($session->metadata->amount ?? 0);

        if ($userId <= 0 || $amount <= 0) {
            return 0.00;
        }

        $transaction = PaymentTransaction::where('stripe_session_id', $sessionId)
            ->where('transaction_type', 'wallet_topup')
            ->first();

        // If already marked as paid, return amount without re-crediting
        if ($transaction && $transaction->status === 'paid') {
            return $amount;
        }

        DB::transaction(function () use ($userId, $amount, $sessionId, $session, $transaction) {
            $user = User::lockForUpdate()->find($userId);
            if ($user) {
                $user->increment('wallet_balance', $amount);
            }

            if ($transaction) {
                $transaction->update([
                    'status' => 'paid',
                    'stripe_payment_intent_id' => $session->payment_intent,
                ]);
            } else {
                PaymentTransaction::create([
                    'user_id' => $userId,
                    'transaction_type' => 'wallet_topup',
                    'stripe_session_id' => $sessionId,
                    'stripe_payment_intent_id' => $session->payment_intent,
                    'amount' => $amount,
                    'currency' => strtolower($session->currency ?? 'usd'),
                    'status' => 'paid',
                    'metadata' => ['amount' => $amount],
                ]);
            }
        });

        return $amount;
    }
}
