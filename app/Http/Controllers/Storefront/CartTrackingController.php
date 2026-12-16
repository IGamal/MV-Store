<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\AbandonedCart;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CartTrackingController extends Controller
{
    /**
     * Record or update an active cart session for abandoned cart recovery.
     */
    public function track(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['nullable', 'email'],
            'cart_items' => ['present', 'array'],
            'subtotal' => ['required', 'numeric'],
        ]);

        $user = $request->user();

        // If cart items are empty, clear any active abandoned cart record
        if (empty($validated['cart_items'])) {
            if ($user) {
                AbandonedCart::where('user_id', $user->id)
                    ->whereNull('recovered_at')
                    ->delete();
            } elseif (!empty($validated['email'])) {
                AbandonedCart::where('email', $validated['email'])
                    ->whereNull('recovered_at')
                    ->delete();
            }

            return response()->json(['status' => 'cleared']);
        }

        // Only track if we have an authenticated user or a valid email
        if ($user) {
            AbandonedCart::updateOrCreate(
                ['user_id' => $user->id, 'recovered_at' => null],
                [
                    'email' => $user->email,
                    'cart_items' => $validated['cart_items'],
                    'subtotal' => $validated['subtotal'],
                    'reminder_sent_at' => null, // Reset if user actively modified their cart
                    'updated_at' => now(),
                ]
            );
        } elseif (!empty($validated['email'])) {
            AbandonedCart::updateOrCreate(
                ['email' => $validated['email'], 'recovered_at' => null],
                [
                    'cart_items' => $validated['cart_items'],
                    'subtotal' => $validated['subtotal'],
                    'reminder_sent_at' => null,
                    'updated_at' => now(),
                ]
            );
        }

        return response()->json(['status' => 'tracked']);
    }
}
