<?php

namespace App\Http\Controllers\CustomerService;

use App\Http\Controllers\Controller;
use App\Models\OrderDispute;
use App\Notifications\VendorAlertNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class CSDisputeController extends Controller
{
    /**
     * Display a listing of all customer disputes for customer service mediation.
     */
    public function index(Request $request): Response
    {
        $status = $request->query('status', 'all');
        $selectedDisputeId = $request->query('dispute');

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

        // If a specific dispute ID is requested (e.g. from notification) but not present in current filtered list, load it
        if ($selectedDisputeId && !$disputes->contains('id', (int) $selectedDisputeId)) {
            $specificDispute = OrderDispute::with([
                'order:id,order_number,total,status,currency',
                'store:id,name,slug,balance,user_id',
                'store.user:id,name,email',
                'user:id,name,email,wallet_balance',
            ])->find($selectedDisputeId);

            if ($specificDispute) {
                $disputes->prepend($specificDispute);
            }
        }

        return Inertia::render('cs/disputes/index', [
            'disputes' => $disputes,
            'filters' => ['status' => $status],
            'selectedDisputeId' => $selectedDisputeId ? (int) $selectedDisputeId : null,
        ]);
    }

    /**
     * Show / redirect to specific dispute mediation view.
     */
    public function show(OrderDispute $dispute): RedirectResponse
    {
        return redirect()->route('cs.disputes.index', ['dispute' => $dispute->id]);
    }

    /**
     * Mediate and resolve an escalated customer dispute as customer service.
     */
    public function resolve(Request $request, OrderDispute $dispute): RedirectResponse
    {
        $isAr = app()->getLocale() === 'ar';

        if (in_array($dispute->status, ['resolved_refund', 'resolved_rejected', 'closed'], true)) {
            return back()->with('error', $isAr
                ? "النزاع #{$dispute->dispute_number} مغلق ومحلول بالفعل."
                : "Dispute #{$dispute->dispute_number} has already been resolved.");
        }

        $validated = $request->validate([
            'resolution' => ['required', 'in:refund_customer,reject_dispute,close'],
            'admin_resolution' => ['required', 'string', 'max:1000'],
            'refund_amount' => ['nullable', 'numeric', 'min:0'],
        ]);

        $resolution = $validated['resolution'];
        $customer = $dispute->user;
        $store = $dispute->store;
        $vendor = $store?->user;

        $alreadyResolved = DB::transaction(function () use ($dispute, $resolution, $validated, $customer, $store, $vendor) {
            $lockedDispute = OrderDispute::where('id', $dispute->id)->lockForUpdate()->first();
            if (! $lockedDispute || in_array($lockedDispute->status, ['resolved_refund', 'resolved_rejected', 'closed'], true)) {
                return true;
            }

            $status = 'closed';
            $refundAmount = 0.00;

            if ($resolution === 'refund_customer') {
                $status = 'resolved_refund';
                $refundAmount = min((float) $dispute->order->total, (float) ($validated['refund_amount'] ?? $dispute->order->total));

                // Credit customer wallet
                $customer->increment('wallet_balance', $refundAmount);

                // If store balance is positive, deduct refund from store balance
                if ($store && (float) $store->balance >= $refundAmount) {
                    $store->decrement('balance', $refundAmount);
                }
            } elseif ($resolution === 'reject_dispute') {
                $status = 'resolved_rejected';
            }

            $agentName = auth()->user()->name;
            $resolutionText = "[Resolved by CS Agent: {$agentName}]\n" . $validated['admin_resolution'];

            $lockedDispute->update([
                'status' => $status,
                'admin_resolution' => $resolutionText,
                'refund_amount' => $refundAmount > 0 ? $refundAmount : null,
                'resolved_at' => now(),
            ]);

            // Notify store vendor
            if ($vendor) {
                $vendor->notify(new VendorAlertNotification(
                    type: 'dispute_resolved',
                    title: "Dispute #{$dispute->dispute_number} Resolved",
                    message: "Customer Service resolution: {$validated['admin_resolution']}",
                    url: "/vendor/disputes",
                    meta: ['dispute_id' => $dispute->id, 'status' => $status]
                ));
            }

            return false;
        });

        if ($alreadyResolved) {
            return back()->with('error', $isAr
                ? "النزاع #{$dispute->dispute_number} محلول بالفعل."
                : "Dispute #{$dispute->dispute_number} has already been resolved.");
        }

        return back()->with('success', $isAr
            ? "تم حل النزاع #{$dispute->dispute_number} بنجاح."
            : "Dispute #{$dispute->dispute_number} has been resolved.");
    }
}
