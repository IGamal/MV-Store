<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\FlashDeal;
use Inertia\Inertia;
use Inertia\Response;

class FlashDealController extends Controller
{
    /**
     * Display current active flash deals with live countdowns.
     */
    public function index(): Response
    {
        $flashDeals = FlashDeal::with([
            'products' => fn ($q) => $q->where('status', 'published')
                ->with('images:id,product_id,image_path,is_primary', 'store:id,name,slug')
                ->take(12),
        ])
        ->where('is_active', true)
        ->where('ends_at', '>', now())
        ->orderBy('ends_at')
        ->get();

        $fallbackProducts = $flashDeals->isEmpty()
            ? \App\Models\Product::with('images:id,product_id,image_path,is_primary', 'store:id,name,slug')
                ->where('status', 'published')
                ->whereNotNull('compare_at_price')
                ->whereColumn('compare_at_price', '>', 'price')
                ->latest()
                ->take(12)
                ->get()
            : collect();

        return Inertia::render('storefront/flash-deals/index', [
            'flashDeals' => $flashDeals,
            'fallbackProducts' => $fallbackProducts,
        ]);
    }
}
