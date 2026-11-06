<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class VendorStoreController extends Controller
{
    public function index(Request $request): Response
    {
        $store = $request->user()->store;

        return Inertia::render('vendor/store/index', [
            'store' => $store,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $store = $request->user()->store;

        $validated = $request->validate([
            'name_en' => 'required|string|max:255',
            'name_ar' => 'required|string|max:255',
            'description_en' => 'nullable|string',
            'description_ar' => 'nullable|string',
            'email' => 'nullable|email|max:255',
            'phone' => 'nullable|string|max:50',
            'address' => 'nullable|string',
            'logo' => 'nullable|string|max:255',
            'banner' => 'nullable|string|max:255',
        ]);

        $store->update([
            'name' => [
                'en' => $validated['name_en'],
                'ar' => $validated['name_ar'],
            ],
            'description' => [
                'en' => $validated['description_en'] ?? '',
                'ar' => $validated['description_ar'] ?? '',
            ],
            'email' => $validated['email'] ?? $store->email,
            'phone' => $validated['phone'] ?? $store->phone,
            'address' => $validated['address'] ?? $store->address,
            'logo' => $validated['logo'] ?? $store->logo,
            'banner' => $validated['banner'] ?? $store->banner,
        ]);

        return redirect()->back()->with('status', 'Store information updated successfully.');
    }
}
