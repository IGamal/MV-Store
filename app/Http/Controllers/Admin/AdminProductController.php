<?php

namespace App\Http\Controllers\Admin;

use App\Events\ProductStatusUpdated;
use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminProductController extends Controller
{
    public function index(): Response
    {
        $products = Product::with(['store:id,name,slug', 'category:id,name', 'brand:id,name'])
            ->latest()
            ->get();

        return Inertia::render('admin/products/index', [
            'products' => $products,
        ]);
    }

    public function show(Product $product): Response
    {
        $product->load([
            'images',
            'store.user:id,name,email,phone',
            'category:id,name,slug',
            'brand:id,name,slug',
            'reviews' => fn ($query) => $query->with('user:id,name,avatar')->latest(),
        ]);

        $salesCount = $product->orderItems()->count();
        $unitsSold = (int) $product->orderItems()->sum('quantity');

        return Inertia::render('admin/products/show', [
            'product' => $product,
            'stats' => [
                'sales_count' => $salesCount,
                'units_sold' => $unitsSold,
            ],
        ]);
    }

    public function toggleFeatured(Product $product): RedirectResponse
    {
        $product->update([
            'is_featured' => ! $product->is_featured,
        ]);

        $status = $product->is_featured ? 'marked as featured' : 'removed from featured';

        return redirect()->back()->with('status', "Product {$status}.");
    }

    public function accept(Product $product): RedirectResponse
    {
        if ($product->status === 'published') {
            return redirect()->back();
        }

        $product->update([
            'status' => 'published',
        ]);

        ProductStatusUpdated::dispatch($product, 'published');

        return redirect()->back()->with('status', 'Product approved and published to storefront.');
    }

    public function decline(Request $request, Product $product): RedirectResponse
    {
        if ($product->status === 'declined') {
            return redirect()->back();
        }

        $product->update([
            'status' => 'declined',
        ]);

        $reason = $request->input('reason');
        ProductStatusUpdated::dispatch($product, 'declined', $reason);

        return redirect()->back()->with('status', 'Product declined.');
    }

    public function destroy(Product $product): RedirectResponse
    {
        $product->delete();

        return redirect()->back()->with('status', 'Product permanently deleted.');
    }
}
