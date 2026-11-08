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
            'cart_items' => ['required', 'array'],
            'subtotal' => ['required', 'numeric'],
        ]);

        $user = $request->user();

        if ($user) {
            AbandonedCart::updateOrCreate(
                ['user_id' => $user->id, 'recovered_at' => null],
                [
                    'email' => $user->email,
                    'cart_items' => $validated['cart_items'],
                    'subtotal' => $validated['subtotal'],
                    'updated_at' => now(),
                ]
            );
        } elseif (!empty($validated['email'])) {
            AbandonedCart::updateOrCreate(
                ['email' => $validated['email'], 'recovered_at' => null],
                [
                    'cart_items' => $validated['cart_items'],
                    'subtotal' => $validated['subtotal'],
                    'updated_at' => now(),
                ]
            );
        }

        return response()->json(['status' => 'tracked']);
    }
}
