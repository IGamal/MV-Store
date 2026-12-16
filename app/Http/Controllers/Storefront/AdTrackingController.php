<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\AdCampaign;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class AdTrackingController extends Controller
{
    /**
     * Record an ad click event and redirect to the target product page.
     */
    public function trackClick(Request $request, AdCampaign $adCampaign): RedirectResponse
    {
        $adCampaign->recordClick($request->user()?->id, $request->ip());

        $product = $adCampaign->product;
        if (! $product) {
            return redirect()->route('home');
        }

        return redirect()->route('products.show', $product->slug);
    }
}
