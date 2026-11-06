<?php

namespace App\Http\Controllers\Admin;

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

    public function accept(Product $product): RedirectResponse
    {
        $product->update([
            'status' => 'active',
        ]);

        return redirect()->back()->with('status', 'Product accepted and published to storefront.');
    }

    public function decline(Product $product): RedirectResponse
    {
        $product->update([
            'status' => 'archived',
        ]);

        return redirect()->back()->with('status', 'Product declined and archived.');
    }

    public function destroy(Product $product): RedirectResponse
    {
        $product->delete();

        return redirect()->back()->with('status', 'Product permanently deleted.');
    }
}
