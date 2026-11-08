<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Models\PaymentMethod;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PaymentMethodController extends Controller
{
    /**
     * Display a listing of customer saved payment methods.
     */
    public function index(Request $request): Response
    {
        $paymentMethods = PaymentMethod::where('user_id', $request->user()->id)
            ->orderByDesc('is_default')
            ->latest()
            ->get();

        return Inertia::render('customer/payment-methods/index', [
            'paymentMethods' => $paymentMethods,
            'walletBalance' => (float) ($request->user()->wallet_balance ?? 0),
        ]);
    }

    /**
     * Store a newly created payment method.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'type' => ['required', 'in:credit_card,paypal,apple_pay,cash_on_delivery'],
            'holder_name' => ['required', 'string', 'max:150'],
            'card_number' => ['nullable', 'string', 'min:12', 'max:23'],
            'card_brand' => ['nullable', 'string', 'max:30'],
            'expiry_month' => ['nullable', 'integer', 'between:1,12'],
            'expiry_year' => ['nullable', 'integer', 'min:' . date('Y'), 'max:' . (date('Y') + 15)],
            'paypal_email' => ['nullable', 'email', 'max:255'],
            'is_default' => ['boolean'],
        ]);

        $userId = $request->user()->id;
        $existingCount = PaymentMethod::where('user_id', $userId)->count();
        $isDefault = $existingCount === 0 || $request->boolean('is_default');

        if ($isDefault) {
            PaymentMethod::where('user_id', $userId)->update(['is_default' => false]);
        }

        $lastFour = null;
        if (!empty($validated['card_number'])) {
            $cleaned = preg_replace('/\D/', '', $validated['card_number']);
            $lastFour = substr($cleaned, -4);
        }

        // Auto detect card brand if not provided
        $brand = $validated['card_brand'] ?? null;
        if (!$brand && !empty($validated['card_number'])) {
            $digits = preg_replace('/\D/', '', $validated['card_number']);
            if (str_starts_with($digits, '4')) {
                $brand = 'Visa';
            } elseif (preg_match('/^(5[1-5]|2[2-7])/', $digits)) {
                $brand = 'Mastercard';
            } elseif (preg_match('/^3[47]/', $digits)) {
                $brand = 'American Express';
            } else {
                $brand = 'Card';
            }
        }

        PaymentMethod::create([
            'user_id' => $userId,
            'type' => $validated['type'],
            'card_brand' => $brand,
            'last_four' => $lastFour,
            'holder_name' => $validated['holder_name'],
            'expiry_month' => $validated['expiry_month'] ?? null,
            'expiry_year' => $validated['expiry_year'] ?? null,
            'paypal_email' => $validated['paypal_email'] ?? null,
            'is_default' => $isDefault,
        ]);

        return redirect()->route('payment-methods.index')->with('success', 'Payment method added successfully.');
    }

    /**
     * Update the specified payment method.
     */
    public function update(Request $request, PaymentMethod $paymentMethod): RedirectResponse
    {
        abort_unless($paymentMethod->user_id === $request->user()->id, 403);

        $validated = $request->validate([
            'holder_name' => ['required', 'string', 'max:150'],
            'expiry_month' => ['nullable', 'integer', 'between:1,12'],
            'expiry_year' => ['nullable', 'integer', 'min:' . date('Y'), 'max:' . (date('Y') + 15)],
            'paypal_email' => ['nullable', 'email', 'max:255'],
            'is_default' => ['boolean'],
        ]);

        $userId = $request->user()->id;
        $isDefault = $request->boolean('is_default');

        if ($isDefault) {
            PaymentMethod::where('user_id', $userId)
                ->where('id', '!=', $paymentMethod->id)
                ->update(['is_default' => false]);
        }

        $paymentMethod->update([
            'holder_name' => $validated['holder_name'],
            'expiry_month' => $validated['expiry_month'] ?? $paymentMethod->expiry_month,
            'expiry_year' => $validated['expiry_year'] ?? $paymentMethod->expiry_year,
            'paypal_email' => $validated['paypal_email'] ?? $paymentMethod->paypal_email,
            'is_default' => $isDefault ? true : $paymentMethod->is_default,
        ]);

        return redirect()->route('payment-methods.index')->with('success', 'Payment method updated successfully.');
    }

    /**
     * Mark the payment method as default.
     */
    public function setDefault(Request $request, PaymentMethod $paymentMethod): RedirectResponse
    {
        abort_unless($paymentMethod->user_id === $request->user()->id, 403);

        $userId = $request->user()->id;
        PaymentMethod::where('user_id', $userId)->update(['is_default' => false]);
        $paymentMethod->update(['is_default' => true]);

        return redirect()->route('payment-methods.index')->with('success', 'Default payment method updated.');
    }

    /**
     * Delete a payment method.
     */
    public function destroy(Request $request, PaymentMethod $paymentMethod): RedirectResponse
    {
        abort_unless($paymentMethod->user_id === $request->user()->id, 403);

        $wasDefault = $paymentMethod->is_default;
        $userId = $request->user()->id;
        $paymentMethod->delete();

        if ($wasDefault) {
            $next = PaymentMethod::where('user_id', $userId)->first();
            if ($next) {
                $next->update(['is_default' => true]);
            }
        }

        return redirect()->route('payment-methods.index')->with('success', 'Payment method removed successfully.');
    }
}
