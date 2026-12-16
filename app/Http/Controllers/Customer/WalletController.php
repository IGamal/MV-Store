<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Models\GiftCard;
use App\Models\LoyaltyTransaction;
use App\Models\PaymentMethod;
use App\Services\StripePaymentService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class WalletController extends Controller
{
    public function __construct(
        protected StripePaymentService $stripeService
    ) {}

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

        $paymentMethods = PaymentMethod::where('user_id', $user->id)
            ->orderByDesc('is_default')
            ->get();

        return Inertia::render('customer/wallet/index', [
            'wallet_balance' => (float) ($user->wallet_balance ?? 0),
            'loyalty_points' => (int) ($user->loyalty_points ?? 0),
            'loyalty_transactions' => $loyaltyTransactions,
            'payment_methods' => $paymentMethods,
        ]);
    }

    /**
     * Top-up wallet balance directly or via Stripe Hosted Checkout.
     */
    public function topup(Request $request): RedirectResponse|\Symfony\Component\HttpFoundation\Response
    {
        $isAr = app()->getLocale() === 'ar';
        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:5', 'max:5000'],
            'payment_method' => ['nullable', 'string', 'max:50'],
        ]);

        $user = $request->user();
        $paymentMethod = $validated['payment_method'] ?? 'credit_card';

        // Process with Stripe Hosted Checkout for Card or Apple Pay
        if (in_array($paymentMethod, ['credit_card', 'apple_pay'])) {
            if (!$this->stripeService->isConfigured()) {
                return back()->with('error', $isAr
                    ? 'بوابة الدفع Stripe غير مهيأة بعد. يرجى ضبط STRIPE_KEY و STRIPE_SECRET في ملف .env.'
                    : 'Stripe payment gateway is not yet configured. Please configure your STRIPE_KEY and STRIPE_SECRET in your .env file.');
            }

            try {
                $session = $this->stripeService->createWalletTopupSession(
                    $user,
                    (float) $validated['amount'],
                    session('currency', 'USD')
                );

                return Inertia::location($session->url);
            } catch (\Exception $e) {
                \Illuminate\Support\Facades\Log::error('Stripe Wallet Top-Up Session Error: ' . $e->getMessage());
                return back()->with('error', ($isAr ? 'فشل الاتصال بـ Stripe: ' : 'Failed to connect to Stripe: ') . $e->getMessage());
            }
        }

        // Fallback for mock/sandbox alternative gateways
        $user->increment('wallet_balance', $validated['amount']);

        $methodLabel = match($paymentMethod) {
            'paypal' => 'PayPal',
            'saved_card' => $isAr ? 'البطاقة المحفوظة' : 'Saved Card',
            default => $isAr ? 'وسيلة الدفع' : 'Payment Method',
        };

        return back()->with('success', $isAr
            ? "تم تأكيد الدفع! تمت إضافة \${$validated['amount']} إلى رصيد محفظتك عبر {$methodLabel}."
            : "Payment authorized! Added \${$validated['amount']} to your wallet balance via {$methodLabel}.");
    }

    /**
     * Handle return from Stripe Hosted Checkout for Wallet Top-Up.
     */
    public function stripeSuccess(Request $request): RedirectResponse
    {
        $isAr = app()->getLocale() === 'ar';
        $sessionId = $request->query('session_id');

        if (empty($sessionId)) {
            return redirect()->route('wallet.index');
        }

        try {
            $credited = $this->stripeService->handleWalletTopupSuccess($sessionId);

            if ($credited > 0) {
                return redirect()->route('wallet.index')
                    ->with('success', $isAr
                        ? "تم تأكيد الدفع! تم شحن \${$credited} في رصيد محفظتك بنجاح."
                        : "Payment authorized! Successfully credited \${$credited} to your wallet balance.");
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Stripe Wallet Topup Success Error: ' . $e->getMessage());
        }

        return redirect()->route('wallet.index')
            ->with('info', $isAr ? 'جاري التحقق من عملية الدفع عبر Stripe.' : 'Your payment is being verified by Stripe.');
    }

    /**
     * Redeem a digital gift card into customer wallet balance.
     */
    public function redeemGiftCard(Request $request): RedirectResponse
    {
        $isAr = app()->getLocale() === 'ar';
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:50'],
        ]);

        $user = $request->user();
        $code = strtoupper(trim($validated['code']));

        $redeemedAmount = DB::transaction(function () use ($code, $user) {
            $giftCard = GiftCard::where('code', $code)
                ->where('is_active', true)
                ->where('current_balance', '>', 0)
                ->where(function ($q) {
                    $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
                })
                ->lockForUpdate()
                ->first();

            if (! $giftCard) {
                return null;
            }

            $amount = (float) $giftCard->current_balance;

            $giftCard->update([
                'current_balance' => 0.00,
                'is_active' => false,
            ]);

            $user->increment('wallet_balance', $amount);

            return $amount;
        });

        if ($redeemedAmount === null) {
            return back()->with('error', $isAr
                ? 'كود بطاقة الهدية غير صالح أو منتهي الصلاحية أو مستخدم بالفعل.'
                : 'Invalid, expired, or fully redeemed gift card code.');
        }

        return back()->with('success', $isAr
            ? "تم استرداد بطاقة الهدية بنجاح! تمت إضافة \${$redeemedAmount} إلى محفظتك."
            : "Gift Card redeemed successfully! \${$redeemedAmount} credited to your wallet.");
    }
}
