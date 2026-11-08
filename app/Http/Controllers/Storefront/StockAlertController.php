<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\StockAlert;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class StockAlertController extends Controller
{
    /**
     * Subscribe to a "Back in Stock" notification for an out-of-stock product.
     */
    public function store(Request $request, Product $product): RedirectResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
        ]);

        $user = $request->user();

        StockAlert::firstOrCreate(
            [
                'product_id' => $product->id,
                'email' => $validated['email'],
                'is_notified' => false,
            ],
            [
                'user_id' => $user?->id,
            ]
        );

        return back()->with('success', "You'll be notified via email as soon as this item is back in stock!");
    }
}
