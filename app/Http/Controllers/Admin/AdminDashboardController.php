<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use Inertia\Inertia;
use Inertia\Response;

class AdminDashboardController extends Controller
{
    public function index(): Response
    {
        $stats = [
            'totalVendors' => User::where('role', User::ROLE_VENDOR)->count(),
            'totalStores' => Store::count(),
            'pendingStores' => Store::where('status', 'pending')->count(),
            'totalProducts' => Product::count(),
            'pendingProducts' => Product::whereIn('status', ['draft', 'pending', 'pending_review'])->count(),
            'totalCategories' => Category::count(),
            'totalBrands' => Brand::count(),
            'totalOrders' => Order::count(),
            'totalRevenue' => (float) Order::sum('total'),
        ];

        $recentStores = Store::with('user:id,name,email')
            ->latest()
            ->take(5)
            ->get();

        $recentProducts = Product::with(['store:id,name,slug', 'category:id,name'])
            ->latest()
            ->take(5)
            ->get();

        $recentOrders = Order::with('user:id,name,email')
            ->latest()
            ->take(5)
            ->get();

        return Inertia::render('admin/dashboard', [
            'stats' => $stats,
            'recentStores' => $recentStores,
            'recentProducts' => $recentProducts,
            'recentOrders' => $recentOrders,
        ]);
    }
}
