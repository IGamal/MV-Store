<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Store;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class AdminVendorController extends Controller
{
    public function index(): Response
    {
        $vendors = User::where('role', User::ROLE_VENDOR)
            ->with(['store'])
            ->withCount('orders')
            ->latest()
            ->get();

        return Inertia::render('admin/vendors/index', [
            'vendors' => $vendors,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users,email',
            'phone' => 'nullable|string|max:30',
            'password' => ['required', Password::defaults()],
            'store_name_en' => 'required|string|max:255',
            'store_name_ar' => 'required|string|max:255',
            'commission_rate' => 'nullable|numeric|min:0|max:100',
        ]);

        $vendorUser = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'role' => User::ROLE_VENDOR,
            'password' => Hash::make($validated['password']),
            'email_verified_at' => now(),
            'preferred_locale' => 'en',
            'preferred_theme' => 'system',
            'is_active' => true,
        ]);

        $slug = Str::slug($validated['store_name_en']);
        $originalSlug = $slug;
        $count = 1;
        while (Store::where('slug', $slug)->exists()) {
            $slug = "{$originalSlug}-{$count}";
            $count++;
        }

        Store::create([
            'user_id' => $vendorUser->id,
            'name' => [
                'en' => $validated['store_name_en'],
                'ar' => $validated['store_name_ar'],
            ],
            'slug' => $slug,
            'description' => [
                'en' => "Store owned by {$validated['name']}",
                'ar' => "متجر بإدارة {$validated['name']}",
            ],
            'status' => 'approved',
            'commission_rate' => $validated['commission_rate'] ?? 10.00,
        ]);

        return redirect()->back()->with('status', "Vendor {$vendorUser->name} created successfully.");
    }
}
