<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class CurrencyController extends Controller
{
    public const SUPPORTED_CURRENCIES = [
        'USD' => ['symbol' => '$', 'rate' => 1.0, 'name' => 'US Dollar'],
        'SAR' => ['symbol' => 'SAR', 'rate' => 3.75, 'name' => 'Saudi Riyal'],
        'AED' => ['symbol' => 'AED', 'rate' => 3.67, 'name' => 'UAE Dirham'],
        'EUR' => ['symbol' => '€', 'rate' => 0.92, 'name' => 'Euro'],
        'EGP' => ['symbol' => 'EGP', 'rate' => 48.50, 'name' => 'Egyptian Pound'],
    ];

    /**
     * Switch current storefront currency.
     */
    public function switch(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'currency' => ['required', 'string', 'in:USD,SAR,AED,EUR,EGP'],
        ]);

        session(['currency' => $validated['currency']]);

        return back();
    }
}
