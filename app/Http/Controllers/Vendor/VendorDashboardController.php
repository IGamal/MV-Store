<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use App\Models\OrderItem;
use App\Models\Product;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class VendorDashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $store = $user->store;

        if (! $store) {
            abort(403, 'Vendor store record not found.');
        }

        // New / Pending order notifications for this vendor
        $newOrdersCount = OrderItem::where('store_id', $store->id)
            ->where('fulfillment_status', 'pending')
            ->count();

        $stats = [
            'storeBalance' => (float) $store->balance,
            'totalProducts' => Product::where('store_id', $store->id)->count(),
            'publishedProducts' => Product::where('store_id', $store->id)->where('status', 'active')->count(),
            'pendingOrders' => $newOrdersCount,
            'totalOrderItems' => OrderItem::where('store_id', $store->id)->count(),
        ];

        $recentOrderItems = OrderItem::with(['order.user:id,name,email', 'product:id,name'])
            ->where('store_id', $store->id)
            ->latest()
            ->take(5)
            ->get();

        $recentProducts = Product::where('store_id', $store->id)
            ->with('category:id,name')
            ->latest()
            ->take(5)
            ->get();

        return Inertia::render('vendor/dashboard', [
            'store' => $store,
            'stats' => $stats,
            'newOrdersCount' => $newOrdersCount,
            'recentOrderItems' => $recentOrderItems,
            'recentProducts' => $recentProducts,
        ]);
    }
}
