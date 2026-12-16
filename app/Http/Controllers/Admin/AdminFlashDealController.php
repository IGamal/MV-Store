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
        $flashDeals = FlashDeal::withCount('products')
            ->withSum('products as total_quantity', 'flash_deal_products.quantity')
            ->with(['products:id,name,price,thumbnail'])
            ->latest()
            ->get();
        $products = Product::where('status', 'published')->get(['id', 'name', 'price', 'thumbnail', 'stock_quantity']);

        return Inertia::render('admin/flash-deals/index', [
            'flashDeals' => $flashDeals,
            'products' => $products,
        ]);
    }

    /**
     * Display the specified flash deal details.
     */
    public function show(FlashDeal $flashDeal): Response
    {
        $flashDeal->load([
            'products' => function ($q) {
                $q->with('store:id,name,slug');
            }
        ]);

        $attachedIds = $flashDeal->products->pluck('id')->all();
        $availableProducts = Product::where('status', 'published')
            ->whereNotIn('id', $attachedIds)
            ->with('store:id,name,slug')
            ->get(['id', 'store_id', 'name', 'price', 'stock_quantity', 'thumbnail', 'sku']);

        return Inertia::render('admin/flash-deals/show', [
            'flashDeal' => $flashDeal,
            'availableProducts' => $availableProducts,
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
            'products' => ['nullable', 'array'],
            'products.*.id' => ['required_with:products', 'exists:products,id'],
            'products.*.quantity' => ['nullable', 'integer', 'min:1'],
            'product_ids' => ['nullable', 'array'],
            'product_ids.*' => ['exists:products,id'],
            'product_quantities' => ['nullable', 'array'],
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

        $syncData = $this->buildSyncData($request);
        if (!empty($syncData)) {
            $flashDeal->products()->sync($syncData);
        }

        AuditLog::log('Created Flash Deal', 'FlashDeal', $flashDeal->id, [
            'title' => $validated['title_en'],
            'discount' => $validated['discount_percentage'],
            'products_count' => count($syncData),
        ]);

        return redirect()->route('admin.flash-deals.show', $flashDeal->id)->with('success', 'Flash Deal created successfully.');
    }

    /**
     * Update an existing flash deal.
     */
    public function update(Request $request, FlashDeal $flashDeal): RedirectResponse
    {
        $validated = $request->validate([
            'title_en' => ['required', 'string', 'max:255'],
            'title_ar' => ['required', 'string', 'max:255'],
            'discount_percentage' => ['required', 'numeric', 'min:1', 'max:99'],
            'starts_at' => ['required', 'date'],
            'ends_at' => ['required', 'date', 'after:starts_at'],
            'banner' => ['nullable', 'string'],
            'is_active' => ['nullable', 'boolean'],
            'products' => ['nullable', 'array'],
            'products.*.id' => ['required_with:products', 'exists:products,id'],
            'products.*.quantity' => ['nullable', 'integer', 'min:1'],
            'product_ids' => ['nullable', 'array'],
            'product_ids.*' => ['exists:products,id'],
            'product_quantities' => ['nullable', 'array'],
        ]);

        $flashDeal->update([
            'title' => [
                'en' => $validated['title_en'],
                'ar' => $validated['title_ar'],
            ],
            'discount_percentage' => $validated['discount_percentage'],
            'starts_at' => $validated['starts_at'],
            'ends_at' => $validated['ends_at'],
            'banner' => $validated['banner'] ?? $flashDeal->banner,
            'is_active' => $request->has('is_active') ? (bool) $request->input('is_active') : $flashDeal->is_active,
        ]);

        if ($request->has('products') || $request->has('product_ids')) {
            $syncData = $this->buildSyncData($request);
            $flashDeal->products()->sync($syncData);
        }

        AuditLog::log('Updated Flash Deal', 'FlashDeal', $flashDeal->id, [
            'title' => $validated['title_en'],
            'discount' => $validated['discount_percentage'],
        ]);

        return back()->with('success', 'Flash deal updated successfully.');
    }

    /**
     * Add a product with quantity to the flash deal.
     */
    public function addProduct(Request $request, FlashDeal $flashDeal): RedirectResponse
    {
        $validated = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'quantity' => ['required', 'integer', 'min:1'],
        ]);

        $flashDeal->products()->syncWithoutDetaching([
            $validated['product_id'] => ['quantity' => $validated['quantity']],
        ]);

        AuditLog::log('Added Product to Flash Deal', 'FlashDeal', $flashDeal->id, [
            'product_id' => $validated['product_id'],
            'quantity' => $validated['quantity'],
        ]);

        return back()->with('success', 'Product added to flash deal successfully.');
    }

    /**
     * Update quantity of a product in the flash deal.
     */
    public function updateProductQuantity(Request $request, FlashDeal $flashDeal, Product $product): RedirectResponse
    {
        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:1'],
        ]);

        $flashDeal->products()->updateExistingPivot($product->id, [
            'quantity' => $validated['quantity'],
        ]);

        AuditLog::log('Updated Flash Deal Product Quantity', 'FlashDeal', $flashDeal->id, [
            'product_id' => $product->id,
            'quantity' => $validated['quantity'],
        ]);

        return back()->with('success', 'Product quantity updated successfully.');
    }

    /**
     * Remove a product from the flash deal.
     */
    public function removeProduct(FlashDeal $flashDeal, Product $product): RedirectResponse
    {
        $flashDeal->products()->detach($product->id);

        AuditLog::log('Removed Product from Flash Deal', 'FlashDeal', $flashDeal->id, [
            'product_id' => $product->id,
        ]);

        return back()->with('success', 'Product removed from flash deal successfully.');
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

        return redirect()->route('admin.flash-deals.index')->with('success', 'Flash Deal deleted.');
    }

    /**
     * Build sync array with quantity from request.
     */
    private function buildSyncData(Request $request): array
    {
        $syncData = [];

        if ($request->has('products') && is_array($request->input('products'))) {
            foreach ($request->input('products') as $item) {
                if (isset($item['id'])) {
                    $syncData[$item['id']] = [
                        'quantity' => max(1, (int)($item['quantity'] ?? 10)),
                    ];
                }
            }
        } elseif ($request->has('product_ids') && is_array($request->input('product_ids'))) {
            $quantities = $request->input('product_quantities', []);
            foreach ($request->input('product_ids') as $id) {
                $syncData[$id] = [
                    'quantity' => max(1, (int)($quantities[$id] ?? 10)),
                ];
            }
        }

        return $syncData;
    }
}
