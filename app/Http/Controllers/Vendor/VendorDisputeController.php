<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use App\Models\OrderDispute;
use App\Notifications\AdminAlertNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class VendorDisputeController extends Controller
{
    /**
     * List all disputes for vendor stores.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();
        $selectedDisputeId = $request->query('dispute');

        $disputes = OrderDispute::with([
            'order:id,order_number,total,status',
            'store:id,name,slug',
            'user:id,name,email',
        ])
        ->whereIn('store_id', $storeIds)
        ->latest()
        ->get();

        return Inertia::render('vendor/disputes/index', [
            'disputes' => $disputes,
            'selectedDisputeId' => $selectedDisputeId ? (int) $selectedDisputeId : null,
        ]);
    }

    /**
     * Show / redirect to specific dispute response view.
     */
    public function show(Request $request, OrderDispute $dispute): RedirectResponse
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        if (!in_array($dispute->store_id, $storeIds)) {
            abort(403, 'Unauthorized dispute action.');
        }

        return redirect()->route('vendor.disputes.index', ['dispute' => $dispute->id]);
    }

    /**
     * Vendor submits a response to the dispute.
     */
    public function reply(Request $request, OrderDispute $dispute): RedirectResponse
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        if (!in_array($dispute->store_id, $storeIds)) {
            abort(403, 'Unauthorized dispute action.');
        }

        $isAr = app()->getLocale() === 'ar';
        if (in_array($dispute->status, ['resolved_refund', 'resolved_rejected', 'closed'], true)) {
            return back()->with('error', $isAr
                ? 'لا يمكن الرد على نزاع تم حله أو إغلاقه بالفعل.'
                : 'Cannot reply to a dispute that has already been resolved or closed.');
        }

        $validated = $request->validate([
            'vendor_reply' => ['required', 'string', 'max:3000'],
        ]);

        $dispute->update([
            'vendor_reply' => $validated['vendor_reply'],
            'vendor_replied_at' => now(),
            'status' => $dispute->status === 'escalated' ? 'escalated' : 'vendor_replied',
        ]);

        return back()->with('success', $isAr
            ? 'تم تسجيل ردك على النزاع بنجاح.'
            : 'Your response to the dispute has been registered.');
    }
}
