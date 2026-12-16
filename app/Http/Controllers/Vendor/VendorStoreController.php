<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use App\Models\OrderItem;
use App\Models\Store;
use App\Services\AdminNotificationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class VendorStoreController extends Controller
{
    /**
     * Display a listing of vendor's storefronts.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $stores = $user->stores()
            ->withCount('products')
            ->latest()
            ->get();

        return Inertia::render('vendor/store/index', [
            'stores' => $stores,
            'store' => $stores->first(),
        ]);
    }

    /**
     * Store a newly created storefront for this vendor.
     */
    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name_en' => 'required|string|max:255',
            'name_ar' => 'nullable|string|max:255',
            'slug' => 'nullable|string|max:255|unique:stores,slug',
            'description_en' => 'nullable|string',
            'description_ar' => 'nullable|string',
            'email' => 'nullable|email|max:255',
            'phone' => 'nullable|string|max:50',
            'address' => 'nullable|string',
            'flat_shipping_rate' => 'nullable|numeric|min:0',
            'free_shipping_threshold' => 'nullable|numeric|min:0',
            'logo' => 'nullable|string',
            'banner' => 'nullable|string',
            'logo_file' => 'nullable|image|mimes:jpeg,png,jpg,webp,gif,svg|max:5120',
            'banner_file' => 'nullable|image|mimes:jpeg,png,jpg,webp,gif,svg|max:5120',
        ]);

        if ($request->hasFile('logo_file')) {
            $path = $request->file('logo_file')->store('uploads/stores', 'public');
            $validated['logo'] = Storage::url($path);
        } elseif ($request->hasFile('logo')) {
            $path = $request->file('logo')->store('uploads/stores', 'public');
            $validated['logo'] = Storage::url($path);
        }

        if ($request->hasFile('banner_file')) {
            $path = $request->file('banner_file')->store('uploads/banners', 'public');
            $validated['banner'] = Storage::url($path);
        } elseif ($request->hasFile('banner')) {
            $path = $request->file('banner')->store('uploads/banners', 'public');
            $validated['banner'] = Storage::url($path);
        }

        $nameAr = ! empty($validated['name_ar']) ? $validated['name_ar'] : $validated['name_en'];

        $slug = ! empty($validated['slug'])
            ? Str::slug($validated['slug'])
            : Str::slug($validated['name_en']);

        $originalSlug = $slug ?: 'store';
        $slug = $originalSlug;
        $count = 1;
        while (Store::where('slug', $slug)->exists()) {
            $slug = "{$originalSlug}-{$count}";
            $count++;
        }

        $newStore = Store::create([
            'user_id' => $user->id,
            'name' => [
                'en' => $validated['name_en'],
                'ar' => $nameAr,
            ],
            'slug' => $slug,
            'description' => [
                'en' => $validated['description_en'] ?? '',
                'ar' => $validated['description_ar'] ?? '',
            ],
            'email' => $validated['email'] ?? $user->email,
            'phone' => $validated['phone'] ?? $user->phone,
            'address' => $validated['address'] ?? null,
            'flat_shipping_rate' => isset($validated['flat_shipping_rate']) ? (float) $validated['flat_shipping_rate'] : 0.00,
            'free_shipping_threshold' => isset($validated['free_shipping_threshold']) && $validated['free_shipping_threshold'] !== '' ? (float) $validated['free_shipping_threshold'] : null,
            'logo' => $validated['logo'] ?? null,
            'banner' => $validated['banner'] ?? null,
            'status' => 'pending',
        ]);

        AdminNotificationService::notifyAllAdmins(
            type: 'store_created',
            title: "New Storefront Created: {$validated['name_en']}",
            message: "Vendor {$user->name} created a new storefront '{$validated['name_en']}' (pending review).",
            url: '/admin/stores',
            meta: ['store_id' => $newStore->id, 'vendor_id' => $user->id]
        );

        return redirect()->route('vendor.stores.index')->with('status', "Storefront \"{$validated['name_en']}\" created successfully and is pending administrator approval.");
    }

    /**
     * Update the specified storefront.
     */
    public function update(Request $request, ?Store $store = null): RedirectResponse
    {
        $user = $request->user();
        $targetStore = $store ?? $user->store;

        if (! $targetStore || $targetStore->user_id !== $user->id) {
            abort(403, 'Unauthorized store update.');
        }

        $validated = $request->validate([
            'name_en' => 'required|string|max:255',
            'name_ar' => 'nullable|string|max:255',
            'description_en' => 'nullable|string',
            'description_ar' => 'nullable|string',
            'email' => 'nullable|email|max:255',
            'phone' => 'nullable|string|max:50',
            'address' => 'nullable|string',
            'flat_shipping_rate' => 'nullable|numeric|min:0',
            'free_shipping_threshold' => 'nullable|numeric|min:0',
            'logo' => 'nullable|string',
            'banner' => 'nullable|string',
            'logo_file' => 'nullable|image|mimes:jpeg,png,jpg,webp,gif,svg|max:5120',
            'banner_file' => 'nullable|image|mimes:jpeg,png,jpg,webp,gif,svg|max:5120',
        ]);

        if ($request->hasFile('logo_file')) {
            $path = $request->file('logo_file')->store('uploads/stores', 'public');
            $validated['logo'] = Storage::url($path);
        } elseif ($request->hasFile('logo')) {
            $path = $request->file('logo')->store('uploads/stores', 'public');
            $validated['logo'] = Storage::url($path);
        }

        if ($request->hasFile('banner_file')) {
            $path = $request->file('banner_file')->store('uploads/banners', 'public');
            $validated['banner'] = Storage::url($path);
        } elseif ($request->hasFile('banner')) {
            $path = $request->file('banner')->store('uploads/banners', 'public');
            $validated['banner'] = Storage::url($path);
        }

        $nameAr = ! empty($validated['name_ar']) ? $validated['name_ar'] : $validated['name_en'];

        $targetStore->update([
            'name' => [
                'en' => $validated['name_en'],
                'ar' => $nameAr,
            ],
            'description' => [
                'en' => $validated['description_en'] ?? '',
                'ar' => $validated['description_ar'] ?? '',
            ],
            'email' => $validated['email'] ?? $targetStore->email,
            'phone' => $validated['phone'] ?? $targetStore->phone,
            'address' => $validated['address'] ?? $targetStore->address,
            'flat_shipping_rate' => array_key_exists('flat_shipping_rate', $validated) ? (float) $validated['flat_shipping_rate'] : $targetStore->flat_shipping_rate,
            'free_shipping_threshold' => array_key_exists('free_shipping_threshold', $validated) && $validated['free_shipping_threshold'] !== null && $validated['free_shipping_threshold'] !== '' ? (float) $validated['free_shipping_threshold'] : null,
            'logo' => array_key_exists('logo', $validated) ? $validated['logo'] : $targetStore->logo,
            'banner' => array_key_exists('banner', $validated) ? $validated['banner'] : $targetStore->banner,
        ]);

        AdminNotificationService::notifyAllAdmins(
            type: 'store_updated',
            title: "Storefront Updated: {$validated['name_en']}",
            message: "Vendor {$user->name} updated storefront details for '{$validated['name_en']}'.",
            url: '/admin/stores',
            meta: ['store_id' => $targetStore->id, 'vendor_id' => $user->id]
        );

        return redirect()->back()->with('status', 'Store information updated successfully.');
    }

    /**
     * Remove the specified storefront.
     */
    public function destroy(Request $request, Store $store): RedirectResponse
    {
        $user = $request->user();

        if ($store->user_id !== $user->id) {
            abort(403);
        }

        $activeStoresCount = $user->stores()
            ->where('status', '!=', 'deleted')
            ->count();

        if ($activeStoresCount <= 1) {
            return redirect()->back(status: 303)->with('error', 'You must maintain at least one storefront.');
        }

        $hasActiveOrders = OrderItem::where('store_id', $store->id)
            ->whereIn('fulfillment_status', ['pending', 'processing', 'shipped'])
            ->exists();

        if ($hasActiveOrders) {
            return redirect()->back(status: 303)->with('error', 'Cannot delete a store with active customer orders.');
        }

        $storeName = is_array($store->name) ? ($store->name['en'] ?? reset($store->name)) : $store->name;

        // 1. Soft-delete each product belonging to this store individually so product & gallery photos are cleaned up
        $store->products()->get()->each->delete();

        // 2. Set store status to deleted and soft-delete the store
        $store->update(['status' => 'deleted']);
        $store->delete();

        AdminNotificationService::notifyAllAdmins(
            type: 'store_deleted',
            title: "Storefront Deleted: {$storeName}",
            message: "Vendor {$user->name} deleted storefront '{$storeName}'. Products were soft-deleted and can be restored by an administrator.",
            url: '/admin/stores',
            meta: ['store_id' => $store->id, 'vendor_id' => $user->id]
        );

        return redirect()->route('vendor.stores.index', status: 303)->with('status', "Store \"{$storeName}\" was deleted successfully.");
    }
}
