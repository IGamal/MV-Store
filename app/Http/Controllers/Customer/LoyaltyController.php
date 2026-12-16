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
        $isAr = app()->getLocale() === 'ar';
        $user = $request->user();

        $validated = $request->validate([
            'points' => ['required', 'integer', 'min:100'],
        ]);

        $pointsToRedeem = (int) $validated['points'];
        $dollarAmount = round($pointsToRedeem / 100, 2);

        $redeemed = DB::transaction(function () use ($user, $pointsToRedeem, $dollarAmount, $isAr) {
            $lockedUser = \App\Models\User::where('id', $user->id)->lockForUpdate()->first();
            if (! $lockedUser || (int) $lockedUser->loyalty_points < $pointsToRedeem) {
                return false;
            }

            $lockedUser->decrement('loyalty_points', $pointsToRedeem);
            $lockedUser->increment('wallet_balance', $dollarAmount);

            LoyaltyTransaction::create([
                'user_id' => $lockedUser->id,
                'points' => -$pointsToRedeem,
                'type' => 'redeemed_wallet',
                'description' => $isAr
                    ? "تحويل {$pointsToRedeem} نقطة إلى رصيد محفظة بقيمة \${$dollarAmount}."
                    : "Converted {$pointsToRedeem} points into \${$dollarAmount} wallet balance.",
                'created_at' => now(),
            ]);

            return true;
        });

        if (! $redeemed) {
            return back()->with('error', $isAr ? 'رصيد نقاط الولاء غير كافٍ.' : 'Insufficient loyalty points balance.');
        }

        return back()->with('success', $isAr
            ? "تم استبدال {$pointsToRedeem} نقطة بنجاح وإضافة \${$dollarAmount} إلى رصيد المحفظة!"
            : "Successfully redeemed {$pointsToRedeem} points for \${$dollarAmount} in wallet balance!");
    }
}
