<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Models\GiftCard;
use App\Models\LoyaltyTransaction;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class WalletController extends Controller
{
    /**
     * Display customer wallet dashboard with gift card redemption & points.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();

        $loyaltyTransactions = LoyaltyTransaction::where('user_id', $user->id)
            ->latest()
            ->take(20)
            ->get();

        return Inertia::render('customer/wallet/index', [
            'wallet_balance' => (float) ($user->wallet_balance ?? 0),
            'loyalty_points' => (int) ($user->loyalty_points ?? 0),
            'loyalty_transactions' => $loyaltyTransactions,
        ]);
    }

    /**
     * Top-up wallet balance directly.
     */
    public function topup(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:5', 'max:5000'],
        ]);

        $user = $request->user();
        $user->increment('wallet_balance', $validated['amount']);

        return back()->with('success', "Added \${$validated['amount']} to your wallet balance.");
    }

    /**
     * Redeem a digital gift card into customer wallet balance.
     */
    public function redeemGiftCard(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:50'],
        ]);

        $user = $request->user();
        $code = strtoupper(trim($validated['code']));

        $giftCard = GiftCard::where('code', $code)
            ->where('is_active', true)
            ->where('current_balance', '>', 0)
            ->where(function ($q) {
                $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
            })
            ->first();

        if (!$giftCard) {
            return back()->with('error', 'Invalid, expired, or fully redeemed gift card code.');
        }

        $amount = (float) $giftCard->current_balance;

        DB::transaction(function () use ($giftCard, $user, $amount) {
            $giftCard->update([
                'current_balance' => 0.00,
                'is_active' => false,
            ]);

            $user->increment('wallet_balance', $amount);
        });

        return back()->with('success', "Gift Card redeemed successfully! \${$amount} credited to your wallet.");
    }
}
