<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use App\Models\VendorPayout;
use App\Notifications\AdminAlertNotification;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class VendorPayoutController extends Controller
{
    /**
     * Display a listing of vendor payouts and withdrawal requests.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id');
        $activeStore = $user->store ?? $user->stores()->first();

        $payouts = VendorPayout::whereIn('store_id', $storeIds)
            ->with('store:id,name,slug,balance')
            ->latest()
            ->get();

        $totalWithdrawn = VendorPayout::whereIn('store_id', $storeIds)
            ->where('status', 'completed')
            ->sum('amount');

        $pendingPayouts = VendorPayout::whereIn('store_id', $storeIds)
            ->where('status', 'pending')
            ->sum('amount');

        return Inertia::render('vendor/payouts/index', [
            'payouts' => $payouts,
            'stores' => $user->stores()->get(['id', 'name', 'slug', 'balance']),
            'activeStore' => $activeStore,
            'stats' => [
                'availableBalance' => (float) ($activeStore?->balance ?? 0),
                'totalWithdrawn' => (float) $totalWithdrawn,
                'pendingPayouts' => (float) $pendingPayouts,
            ],
        ]);
    }

    /**
     * Submit a new withdrawal/payout request.
     */
    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        $validated = $request->validate([
            'store_id' => ['required', 'integer', 'in:' . implode(',', $storeIds)],
            'amount' => ['required', 'numeric', 'min:10'],
            'payment_method' => ['required', 'string', 'in:bank_transfer,paypal,crypto_usdt,wise'],
            'payout_details' => ['required', 'array'],
            'payout_details.account_name' => ['required', 'string', 'max:150'],
            'payout_details.account_number_or_iban' => ['required', 'string', 'max:100'],
            'payout_details.bank_name_or_platform' => ['nullable', 'string', 'max:150'],
            'payout_details.swift_or_routing' => ['nullable', 'string', 'max:50'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $store = $user->stores()->where('id', $validated['store_id'])->firstOrFail();

        if ((float) $store->balance < (float) $validated['amount']) {
            throw ValidationException::withMessages([
                'amount' => "Insufficient store balance. Your available balance is $" . number_format((float) $store->balance, 2) . ".",
            ]);
        }

        DB::transaction(function () use ($store, $validated, $user) {
            // Atomically deduct balance
            $store->decrement('balance', $validated['amount']);

            // Create payout record
            $payout = VendorPayout::create([
                'store_id' => $store->id,
                'amount' => $validated['amount'],
                'payment_method' => $validated['payment_method'],
                'payout_details' => $validated['payout_details'],
                'status' => 'pending',
                'notes' => $validated['notes'] ?? null,
            ]);

            // Notify administrators
            $admins = User::where('role', User::ROLE_ADMIN)->get();
            $storeName = is_array($store->name) ? ($store->name['en'] ?? reset($store->name)) : (string) $store->name;
            $amountFormatted = number_format((float) $validated['amount'], 2);

            foreach ($admins as $admin) {
                $admin->notify(new AdminAlertNotification(
                    type: 'vendor_payout_requested',
                    title: "New Payout Request: \${$amountFormatted}",
                    message: "Vendor {$user->name} requested a withdrawal of \${$amountFormatted} for storefront '{$storeName}'.",
                    url: '/admin/payouts',
                    meta: [
                        'payout_id' => $payout->id,
                        'store_id' => $store->id,
                        'amount' => $validated['amount'],
                    ]
                ));
            }
        });

        return back()->with('status', 'Payout request submitted successfully! Your funds are reserved pending administrator processing.');
    }
}
