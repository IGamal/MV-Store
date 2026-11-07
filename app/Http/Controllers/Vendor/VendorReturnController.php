<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use App\Models\ReturnRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class VendorReturnController extends Controller
{
    /**
     * Display a listing of return requests for vendor's store.
     */
    public function index(Request $request): Response
    {
        $store = $request->user()->store;

        $returns = ReturnRequest::where('store_id', $store->id)
            ->with([
                'user:id,name,email,phone',
                'order:id,order_number,status,currency,total,created_at',
                'items.orderItem.product:id,name,slug,thumbnail,sku',
            ])
            ->latest('requested_at')
            ->get();

        return Inertia::render('vendor/returns/index', [
            'returns' => $returns,
            'store' => $store,
        ]);
    }

    /**
     * Vendor approves a return request.
     */
    public function approve(Request $request, ReturnRequest $returnRequest): RedirectResponse
    {
        $store = $request->user()->store;

        if ($returnRequest->store_id !== $store->id) {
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

        return back()->with('status', 'Return request approved. Customer has been notified with return instructions.');
    }

    /**
     * Vendor rejects a return request.
     */
    public function reject(Request $request, ReturnRequest $returnRequest): RedirectResponse
    {
        $store = $request->user()->store;

        if ($returnRequest->store_id !== $store->id) {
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

        return back()->with('status', 'Return request rejected. Reason has been communicated to the customer.');
    }

    /**
     * Vendor marks return parcel as received.
     */
    public function receive(Request $request, ReturnRequest $returnRequest): RedirectResponse
    {
        $store = $request->user()->store;

        if ($returnRequest->store_id !== $store->id) {
            abort(403);
        }

        if (!in_array($returnRequest->status, [ReturnRequest::STATUS_APPROVED, ReturnRequest::STATUS_IN_TRANSIT])) {
            return back()->with('error', 'Return must be approved or in transit to mark as received.');
        }

        $returnRequest->update([
            'status' => ReturnRequest::STATUS_RECEIVED,
            'received_at' => now(),
        ]);

        return back()->with('status', 'Return package marked as received. Please inspect the items to issue refund.');
    }

    /**
     * Vendor completes return and confirms refund.
     */
    public function complete(Request $request, ReturnRequest $returnRequest): RedirectResponse
    {
        $store = $request->user()->store;

        if ($returnRequest->store_id !== $store->id) {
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

        return back()->with('status', 'Return completed successfully! Refund processed for the customer.');
    }
}
