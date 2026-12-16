<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class CurrencyController extends Controller
{
    public const SUPPORTED_CURRENCIES = [
        'USD' => ['symbol' => '$', 'symbol_ar' => '$', 'rate' => 1.0, 'name' => 'US Dollar', 'name_ar' => 'دولار أمريكي'],
        'SAR' => ['symbol' => 'SAR', 'symbol_ar' => 'ر.س', 'rate' => 3.75, 'name' => 'Saudi Riyal', 'name_ar' => 'ريال سعودي'],
        'AED' => ['symbol' => 'AED', 'symbol_ar' => 'د.إ', 'rate' => 3.67, 'name' => 'UAE Dirham', 'name_ar' => 'درهم إماراتي'],
        'EUR' => ['symbol' => '€', 'symbol_ar' => '€', 'rate' => 0.92, 'name' => 'Euro', 'name_ar' => 'يورو'],
        'EGP' => ['symbol' => 'EGP', 'symbol_ar' => 'ج.م', 'rate' => 48.50, 'name' => 'Egyptian Pound', 'name_ar' => 'جنيه مصري'],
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
