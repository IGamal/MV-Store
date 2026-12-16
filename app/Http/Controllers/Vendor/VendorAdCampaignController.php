<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use App\Models\AdCampaign;
use App\Models\Product;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class VendorAdCampaignController extends Controller
{
    /**
     * Display all ad campaigns for the vendor.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id');

        $campaigns = AdCampaign::with(['product:id,name,slug,price,thumbnail', 'store:id,name,slug'])
            ->whereIn('store_id', $storeIds)
            ->latest()
            ->paginate(15);

        $allCampaigns = AdCampaign::whereIn('store_id', $storeIds)->get();
        $totalImpressions = $allCampaigns->sum('impressions');
        $totalClicks = $allCampaigns->sum('clicks');
        $totalSpend = $allCampaigns->sum('spent_amount');
        $avgCtr = $totalImpressions > 0 ? round(($totalClicks / $totalImpressions) * 100, 2) : 0.0;

        $products = Product::whereIn('store_id', $storeIds)
            ->where('status', 'published')
            ->get(['id', 'store_id', 'name', 'price', 'thumbnail']);

        return Inertia::render('vendor/ads/index', [
            'campaigns' => $campaigns,
            'products' => $products,
            'stores' => $user->stores()->get(['id', 'name', 'slug', 'balance']),
            'metrics' => [
                'total_impressions' => $totalImpressions,
                'total_clicks' => $totalClicks,
                'total_spend' => $totalSpend,
                'avg_ctr' => $avgCtr,
                'active_campaigns_count' => $allCampaigns->where('status', 'active')->count(),
            ],
        ]);
    }

    /**
     * Create a new ad campaign.
     */
    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        $validated = $request->validate([
            'store_id' => ['required', 'integer', 'in:' . implode(',', $storeIds)],
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'campaign_name' => ['required', 'string', 'max:150'],
            'placement' => ['nullable', 'string', 'in:all,search,category,home'],
            'daily_budget' => ['required', 'numeric', 'min:1', 'max:1000'],
            'total_budget' => ['required', 'numeric', 'min:5', 'max:10000'],
            'cpc_bid' => ['required', 'numeric', 'min:0.10', 'max:20.00'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
        ]);

        $product = Product::findOrFail($validated['product_id']);
        if (! in_array((int) $product->store_id, $storeIds, true)) {
            abort(403, 'Unauthorized store product.');
        }

        AdCampaign::create([
            'store_id' => $validated['store_id'],
            'product_id' => $product->id,
            'campaign_name' => $validated['campaign_name'],
            'placement' => $validated['placement'] ?? 'all',
            'daily_budget' => $validated['daily_budget'],
            'total_budget' => $validated['total_budget'],
            'cpc_bid' => $validated['cpc_bid'],
            'status' => 'active',
            'starts_at' => $validated['starts_at'] ?? now(),
            'ends_at' => $validated['ends_at'] ?? null,
        ]);

        return redirect()->back()->with('status', 'Promoted Ad Campaign created and launched successfully!');
    }

    /**
     * Toggle campaign active/paused status.
     */
    public function toggleStatus(Request $request, AdCampaign $adCampaign): RedirectResponse
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        if (! in_array((int) $adCampaign->store_id, $storeIds, true)) {
            abort(403);
        }

        $newStatus = $adCampaign->status === 'active' ? 'paused' : 'active';
        $adCampaign->update(['status' => $newStatus]);

        return redirect()->back()->with('status', "Ad Campaign status set to {$newStatus}.");
    }

    /**
     * Delete campaign.
     */
    public function destroy(Request $request, AdCampaign $adCampaign): RedirectResponse
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        if (! in_array((int) $adCampaign->store_id, $storeIds, true)) {
            abort(403);
        }

        $adCampaign->delete();

        return redirect()->back()->with('status', 'Ad Campaign deleted successfully.');
    }
}
