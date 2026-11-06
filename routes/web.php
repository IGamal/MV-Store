<?php

use App\Http\Controllers\Auth\SocialAuthController;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\Store;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('welcome', [
        'featuredStores' => Store::where('status', 'approved')
            ->where('is_featured', true)
            ->take(4)
            ->get(['id', 'name', 'slug', 'description', 'logo', 'banner']),
        'featuredProducts' => Product::with(['store:id,name,slug', 'category:id,name,slug'])
            ->where('status', 'active')
            ->where('is_featured', true)
            ->take(6)
            ->get(['id', 'store_id', 'category_id', 'name', 'slug', 'short_description', 'price', 'compare_at_price', 'rating_cache', 'reviews_count', 'stock_quantity']),
        'categories' => Category::where('is_active', true)
            ->whereNull('parent_id')
            ->orderBy('order')
            ->take(6)
            ->get(['id', 'name', 'slug', 'icon']),
    ]);
})->name('home');

// Social OAuth Routes
Route::prefix('auth')->group(function () {
    Route::get('{provider}/redirect', [SocialAuthController::class, 'redirect'])->name('social.redirect');
    Route::get('{provider}/callback', [SocialAuthController::class, 'callback'])->name('social.callback');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', function () {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        $store = $user->store;

        return Inertia::render('dashboard', [
            'userRole' => $user->role,
            'store' => $store,
            'stats' => [
                'totalStores' => Store::count(),
                'totalProducts' => Product::count(),
                'totalOrders' => Order::count(),
            ],
        ]);
    })->name('dashboard');
});

require __DIR__.'/settings.php';
