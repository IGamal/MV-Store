<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\VendorPayout;
use App\Notifications\VendorAlertNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class AdminPayoutController extends Controller
{
    /**
     * Display a listing of all vendor payouts for platform administrators.
     */
    public function index(Request $request): Response
    {
        $status = $request->query('status', 'all');

        $query = VendorPayout::with([
            'store:id,user_id,name,slug,balance',
            'store.user:id,name,email,phone',
        ]);

        if ($status !== 'all' && in_array($status, ['pending', 'processing', 'completed', 'rejected'])) {
            $query->where('status', $status);
        }

        $payouts = $query->latest()->get();

        $stats = [
            'totalPaidOut' => (float) VendorPayout::where('status', 'completed')->sum('amount'),
            'pendingAmount' => (float) VendorPayout::where('status', 'pending')->sum('amount'),
            'pendingCount' => VendorPayout::where('status', 'pending')->count(),
            'completedCount' => VendorPayout::where('status', 'completed')->count(),
        ];

        return Inertia::render('admin/payouts/index', [
            'payouts' => $payouts,
            'filters' => [
                'status' => $status,
            ],
            'stats' => $stats,
        ]);
    }

    /**
     * Update payout request status (complete with transaction reference, or reject with refund).
     */
    public function updateStatus(Request $request, VendorPayout $payout): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:processing,completed,rejected'],
            'transaction_reference' => ['nullable', 'string', 'max:100'],
            'admin_notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $newStatus = $validated['status'];
        $store = $payout->store;
        $vendor = $store?->user;
        $amountFormatted = number_format((float) $payout->amount, 2);

        DB::transaction(function () use ($payout, $newStatus, $validated, $store, $vendor, $amountFormatted) {
            if ($newStatus === 'rejected') {
                // If rejected, refund the reserved balance back to the vendor's storefront
                if ($payout->status !== 'rejected') {
                    $store?->increment('balance', $payout->amount);
                }
            }

            $payout->update([
                'status' => $newStatus,
                'transaction_reference' => $validated['transaction_reference'] ?? $payout->transaction_reference,
                'admin_notes' => $validated['admin_notes'] ?? $payout->admin_notes,
                'processed_at' => in_array($newStatus, ['completed', 'rejected']) ? now() : $payout->processed_at,
            ]);

            // Notify the vendor
            if ($vendor) {
                $statusTitle = $newStatus === 'completed'
                    ? "Payout Completed: \${$amountFormatted}"
                    : ($newStatus === 'rejected' ? "Payout Rejected: \${$amountFormatted}" : "Payout Processing");

                $statusMsg = $newStatus === 'completed'
                    ? "Your withdrawal request of \${$amountFormatted} has been successfully transferred (Ref: " . ($payout->transaction_reference ?? 'N/A') . ")."
                    : ($newStatus === 'rejected'
                        ? "Your withdrawal request of \${$amountFormatted} was rejected and funds were refunded back to your store balance. Reason: " . ($validated['admin_notes'] ?? 'Administrative review.')
                        : "Your withdrawal request of \${$amountFormatted} is currently being processed.");

                $vendor->notify(new VendorAlertNotification(
                    type: 'payout_status_updated',
                    title: $statusTitle,
                    message: $statusMsg,
                    url: '/vendor/payouts',
                    meta: [
                        'payout_id' => $payout->id,
                        'status' => $newStatus,
                        'amount' => $payout->amount,
                    ]
                ));
            }
        });

        $message = $newStatus === 'completed'
            ? "Payout #{$payout->id} marked as completed and vendor notified."
            : ($newStatus === 'rejected' ? "Payout #{$payout->id} rejected and \${$amountFormatted} refunded to vendor store balance." : "Payout #{$payout->id} status updated.");

        return back(status: 303)->with('status', $message);
    }
}
