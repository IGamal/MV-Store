<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Mail\StoreCommissionUpdatedMail;
use App\Models\AuditLog;
use App\Models\Product;
use App\Models\Store;
use App\Notifications\VendorAlertNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Inertia\Response;

class AdminStoreController extends Controller
{
    public function index(): Response
    {
        $stores = Store::withTrashed()
            ->with('user:id,name,email,phone')
            ->withCount(['products' => fn ($q) => $q->withTrashed()])
            ->latest()
            ->get();

        return Inertia::render('admin/stores/index', [
            'stores' => $stores,
        ]);
    }

    public function show(Store $store): Response
    {
        $store->load([
            'user:id,name,email,phone,created_at',
            'products' => fn ($q) => $q->withTrashed()->with(['category:id,name', 'brand:id,name'])->latest()->take(100),
        ]);

        $store->loadCount([
            'products' => fn ($q) => $q->withTrashed(),
            'orderItems',
            'returnRequests',
        ]);

        $auditLogs = AuditLog::where('entity_type', 'Store')
            ->where('entity_id', $store->id)
            ->latest('created_at')
            ->take(20)
            ->get();

        return Inertia::render('admin/stores/show', [
            'store' => $store,
            'auditLogs' => $auditLogs,
        ]);
    }

    public function updateStatus(Request $request, Store $store): RedirectResponse
    {
        $validated = $request->validate([
            'status' => 'required|in:approved,suspended,blocked,rejected,pending,deleted',
        ]);

        $newStatus = $validated['status'];

        if ($newStatus === 'deleted') {
            $store->products()->get()->each->delete();
            $store->update(['status' => 'deleted']);
            $store->delete();
        } else {
            if ($store->trashed() || $store->status === 'deleted') {
                $store->restore();
                Product::onlyTrashed()->where('store_id', $store->id)->restore();
            }
            $store->update(['status' => $newStatus]);
        }

        $storeName = is_array($store->name) ? ($store->name['en'] ?? reset($store->name)) : (string) $store->name;

        AuditLog::log(
            action: 'Updated Store Status',
            entityType: 'Store',
            entityId: $store->id,
            details: [
                'store_id' => $store->id,
                'store_name' => $storeName,
                'status' => $newStatus,
            ]
        );

        $vendor = $store->user;
        if ($vendor) {
            $vendor->notify(new VendorAlertNotification(
                type: 'store_status_updated',
                title: "Storefront Status: " . ucfirst($newStatus),
                message: "Your storefront '{$storeName}' status is now: " . strtoupper($newStatus) . ".",
                url: '/vendor/stores',
                meta: ['store_id' => $store->id, 'status' => $newStatus]
            ));
        }

        $statusMessages = [
            'approved' => 'Store approved successfully.',
            'suspended' => 'Store suspended successfully.',
            'blocked' => 'Store blocked successfully.',
            'rejected' => 'Store application rejected.',
            'pending' => 'Store returned to pending review.',
            'deleted' => 'Store and its products marked as deleted.',
        ];

        return redirect()->back(status: 303)->with('status', $statusMessages[$newStatus] ?? 'Store status updated.');
    }

    /**
     * Restore a deleted storefront and its soft-deleted products.
     */
    public function restore(Store $store): RedirectResponse
    {
        $store->restore();
        $store->update(['status' => 'pending']);

        // Restore all soft-deleted products that belonged to this store
        Product::onlyTrashed()->where('store_id', $store->id)->restore();

        $storeName = is_array($store->name) ? ($store->name['en'] ?? reset($store->name)) : (string) $store->name;

        AuditLog::log(
            action: 'Restored Store',
            entityType: 'Store',
            entityId: $store->id,
            details: [
                'store_id' => $store->id,
                'store_name' => $storeName,
            ]
        );

        $vendor = $store->user;
        if ($vendor) {
            $vendor->notify(new VendorAlertNotification(
                type: 'store_status_updated',
                title: "Storefront Restored: {$storeName}",
                message: "Your storefront '{$storeName}' and all associated products have been restored by an administrator.",
                url: '/vendor/stores',
                meta: ['store_id' => $store->id, 'status' => 'pending']
            ));
        }

        return redirect()->back(status: 303)->with('status', "Storefront \"{$storeName}\" and all its products were successfully restored.");
    }

    /**
     * Update the platform commission rate for a storefront.
     */
    public function updateCommission(Request $request, Store $store): RedirectResponse
    {
        $validated = $request->validate([
            'commission_rate' => ['required', 'numeric', 'min:0', 'max:100'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $oldCommissionRate = (float) $store->commission_rate;
        $newCommissionRate = round((float) $validated['commission_rate'], 2);
        $note = $validated['note'] ?? null;

        $store->update([
            'commission_rate' => $newCommissionRate,
        ]);

        $storeName = is_array($store->name)
            ? ($store->name['en'] ?? reset($store->name))
            : (string) $store->name;

        // 1. Automatically save action to audit logs
        AuditLog::log(
            action: 'Updated Store Commission',
            entityType: 'Store',
            entityId: $store->id,
            details: [
                'store_id' => $store->id,
                'store_name' => $storeName,
                'old_commission_rate' => $oldCommissionRate,
                'new_commission_rate' => $newCommissionRate,
                'note' => $note,
                'changed_by' => auth()->user()?->name ?? 'Administrator',
            ]
        );

        // 2. In-app alert notification for the vendor
        $vendor = $store->user;
        if ($vendor) {
            $vendor->notify(new VendorAlertNotification(
                type: 'store_commission_updated',
                title: 'Platform Commission Rate Updated',
                message: "The platform commission rate for '{$storeName}' has been adjusted from {$oldCommissionRate}% to {$newCommissionRate}%.",
                url: '/vendor/store',
                meta: [
                    'store_id' => $store->id,
                    'old_commission_rate' => $oldCommissionRate,
                    'new_commission_rate' => $newCommissionRate,
                    'note' => $note,
                ]
            ));
        }

        // 3. Email notification sent to store vendor
        $recipientEmail = $vendor?->email ?? $store->email;
        if ($recipientEmail) {
            Mail::to($recipientEmail)->send(new StoreCommissionUpdatedMail(
                store: $store,
                oldCommissionRate: $oldCommissionRate,
                newCommissionRate: $newCommissionRate,
                note: $note,
                changedBy: auth()->user()?->name ?? 'Administrator'
            ));
        }

        return redirect()->back(status: 303)->with('status', "Platform commission for '{$storeName}' updated to {$newCommissionRate}%. Vendor notified via email and audit log recorded.");
    }
}
