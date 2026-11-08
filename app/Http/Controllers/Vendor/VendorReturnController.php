<?php

namespace App\Http\Controllers\Vendor;

use App\Events\ReturnRequestStatusUpdated;
use App\Http\Controllers\Controller;
use App\Models\ReturnRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class VendorReturnController extends Controller
{
    /**
     * Display a listing of return requests for vendor's stores.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id');

        $returns = ReturnRequest::whereIn('store_id', $storeIds)
            ->with([
                'user:id,name,email,phone',
                'store:id,name,slug',
                'order:id,order_number,status,currency,total,created_at',
                'items.orderItem.product:id,name,slug,thumbnail,sku',
            ])
            ->latest('requested_at')
            ->get();

        return Inertia::render('vendor/returns/index', [
            'returns' => $returns,
            'stores' => $user->stores()->get(['id', 'name', 'slug']),
            'store' => $user->store,
        ]);
    }

    /**
     * Display details of a specific return request for the vendor.
     */
    public function show(Request $request, string $returnNumber): Response
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        $returnRequest = ReturnRequest::with([
            'user:id,name,email,phone',
            'store:id,name,slug,email,phone',
            'order:id,order_number,status,currency,total,subtotal,shipping_fee,discount,created_at,shipping_address',
            'items.orderItem.product:id,name,slug,thumbnail,sku,price',
        ])
        ->where('return_number', $returnNumber)
        ->whereIn('store_id', $storeIds)
        ->firstOrFail();

        return Inertia::render('vendor/returns/show', [
            'returnRequest' => $returnRequest,
        ]);
    }

    /**
     * Vendor approves a return request.
     */
    public function approve(Request $request, ReturnRequest $returnRequest): RedirectResponse
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        if (! in_array((int) $returnRequest->store_id, $storeIds, true)) {
            abort(403);
        }

        if ($returnRequest->status !== ReturnRequest::STATUS_PENDING) {
            return back()->with('error', 'Only pending return requests can be approved.');
        }

        $validated = $request->validate([
            'vendor_notes' => 'nullable|string|max:1000',
        ]);

        $returnRequest->update([
            'status' => ReturnRequest::STATUS_APPROVED,
            'reviewed_at' => now(),
            'vendor_notes' => $validated['vendor_notes'] ?? 'Return request approved. Please ship the item back to our return warehouse address.',
        ]);

        ReturnRequestStatusUpdated::dispatch($returnRequest, ReturnRequest::STATUS_APPROVED, $returnRequest->vendor_notes);

        return back()->with('status', 'Return request approved. Customer has been notified with return instructions.');
    }

    /**
     * Vendor rejects a return request.
     */
    public function reject(Request $request, ReturnRequest $returnRequest): RedirectResponse
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        if (! in_array((int) $returnRequest->store_id, $storeIds, true)) {
            abort(403);
        }

        if ($returnRequest->status !== ReturnRequest::STATUS_PENDING) {
            return back()->with('error', 'Only pending return requests can be rejected.');
        }

        $validated = $request->validate([
            'vendor_notes' => 'required|string|max:1000',
        ]);

        $returnRequest->update([
            'status' => ReturnRequest::STATUS_REJECTED,
            'reviewed_at' => now(),
            'vendor_notes' => $validated['vendor_notes'],
        ]);

        ReturnRequestStatusUpdated::dispatch($returnRequest, ReturnRequest::STATUS_REJECTED, $returnRequest->vendor_notes);

        return back()->with('status', 'Return request rejected. Reason has been communicated to the customer.');
    }

    /**
     * Vendor marks return parcel as received.
     */
    public function receive(Request $request, ReturnRequest $returnRequest): RedirectResponse
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        if (! in_array((int) $returnRequest->store_id, $storeIds, true)) {
            abort(403);
        }

        if (! in_array($returnRequest->status, [ReturnRequest::STATUS_APPROVED, ReturnRequest::STATUS_IN_TRANSIT])) {
            return back()->with('error', 'Return must be approved or in transit to mark as received.');
        }

        $returnRequest->update([
            'status' => ReturnRequest::STATUS_RECEIVED,
            'received_at' => now(),
        ]);

        ReturnRequestStatusUpdated::dispatch($returnRequest, ReturnRequest::STATUS_RECEIVED);

        return back()->with('status', 'Return package marked as received. Please inspect the items to issue refund.');
    }

    /**
     * Vendor completes return and confirms refund.
     */
    public function complete(Request $request, ReturnRequest $returnRequest): RedirectResponse
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        if (! in_array((int) $returnRequest->store_id, $storeIds, true)) {
            abort(403);
        }

        if ($returnRequest->status !== ReturnRequest::STATUS_RECEIVED) {
            return back()->with('error', 'Items must be marked as received before completing the return.');
        }

        $validated = $request->validate([
            'vendor_notes' => 'nullable|string|max:1000',
        ]);

        $returnRequest->update([
            'status' => ReturnRequest::STATUS_COMPLETED,
            'completed_at' => now(),
            'vendor_notes' => $validated['vendor_notes'] ?? $returnRequest->vendor_notes,
        ]);

        // Update fulfillment status of the returned items
        foreach ($returnRequest->items as $item) {
            $item->orderItem?->update([
                'fulfillment_status' => 'refunded',
            ]);
        }

        // Credit the customer's wallet balance with the refunded amount
        $returnRequest->user?->increment('wallet_balance', $returnRequest->refund_amount);

        ReturnRequestStatusUpdated::dispatch($returnRequest, ReturnRequest::STATUS_COMPLETED, $returnRequest->vendor_notes);

        return back()->with('status', 'Return completed successfully! Refund processed for the customer.');
    }
}
