<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Models\LoyaltyTransaction;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class LoyaltyController extends Controller
{
    /**
     * Display loyalty rewards points dashboard.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();

        $transactions = LoyaltyTransaction::where('user_id', $user->id)
            ->latest()
            ->paginate(15);

        return Inertia::render('customer/loyalty/index', [
            'loyalty_points' => (int) ($user->loyalty_points ?? 0),
            'wallet_balance' => (float) ($user->wallet_balance ?? 0),
            'transactions' => $transactions,
        ]);
    }

    /**
     * Convert loyalty points to wallet balance (100 points = $1.00).
     */
    public function redeem(Request $request): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'points' => ['required', 'integer', 'min:100'],
        ]);

        $pointsToRedeem = (int) $validated['points'];

        if ((int) $user->loyalty_points < $pointsToRedeem) {
            return back()->with('error', 'Insufficient loyalty points balance.');
        }

        $dollarAmount = round($pointsToRedeem / 100, 2);

        DB::transaction(function () use ($user, $pointsToRedeem, $dollarAmount) {
            $user->decrement('loyalty_points', $pointsToRedeem);
            $user->increment('wallet_balance', $dollarAmount);

            LoyaltyTransaction::create([
                'user_id' => $user->id,
                'points' => -$pointsToRedeem,
                'type' => 'redeemed_wallet',
                'description' => "Converted {$pointsToRedeem} points into \${$dollarAmount} wallet balance.",
                'created_at' => now(),
            ]);
        });

        return back()->with('success', "Successfully redeemed {$pointsToRedeem} points for \${$dollarAmount} in wallet balance!");
    }
}
