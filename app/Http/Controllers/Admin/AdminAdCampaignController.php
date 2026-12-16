<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdCampaign;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminAdCampaignController extends Controller
{
    public function index(Request $request): Response
    {
        $campaigns = AdCampaign::with(['store:id,name,slug', 'product:id,name,slug,price,thumbnail'])
            ->latest()
            ->paginate(20);

        $all = AdCampaign::all();
        $totalRevenue = $all->sum('spent_amount');
        $totalClicks = $all->sum('clicks');
        $totalImpressions = $all->sum('impressions');

        return Inertia::render('admin/ads/index', [
            'campaigns' => $campaigns,
            'metrics' => [
                'total_ad_revenue' => $totalRevenue,
                'total_clicks' => $totalClicks,
                'total_impressions' => $totalImpressions,
                'active_campaigns' => $all->where('status', 'active')->count(),
            ],
        ]);
    }

    public function toggleStatus(AdCampaign $adCampaign): RedirectResponse
    {
        $newStatus = $adCampaign->status === 'active' ? 'paused' : 'active';
        $adCampaign->update(['status' => $newStatus]);

        return redirect()->back()->with('status', "Ad Campaign status set to {$newStatus}.");
    }

    public function destroy(AdCampaign $adCampaign): RedirectResponse
    {
        $adCampaign->delete();

        return redirect()->back()->with('status', 'Ad Campaign deleted.');
    }
}
