<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class VendorProductController extends Controller
{
    public function index(Request $request): Response
    {
        $store = $request->user()->store;

        $products = Product::where('store_id', $store->id)
            ->with(['category:id,name', 'brand:id,name'])
            ->orderBy('created_at', 'asc')
            ->get();

        $categories = Category::where('is_active', true)->get(['id', 'name']);
        $brands = Brand::where('is_active', true)->get(['id', 'name']);

        return Inertia::render('vendor/products/index', [
            'products' => $products,
            'categories' => $categories,
            'brands' => $brands,
            'store' => $store,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $store = $request->user()->store;

        $validated = $request->validate([
            'name_en' => 'required|string|max:255',
            'name_ar' => 'required|string|max:255',
            'description_en' => 'required|string',
            'description_ar' => 'required|string',
            'short_description_en' => 'nullable|string|max:500',
            'short_description_ar' => 'nullable|string|max:500',
            'category_id' => 'required|exists:categories,id',
            'brand_id' => 'nullable|exists:brands,id',
            'sku' => 'required|string|max:100|unique:products,sku',
            'price' => 'required|numeric|min:0.01',
            'compare_at_price' => 'nullable|numeric|min:0.01',
            'stock_quantity' => 'required|integer|min:0',
            'status' => 'nullable|in:draft,published,active,declined,archived',
        ]);

        $slug = Str::slug($validated['name_en']);
        $originalSlug = $slug;
        $count = 1;
        while (Product::where('slug', $slug)->exists()) {
            $slug = "{$originalSlug}-{$count}";
            $count++;
        }

        Product::create([
            'store_id' => $store->id,
            'category_id' => $validated['category_id'],
            'brand_id' => $validated['brand_id'] ?? null,
            'name' => [
                'en' => $validated['name_en'],
                'ar' => $validated['name_ar'],
            ],
            'slug' => $slug,
            'description' => [
                'en' => $validated['description_en'],
                'ar' => $validated['description_ar'],
            ],
            'short_description' => [
                'en' => $validated['short_description_en'] ?? '',
                'ar' => $validated['short_description_ar'] ?? '',
            ],
            'sku' => $validated['sku'],
            'price' => $validated['price'],
            'compare_at_price' => $validated['compare_at_price'] ?? null,
            'stock_quantity' => $validated['stock_quantity'],
            'status' => 'draft', // Newly created products by vendors are always draft until admin approves
        ]);

        return redirect()->back()->with('status', 'Product created as draft. It will be published once approved by an administrator.');
    }

    public function update(Request $request, Product $product): RedirectResponse
    {
        $store = $request->user()->store;

        // Ensure this product belongs to this vendor
        if ($product->store_id !== $store->id) {
            abort(403);
        }

        $validated = $request->validate([
            'name_en' => 'required|string|max:255',
            'name_ar' => 'required|string|max:255',
            'description_en' => 'required|string',
            'description_ar' => 'required|string',
            'short_description_en' => 'nullable|string|max:500',
            'short_description_ar' => 'nullable|string|max:500',
            'category_id' => 'required|exists:categories,id',
            'brand_id' => 'nullable|exists:brands,id',
            'sku' => 'required|string|max:100|unique:products,sku,'.$product->id,
            'price' => 'required|numeric|min:0.01',
            'compare_at_price' => 'nullable|numeric|min:0.01',
            'stock_quantity' => 'required|integer|min:0',
            'status' => 'nullable|in:draft,published,active,declined,archived',
        ]);

        $product->update([
            'category_id' => $validated['category_id'],
            'brand_id' => $validated['brand_id'] ?? null,
            'name' => [
                'en' => $validated['name_en'],
                'ar' => $validated['name_ar'],
            ],
            'description' => [
                'en' => $validated['description_en'],
                'ar' => $validated['description_ar'],
            ],
            'short_description' => [
                'en' => $validated['short_description_en'] ?? '',
                'ar' => $validated['short_description_ar'] ?? '',
            ],
            'sku' => $validated['sku'],
            'price' => $validated['price'],
            'compare_at_price' => $validated['compare_at_price'] ?? null,
            'stock_quantity' => $validated['stock_quantity'],
            'status' => 'draft', // Updates require admin re-approval
        ]);

        return redirect()->back()->with('status', 'Product updated and submitted for administrator review.');
    }

    public function toggleStatus(Product $product, Request $request): RedirectResponse
    {
        $store = $request->user()->store;

        if ($product->store_id !== $store->id) {
            abort(403);
        }

        // If product was published, vendor can unpublish to draft. Only admin can publish.
        if ($product->status === 'published') {
            $product->update(['status' => 'draft']);
            return redirect()->back()->with('status', 'Product has been unpublished to draft.');
        }

        return redirect()->back()->with('status', 'Product is currently in draft awaiting administrator approval.');
    }

    public function destroy(Product $product, Request $request): RedirectResponse
    {
        $store = $request->user()->store;

        if ($product->store_id !== $store->id) {
            abort(403);
        }

        $product->delete();

        return redirect()->back()->with('status', 'Product deleted successfully.');
    }
}
