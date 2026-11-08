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
        $stores = $user->stores()
            ->withCount('products')
            ->latest()
            ->get();
        $store = $stores->first() ?? $user->store;

        if (! $store) {
            abort(403, 'Vendor store record not found.');
        }

        $storeIds = $stores->pluck('id')->toArray();
        if (empty($storeIds)) {
            $storeIds = [$store->id];
        }

        // New / Pending order notifications for this vendor across all their stores
        $newOrdersCount = OrderItem::whereIn('store_id', $storeIds)
            ->where('fulfillment_status', 'pending')
            ->count();

        $pendingReturnsCount = \App\Models\ReturnRequest::whereIn('store_id', $storeIds)
            ->where('status', 'pending')
            ->count();

        $stats = [
            'storeBalance' => (float) $stores->sum('balance'),
            'totalStores' => $stores->count(),
            'totalProducts' => Product::whereIn('store_id', $storeIds)->count(),
            'publishedProducts' => Product::whereIn('store_id', $storeIds)->where('status', 'published')->count(),
            'pendingOrders' => $newOrdersCount,
            'pendingReturns' => $pendingReturnsCount,
            'totalOrderItems' => OrderItem::whereIn('store_id', $storeIds)->count(),
        ];

        $recentOrderItems = OrderItem::with(['order.user:id,name,email', 'product:id,name', 'store:id,name,slug'])
            ->whereIn('store_id', $storeIds)
            ->latest()
            ->take(5)
            ->get();

        $recentProducts = Product::whereIn('store_id', $storeIds)
            ->with(['category:id,name', 'store:id,name,slug'])
            ->latest()
            ->take(5)
            ->get();

        return Inertia::render('vendor/dashboard', [
            'store' => $store,
            'stores' => $stores,
            'stats' => $stats,
            'newOrdersCount' => $newOrdersCount,
            'pendingReturnsCount' => $pendingReturnsCount,
            'recentOrderItems' => $recentOrderItems,
            'recentProducts' => $recentProducts,
        ]);
    }
}
