<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $request->user(),
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'pendingReviewsCount' => $request->user()?->isAdmin() ? \App\Models\Review::where('is_approved', false)->count() : 0,
            'wishlistProductIds' => $request->user()
                ? $request->user()->wishlists()->pluck('product_id')->toArray()
                : $request->session()->get('guest_wishlist', []),
            'navCategories' => fn () => \App\Models\Category::where('is_active', true)
                ->withCount(['products' => fn ($q) => $q->where('status', 'published')->whereHas('store', fn ($sq) => $sq->where('status', 'approved'))])
                ->orderBy('order')
                ->get(['id', 'name', 'slug', 'icon']),
            'navBrands' => fn () => \App\Models\Brand::where('is_active', true)
                ->withCount(['products' => fn ($q) => $q->where('status', 'published')->whereHas('store', fn ($sq) => $sq->where('status', 'approved'))])
                ->get(['id', 'name', 'slug']),
        ];
    }
}
