<?php

namespace App\Http\Middleware;

use App\Models\GoodwillCreditRequest;
use App\Models\OrderDispute;
use App\Models\ReturnRequest;
use App\Models\Store;
use App\Models\SupportChat;
use App\Models\VendorPayout;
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
        $user = $request->user();

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'flash' => [
                'status' => fn () => $request->session()->get('status'),
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'toast' => fn () => $request->session()->get('toast') ?: (
                    $request->session()->get('error')
                        ? ['type' => 'error', 'message' => $request->session()->get('error')]
                        : ($request->session()->get('status') || $request->session()->get('success')
                            ? ['type' => 'success', 'message' => $request->session()->get('status') ?: $request->session()->get('success')]
                            : null)
                ),
            ],
            'auth' => [
                'user' => $user,
            ],
            'notifications' => fn () => $user ? [
                'unreadCount' => $user->unreadNotifications()->count(),
                'list' => $user->notifications()
                    ->latest()
                    ->take(15)
                    ->get()
                    ->map(fn ($n) => \App\Http\Controllers\NotificationController::formatNotification($n, $request->cookie('locale') ?? app()->getLocale())),
            ] : null,
            'locale' => fn () => $request->cookie('locale') ?? app()->getLocale(),
            'currentCurrency' => fn () => $request->session()->get('currency', 'USD'),
            'currency' => fn () => [
                'code' => $curr = $request->session()->get('currency', 'USD'),
                'rate' => \App\Http\Controllers\Storefront\CurrencyController::SUPPORTED_CURRENCIES[$curr]['rate'] ?? 1.0,
                'symbol' => \App\Http\Controllers\Storefront\CurrencyController::SUPPORTED_CURRENCIES[$curr]['symbol'] ?? '$',
                'symbol_ar' => \App\Http\Controllers\Storefront\CurrencyController::SUPPORTED_CURRENCIES[$curr]['symbol_ar'] ?? '$',
                'name' => \App\Http\Controllers\Storefront\CurrencyController::SUPPORTED_CURRENCIES[$curr]['name'] ?? 'US Dollar',
                'currencies' => \App\Http\Controllers\Storefront\CurrencyController::SUPPORTED_CURRENCIES,
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'pendingReviewsCount' => $user?->isAdmin() ? \App\Models\Review::where('is_approved', false)->count() : 0,
            'wishlistProductIds' => $user
                ? $user->wishlists()->pluck('product_id')->toArray()
                : $request->session()->get('guest_wishlist', []),
            'navCategories' => fn () => \App\Models\Category::where('is_active', true)
                ->withCount(['products' => fn ($q) => $q->where('status', 'published')->whereHas('store', fn ($sq) => $sq->where('status', 'approved'))])
                ->orderBy('order')
                ->get(['id', 'name', 'slug', 'icon']),
            'navBrands' => fn () => \App\Models\Brand::where('is_active', true)
                ->withCount(['products' => fn ($q) => $q->where('status', 'published')->whereHas('store', fn ($sq) => $sq->where('status', 'approved'))])
                ->get(['id', 'name', 'slug']),

            // ── Admin sidebar action-required badge counts ──
            'adminBadges' => fn () => $user?->isAdmin() ? [
                'pendingStores' => Store::where('status', 'pending')->count(),
                'pendingProducts' => \App\Models\Product::whereIn('status', ['draft', 'pending', 'pending_review'])->count(),
                'pendingPayouts' => VendorPayout::where('status', 'pending')->count(),
                'escalatedDisputes' => OrderDispute::whereIn('status', ['open', 'escalated'])->count(),
                'pendingReturns' => ReturnRequest::where('status', 'pending')->count(),
                'pendingOrders' => \App\Models\Order::where('status', 'pending')->count(),
                'pendingGoodwillCredits' => GoodwillCreditRequest::where('status', 'pending')->count(),
            ] : null,

            // ── Vendor sidebar action-required badge counts ──
            'vendorBadges' => fn () => ($user && $user->role === 'vendor') ? $this->getVendorBadges($user) : null,

            // ── Customer Service sidebar action-required badge counts ──
            'csBadges' => fn () => ($user && $user->isCustomerService()) ? [
                'openChats' => SupportChat::where('status', 'open')->count(),
                'myAcceptedChats' => SupportChat::where('assigned_to', $user->id)->whereIn('status', ['open', 'in_progress'])->count(),
                'pendingReturns' => ReturnRequest::where('status', 'pending')->count(),
                'pendingDisputes' => OrderDispute::whereIn('status', ['open', 'escalated'])->count(),
            ] : null,
        ];
    }

    /**
     * Calculate vendor-specific sidebar badge counts.
     */
    private function getVendorBadges($user): array
    {
        $storeIds = $user->stores()->pluck('id')->toArray();

        if (empty($storeIds)) {
            return [
                'pendingOrders' => 0,
                'pendingReturns' => 0,
                'openDisputes' => 0,
                'unreadMessages' => 0,
            ];
        }

        return [
            'pendingOrders' => \App\Models\OrderItem::whereIn('store_id', $storeIds)
                ->where('fulfillment_status', 'pending')
                ->count(),
            'pendingReturns' => ReturnRequest::whereIn('store_id', $storeIds)
                ->where('status', 'pending')
                ->count(),
            'openDisputes' => OrderDispute::whereIn('store_id', $storeIds)
                ->whereIn('status', ['open', 'escalated'])
                ->count(),
            'unreadMessages' => SupportChat::whereIn('store_id', $storeIds)
                ->whereIn('status', ['open', 'in_progress'])
                ->count(),
        ];
    }
}
