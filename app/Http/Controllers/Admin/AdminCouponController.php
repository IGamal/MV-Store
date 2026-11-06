<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use App\Models\Store;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AdminCouponController extends Controller
{
    /**
     * Display a listing of all discount coupons.
     */
    public function index(Request $request): Response
    {
        $coupons = Coupon::with(['store:id,name,slug'])
            ->withCount('usages')
            ->latest()
            ->get();

        $stores = Store::where('status', 'approved')
            ->orderBy('name')
            ->get(['id', 'name', 'slug']);

        $stats = [
            'total' => Coupon::count(),
            'active' => Coupon::where('is_active', true)->count(),
            'totalRedemptions' => (int) Coupon::sum('times_used'),
        ];

        return Inertia::render('admin/coupons/index', [
            'coupons' => $coupons,
            'stores' => $stores,
            'stats' => $stats,
        ]);
    }

    /**
     * Store a newly created coupon in storage.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:50', 'unique:coupons,code'],
            'name_en' => ['required', 'string', 'max:255'],
            'name_ar' => ['required', 'string', 'max:255'],
            'description_en' => ['nullable', 'string', 'max:1000'],
            'description_ar' => ['nullable', 'string', 'max:1000'],
            'discount_type' => ['required', 'in:percentage,fixed_amount,fixed'],
            'discount_value' => [
                'required',
                'numeric',
                'min:0.01',
                $request->input('discount_type') === 'percentage' ? 'max:100' : 'max:999999',
            ],
            'max_discount_amount' => ['nullable', 'numeric', 'min:0'],
            'min_order_amount' => ['nullable', 'numeric', 'min:0'],
            'usage_limit_total' => ['nullable', 'integer', 'min:1'],
            'usage_limit_per_user' => ['nullable', 'integer', 'min:1'],
            'store_id' => ['nullable', 'exists:stores,id'],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'is_active' => ['boolean'],
        ]);

        $discountType = $validated['discount_type'] === 'fixed' ? 'fixed_amount' : $validated['discount_type'];

        Coupon::create([
            'code' => strtoupper(trim($validated['code'])),
            'name' => [
                'en' => $validated['name_en'],
                'ar' => $validated['name_ar'],
            ],
            'description' => [
                'en' => $validated['description_en'] ?? '',
                'ar' => $validated['description_ar'] ?? '',
            ],
            'discount_type' => $discountType,
            'discount_value' => $validated['discount_value'],
            'max_discount_amount' => $validated['max_discount_amount'] ?? null,
            'min_order_amount' => $validated['min_order_amount'] ?? 0.00,
            'usage_limit_total' => $validated['usage_limit_total'] ?? null,
            'usage_limit_per_user' => $validated['usage_limit_per_user'] ?? 1,
            'store_id' => $validated['store_id'] ?? null,
            'start_date' => $validated['start_date'] ?? null,
            'end_date' => $validated['end_date'] ?? null,
            'is_active' => $request->boolean('is_active', true),
            'created_by' => $request->user()->id,
        ]);

        return redirect()->route('admin.coupons.index')->with('success', 'Coupon created successfully.');
    }

    /**
     * Update the specified coupon in storage.
     */
    public function update(Request $request, Coupon $coupon): RedirectResponse
    {
        $validated = $request->validate([
            'code' => [
                'required',
                'string',
                'max:50',
                Rule::unique('coupons', 'code')->ignore($coupon->id),
            ],
            'name_en' => ['required', 'string', 'max:255'],
            'name_ar' => ['required', 'string', 'max:255'],
            'description_en' => ['nullable', 'string', 'max:1000'],
            'description_ar' => ['nullable', 'string', 'max:1000'],
            'discount_type' => ['required', 'in:percentage,fixed_amount,fixed'],
            'discount_value' => [
                'required',
                'numeric',
                'min:0.01',
                $request->input('discount_type') === 'percentage' ? 'max:100' : 'max:999999',
            ],
            'max_discount_amount' => ['nullable', 'numeric', 'min:0'],
            'min_order_amount' => ['nullable', 'numeric', 'min:0'],
            'usage_limit_total' => ['nullable', 'integer', 'min:1'],
            'usage_limit_per_user' => ['nullable', 'integer', 'min:1'],
            'store_id' => ['nullable', 'exists:stores,id'],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'is_active' => ['boolean'],
        ]);

        $discountType = $validated['discount_type'] === 'fixed' ? 'fixed_amount' : $validated['discount_type'];

        $coupon->update([
            'code' => strtoupper(trim($validated['code'])),
            'name' => [
                'en' => $validated['name_en'],
                'ar' => $validated['name_ar'],
            ],
            'description' => [
                'en' => $validated['description_en'] ?? '',
                'ar' => $validated['description_ar'] ?? '',
            ],
            'discount_type' => $discountType,
            'discount_value' => $validated['discount_value'],
            'max_discount_amount' => $validated['max_discount_amount'] ?? null,
            'min_order_amount' => $validated['min_order_amount'] ?? 0.00,
            'usage_limit_total' => $validated['usage_limit_total'] ?? null,
            'usage_limit_per_user' => $validated['usage_limit_per_user'] ?? 1,
            'store_id' => $validated['store_id'] ?? null,
            'start_date' => $validated['start_date'] ?? null,
            'end_date' => $validated['end_date'] ?? null,
            'is_active' => $request->boolean('is_active', true),
        ]);

        return redirect()->route('admin.coupons.index')->with('success', 'Coupon updated successfully.');
    }

    /**
     * Toggle the active status of a coupon.
     */
    public function toggleStatus(Coupon $coupon): RedirectResponse
    {
        $coupon->update([
            'is_active' => ! $coupon->is_active,
        ]);

        $statusText = $coupon->is_active ? 'activated' : 'paused';

        return redirect()->route('admin.coupons.index')->with('success', "Coupon {$coupon->code} has been {$statusText}.");
    }

    /**
     * Remove the specified coupon from storage.
     */
    public function destroy(Coupon $coupon): RedirectResponse
    {
        $coupon->delete();

        return redirect()->route('admin.coupons.index')->with('success', 'Coupon deleted successfully.');
    }
}
