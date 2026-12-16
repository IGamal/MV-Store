<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\VendorTier;
use App\Models\VendorTierSubscription;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminVendorTierController extends Controller
{
    public function index(Request $request): Response
    {
        $tiers = VendorTier::withCount('stores')->orderBy('price_monthly')->get();
        $recentSubscriptions = VendorTierSubscription::with(['store:id,name,slug', 'tier:id,name,slug'])
            ->latest()
            ->take(15)
            ->get();

        $mrr = VendorTierSubscription::where('status', 'active')
            ->where('ends_at', '>', now())
            ->sum('amount_paid');

        return Inertia::render('admin/tiers/index', [
            'tiers' => $tiers,
            'recentSubscriptions' => $recentSubscriptions,
            'metrics' => [
                'total_tiers' => $tiers->count(),
                'active_subscribers' => $tiers->sum('stores_count'),
                'monthly_recurring_revenue' => $mrr,
            ],
        ]);
    }

    public function show(Request $request, VendorTier $vendorTier): Response
    {
        $vendorTier->loadCount('stores');

        $stores = $vendorTier->stores()
            ->with(['user:id,name,email,phone,avatar'])
            ->withCount('products')
            ->orderByDesc('tier_subscribed_at')
            ->orderByDesc('id')
            ->get();

        $subscriptions = $vendorTier->subscriptions()
            ->with(['store:id,name,slug,logo,user_id', 'store.user:id,name,email'])
            ->latest()
            ->take(100)
            ->get();

        $activeStoresCount = $vendorTier->stores()
            ->where(function ($q) {
                $q->whereNull('tier_expires_at')
                    ->orWhere('tier_expires_at', '>', now());
            })
            ->count();

        $totalRevenue = (float) $vendorTier->subscriptions()->sum('amount_paid');

        $activeMrr = (float) $vendorTier->subscriptions()
            ->where('status', 'active')
            ->where('ends_at', '>', now())
            ->sum('amount_paid');

        return Inertia::render('admin/tiers/show', [
            'tier' => $vendorTier,
            'stores' => $stores,
            'subscriptions' => $subscriptions,
            'stats' => [
                'total_stores' => $vendorTier->stores_count,
                'active_stores' => $activeStoresCount,
                'total_revenue' => $totalRevenue,
                'active_mrr' => $activeMrr,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name_en' => ['required', 'string', 'max:100'],
            'name_ar' => ['required', 'string', 'max:100'],
            'slug' => ['required', 'string', 'max:50', 'unique:vendor_tiers,slug'],
            'price_monthly' => ['required', 'numeric', 'min:0'],
            'price_yearly' => ['required', 'numeric', 'min:0'],
            'commission_rate' => ['required', 'numeric', 'min:0', 'max:100'],
            'max_products' => ['nullable', 'integer', 'min:1'],
            'payout_frequency_days' => ['required', 'integer', 'min:1'],
            'has_verified_badge' => ['boolean'],
            'has_priority_placement' => ['boolean'],
            'has_advanced_analytics' => ['boolean'],
            'badge_color' => ['nullable', 'string', 'max:30'],
        ]);

        VendorTier::create([
            'name' => ['en' => $validated['name_en'], 'ar' => $validated['name_ar']],
            'slug' => $validated['slug'],
            'price_monthly' => $validated['price_monthly'],
            'price_yearly' => $validated['price_yearly'],
            'commission_rate' => $validated['commission_rate'],
            'max_products' => $validated['max_products'] ?? null,
            'payout_frequency_days' => $validated['payout_frequency_days'],
            'has_verified_badge' => $validated['has_verified_badge'] ?? false,
            'has_priority_placement' => $validated['has_priority_placement'] ?? false,
            'has_advanced_analytics' => $validated['has_advanced_analytics'] ?? false,
            'badge_color' => $validated['badge_color'] ?? 'blue',
            'is_active' => true,
        ]);

        return redirect()->back()->with('status', 'Vendor subscription tier created successfully.');
    }

    public function update(Request $request, VendorTier $vendorTier): RedirectResponse
    {
        $validated = $request->validate([
            'name_en' => ['required', 'string', 'max:100'],
            'name_ar' => ['required', 'string', 'max:100'],
            'description_en' => ['nullable', 'string', 'max:1000'],
            'description_ar' => ['nullable', 'string', 'max:1000'],
            'price_monthly' => ['required', 'numeric', 'min:0'],
            'price_yearly' => ['required', 'numeric', 'min:0'],
            'commission_rate' => ['required', 'numeric', 'min:0', 'max:100'],
            'max_products' => ['nullable', 'integer', 'min:1'],
            'payout_frequency_days' => ['required', 'integer', 'min:1'],
            'has_verified_badge' => ['boolean'],
            'has_priority_placement' => ['boolean'],
            'has_advanced_analytics' => ['boolean'],
            'badge_color' => ['nullable', 'string', 'max:30'],
            'is_active' => ['boolean'],
        ]);

        $updateData = [
            'name' => ['en' => $validated['name_en'], 'ar' => $validated['name_ar']],
            'price_monthly' => $validated['price_monthly'],
            'price_yearly' => $validated['price_yearly'],
            'commission_rate' => $validated['commission_rate'],
            'max_products' => $validated['max_products'] ?? null,
            'payout_frequency_days' => $validated['payout_frequency_days'],
            'has_verified_badge' => $validated['has_verified_badge'] ?? false,
            'has_priority_placement' => $validated['has_priority_placement'] ?? false,
            'has_advanced_analytics' => $validated['has_advanced_analytics'] ?? false,
            'badge_color' => $validated['badge_color'] ?? $vendorTier->badge_color ?? 'blue',
            'is_active' => $validated['is_active'] ?? true,
        ];

        if (array_key_exists('description_en', $validated) || array_key_exists('description_ar', $validated)) {
            $existingDesc = is_array($vendorTier->description) ? $vendorTier->description : [];
            $updateData['description'] = [
                'en' => $validated['description_en'] ?? ($existingDesc['en'] ?? ''),
                'ar' => $validated['description_ar'] ?? ($existingDesc['ar'] ?? ''),
            ];
        }

        $vendorTier->update($updateData);

        return redirect()->back()->with('status', 'Vendor tier updated.');
    }

    public function toggleStatus(VendorTier $vendorTier): RedirectResponse
    {
        $vendorTier->update(['is_active' => ! $vendorTier->is_active]);

        return redirect()->back()->with('status', 'Vendor tier status updated.');
    }
}
