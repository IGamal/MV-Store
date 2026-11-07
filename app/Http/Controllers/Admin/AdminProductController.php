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
            ->orderBy('created_at', 'asc')
            ->get();

        return Inertia::render('admin/products/index', [
            'products' => $products,
        ]);
    }

    public function accept(Product $product): RedirectResponse
    {
        $product->update([
            'status' => 'published',
        ]);

        ProductStatusUpdated::dispatch($product, 'published');

        return redirect()->back()->with('status', 'Product approved and published to storefront.');
    }

    public function decline(Request $request, Product $product): RedirectResponse
    {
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
