<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\FlashDeal;
use App\Models\Product;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class AdminFlashDealController extends Controller
{
    /**
     * Display a listing of all flash deals for administrators.
     */
    public function index(): Response
    {
        $flashDeals = FlashDeal::withCount('products')->latest()->get();
        $products = Product::where('status', 'published')->get(['id', 'name', 'price', 'thumbnail']);

        return Inertia::render('admin/flash-deals/index', [
            'flashDeals' => $flashDeals,
            'products' => $products,
        ]);
    }

    /**
     * Store a newly created flash deal.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title_en' => ['required', 'string', 'max:255'],
            'title_ar' => ['required', 'string', 'max:255'],
            'discount_percentage' => ['required', 'numeric', 'min:1', 'max:99'],
            'starts_at' => ['required', 'date'],
            'ends_at' => ['required', 'date', 'after:starts_at'],
            'banner' => ['nullable', 'string'],
            'product_ids' => ['required', 'array', 'min:1'],
            'product_ids.*' => ['exists:products,id'],
        ]);

        $slug = Str::slug($validated['title_en']) . '-' . Str::random(4);

        $flashDeal = FlashDeal::create([
            'title' => [
                'en' => $validated['title_en'],
                'ar' => $validated['title_ar'],
            ],
            'slug' => $slug,
            'discount_percentage' => $validated['discount_percentage'],
            'starts_at' => $validated['starts_at'],
            'ends_at' => $validated['ends_at'],
            'banner' => $validated['banner'] ?? null,
            'is_active' => true,
        ]);

        $flashDeal->products()->sync($validated['product_ids']);

        AuditLog::log('Created Flash Deal', 'FlashDeal', $flashDeal->id, [
            'title' => $validated['title_en'],
            'discount' => $validated['discount_percentage'],
        ]);

        return back()->with('success', 'Flash Deal created successfully.');
    }

    /**
     * Toggle flash deal active status.
     */
    public function toggleStatus(FlashDeal $flashDeal): RedirectResponse
    {
        $flashDeal->update(['is_active' => !$flashDeal->is_active]);

        AuditLog::log('Toggled Flash Deal Status', 'FlashDeal', $flashDeal->id, [
            'is_active' => $flashDeal->is_active,
        ]);

        return back()->with('success', 'Flash Deal status updated.');
    }

    /**
     * Delete a flash deal.
     */
    public function destroy(FlashDeal $flashDeal): RedirectResponse
    {
        $flashDeal->delete();

        AuditLog::log('Deleted Flash Deal', 'FlashDeal', $flashDeal->id);

        return back()->with('success', 'Flash Deal deleted.');
    }
}
