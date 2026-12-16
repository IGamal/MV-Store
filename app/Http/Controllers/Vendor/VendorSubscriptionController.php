<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use App\Models\Store;
use App\Models\VendorTier;
use App\Models\VendorTierSubscription;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class VendorSubscriptionController extends Controller
{
    /**
     * Display subscription plans, current plan, and billing history.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $store = $user->store ?? $user->stores()->first();

        $tiers = VendorTier::where('is_active', true)->orderBy('price_monthly')->get();
        $currentTier = $store?->tier;

        $history = $store
            ? VendorTierSubscription::with('tier')
                ->where('store_id', $store->id)
                ->latest()
                ->take(10)
                ->get()
            : [];

        return Inertia::render('vendor/subscription/index', [
            'store' => $store,
            'tiers' => $tiers,
            'currentTier' => $currentTier,
            'history' => $history,
        ]);
    }

    /**
     * Subscribe or upgrade to a vendor membership tier.
     */
    public function subscribe(Request $request): RedirectResponse
    {
        $isAr = app()->getLocale() === 'ar';
        $user = $request->user();
        $store = $user->store ?? $user->stores()->firstOrFail();

        $validated = $request->validate([
            'vendor_tier_id' => ['required', 'exists:vendor_tiers,id'],
            'billing_cycle' => ['required', 'in:monthly,yearly'],
            'payment_method' => ['required', 'in:store_balance,card,wallet'],
        ]);

        $tier = VendorTier::findOrFail($validated['vendor_tier_id']);
        $amount = $validated['billing_cycle'] === 'yearly'
            ? (float) $tier->price_yearly
            : (float) $tier->price_monthly;

        $paymentError = \Illuminate\Support\Facades\DB::transaction(function () use ($validated, $amount, $store, $user, $tier, $isAr) {
            if ($amount > 0) {
                if ($validated['payment_method'] === 'store_balance') {
                    $lockedStore = Store::where('id', $store->id)->lockForUpdate()->first();
                    if (! $lockedStore || (float) $lockedStore->balance < $amount) {
                        $bal = number_format((float) ($lockedStore->balance ?? 0), 2);
                        $reqAmt = number_format($amount, 2);
                        return $isAr
                            ? "رصيد المتجر غير كافٍ (\${$bal}) لهذه الخطة (\${$reqAmt})."
                            : "Insufficient store balance (\${$bal}) for this plan (\${$reqAmt}).";
                    }
                    $lockedStore->decrement('balance', $amount);
                } elseif ($validated['payment_method'] === 'wallet') {
                    $lockedUser = \App\Models\User::where('id', $user->id)->lockForUpdate()->first();
                    if (! $lockedUser || (float) $lockedUser->wallet_balance < $amount) {
                        $bal = number_format((float) ($lockedUser->wallet_balance ?? 0), 2);
                        $reqAmt = number_format($amount, 2);
                        return $isAr
                            ? "رصيد المحفظة غير كافٍ (\${$bal}) لهذه الخطة (\${$reqAmt})."
                            : "Insufficient wallet balance (\${$bal}) for this plan (\${$reqAmt}).";
                    }
                    $lockedUser->decrement('wallet_balance', $amount);
                } elseif ($validated['payment_method'] === 'card') {
                    return $isAr
                        ? 'الدفع المباشر بالبطاقة للاشتراكات يتطلب إعداده عبر Stripe. يرجى استخدام رصيد المتجر أو المحفظة.'
                        : 'Direct card billing for vendor subscriptions is not configured yet. Please pay via store balance or wallet.';
                }
            }

            $durationMonths = $validated['billing_cycle'] === 'yearly' ? 12 : 1;
            $startsAt = now();
            $endsAt = now()->addMonths($durationMonths);

            // Update Store
            $store->update([
                'vendor_tier_id' => $tier->id,
                'tier_subscribed_at' => $startsAt,
                'tier_expires_at' => $endsAt,
                'is_verified' => $tier->has_verified_badge,
            ]);

            // Record Subscription Log
            VendorTierSubscription::create([
                'store_id' => $store->id,
                'vendor_tier_id' => $tier->id,
                'amount_paid' => $amount,
                'billing_cycle' => $validated['billing_cycle'],
                'payment_method' => $validated['payment_method'],
                'status' => 'active',
                'starts_at' => $startsAt,
                'ends_at' => $endsAt,
            ]);

            return null;
        });

        if ($paymentError !== null) {
            return redirect()->back()->withErrors(['payment_method' => $paymentError]);
        }

        $tierName = is_array($tier->name)
            ? ($isAr ? ($tier->name['ar'] ?? $tier->name['en'] ?? '') : ($tier->name['en'] ?? reset($tier->name)))
            : $tier->name;

        return redirect()->back()->with('status', $isAr
            ? "تهانينا! تمت الترقية بنجاح إلى باقة {$tierName}."
            : "Congratulations! Successfully upgraded to {$tierName}.");
    }
}
