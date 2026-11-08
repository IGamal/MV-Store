<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderDispute;
use App\Notifications\AdminAlertNotification;
use App\Notifications\VendorAlertNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class CustomerDisputeController extends Controller
{
    /**
     * File a new order dispute against a vendor store.
     */
    public function store(Request $request, Order $order): RedirectResponse
    {
        $user = $request->user();

        if ($order->user_id !== $user->id) {
            abort(403, 'Unauthorized order dispute request.');
        }

        $validated = $request->validate([
            'store_id' => ['required', 'exists:stores,id'],
            'reason' => ['required', 'string', 'max:100'],
            'description' => ['required', 'string', 'max:3000'],
            'evidence_images' => ['nullable', 'array'],
            'evidence_images.*' => ['string'],
        ]);

        $disputeNumber = 'DSP-' . date('Ymd') . '-' . strtoupper(Str::random(5));

        $dispute = OrderDispute::create([
            'dispute_number' => $disputeNumber,
            'order_id' => $order->id,
            'store_id' => $validated['store_id'],
            'user_id' => $user->id,
            'reason' => $validated['reason'],
            'description' => $validated['description'],
            'evidence_images' => $validated['evidence_images'] ?? [],
            'status' => 'open',
        ]);

        // Notify store vendor
        $store = $dispute->store;
        $vendor = $store?->user;
        if ($vendor) {
            $vendor->notify(new VendorAlertNotification(
                type: 'order_dispute_opened',
                title: "Dispute Opened: #{$disputeNumber}",
                message: "Customer {$user->name} opened a dispute for Order #{$order->order_number}: {$validated['reason']}.",
                url: "/vendor/disputes/{$dispute->id}",
                meta: ['dispute_id' => $dispute->id, 'order_id' => $order->id]
            ));
        }

        return back()->with('success', "Dispute #{$disputeNumber} has been logged. The vendor has been notified to respond.");
    }

    /**
     * Escalate an existing dispute to platform administrators.
     */
    public function escalate(Request $request, OrderDispute $dispute): RedirectResponse
    {
        $user = $request->user();

        if ($dispute->user_id !== $user->id) {
            abort(403, 'Unauthorized.');
        }

        $dispute->update([
            'status' => 'escalated',
        ]);

        // Notify all platform admins
        $admins = \App\Models\User::where('role', 'admin')->get();
        foreach ($admins as $admin) {
            $admin->notify(new AdminAlertNotification(
                type: 'dispute_escalated',
                title: "Dispute Escalated: #{$dispute->dispute_number}",
                message: "Dispute for Order #{$dispute->order->order_number} has been escalated for administrator mediation.",
                url: "/admin/disputes/{$dispute->id}",
                meta: ['dispute_id' => $dispute->id]
            ));
        }

        return back()->with('success', "Dispute #{$dispute->dispute_number} has been escalated to administration for mediation.");
    }
}
