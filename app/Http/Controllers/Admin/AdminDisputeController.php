<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\OrderDispute;
use App\Notifications\VendorAlertNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class AdminDisputeController extends Controller
{
    /**
     * Display a listing of all customer disputes for administrator mediation.
     */
    public function index(Request $request): Response
    {
        $status = $request->query('status', 'all');

        $query = OrderDispute::with([
            'order:id,order_number,total,status,currency',
            'store:id,name,slug,balance,user_id',
            'store.user:id,name,email',
            'user:id,name,email,wallet_balance',
        ]);

        if ($status !== 'all') {
            $query->where('status', $status);
        }

        $disputes = $query->latest()->get();

        return Inertia::render('admin/disputes/index', [
            'disputes' => $disputes,
            'filters' => ['status' => $status],
        ]);
    }

    /**
     * Mediate and resolve an escalated customer dispute.
     */
    public function resolve(Request $request, OrderDispute $dispute): RedirectResponse
    {
        $validated = $request->validate([
            'resolution' => ['required', 'in:refund_customer,reject_dispute,close'],
            'admin_resolution' => ['required', 'string', 'max:1000'],
            'refund_amount' => ['nullable', 'numeric', 'min:0'],
        ]);

        $resolution = $validated['resolution'];
        $customer = $dispute->user;
        $store = $dispute->store;
        $vendor = $store?->user;

        DB::transaction(function () use ($dispute, $resolution, $validated, $customer, $store, $vendor) {
            $status = 'closed';
            $refundAmount = 0.00;

            if ($resolution === 'refund_customer') {
                $status = 'resolved_refund';
                $refundAmount = (float) ($validated['refund_amount'] ?? $dispute->order->total);

                // Credit customer wallet
                $customer->increment('wallet_balance', $refundAmount);

                // If store balance is positive, deduct refund from store balance
                if ($store && (float) $store->balance >= $refundAmount) {
                    $store->decrement('balance', $refundAmount);
                }
            } elseif ($resolution === 'reject_dispute') {
                $status = 'resolved_rejected';
            }

            $dispute->update([
                'status' => $status,
                'admin_resolution' => $validated['admin_resolution'],
                'refund_amount' => $refundAmount > 0 ? $refundAmount : null,
                'resolved_at' => now(),
            ]);

            // Notify store vendor
            if ($vendor) {
                $vendor->notify(new VendorAlertNotification(
                    type: 'dispute_resolved',
                    title: "Dispute #{$dispute->dispute_number} Resolved",
                    message: "Admin resolution: {$validated['admin_resolution']}",
                    url: "/vendor/disputes",
                    meta: ['dispute_id' => $dispute->id, 'status' => $status]
                ));
            }
        });

        return back()->with('success', "Dispute #{$dispute->dispute_number} has been resolved.");
    }
}
