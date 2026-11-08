<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Store;
use App\Notifications\VendorAlertNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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

        return Inertia::render('admin/stores/show', [
            'store' => $store,
        ]);
    }

    public function updateStatus(Request $request, Store $store): RedirectResponse
    {
        $validated = $request->validate([
            'status' => 'required|in:approved,suspended,blocked,rejected,pending,deleted',
        ]);

        $newStatus = $validated['status'];

        if ($newStatus === 'deleted') {
            $store->products()->delete();
            $store->update(['status' => 'deleted']);
            $store->delete();
        } else {
            if ($store->trashed() || $store->status === 'deleted') {
                $store->restore();
                Product::onlyTrashed()->where('store_id', $store->id)->restore();
            }
            $store->update(['status' => $newStatus]);
        }

        $vendor = $store->user;
        if ($vendor) {
            $storeName = is_array($store->name) ? ($store->name['en'] ?? reset($store->name)) : (string) $store->name;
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
}
