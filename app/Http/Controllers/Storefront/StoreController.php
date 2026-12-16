<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use App\Models\Review;
use App\Models\Store;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StoreController extends Controller
{
    /**
     * Display a list of verified marketplace stores.
     */
    public function index(Request $request): Response
    {
        $search = $request->query('q');

        $query = Store::with([
            'user:id,name',
            'products' => fn ($q) => $q->where('status', 'published')
                ->with('images:id,product_id,image_path,is_primary')
                ->latest()
                ->take(4),
        ])
        ->withCount([
            'products' => fn ($q) => $q->where('status', 'published'),
        ]);

        $user = $request->user();
        if (! $user || ! $user->isAdmin()) {
            $query->where('status', 'approved');
        }

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name->en', 'like', "%{$search}%")
                    ->orWhere('name->ar', 'like', "%{$search}%")
                    ->orWhere('description->en', 'like', "%{$search}%")
                    ->orWhere('description->ar', 'like', "%{$search}%");
            });
        }

        $stores = $query->orderBy('is_featured', 'desc')
            ->latest()
            ->paginate(12)
            ->withQueryString();

        return Inertia::render('stores/index', [
            'stores' => $stores,
            'filters' => [
                'q' => $search,
            ],
        ]);
    }

    /**
     * Display the store's public storefront page with products and reviews.
     */
    public function show(Request $request, string $slug): Response
    {
        $store = Store::with(['user:id,name,email,created_at'])
            ->where('slug', $slug)
            ->firstOrFail();

        $user = $request->user();
        $isOwnerOrAdmin = $user && ($user->isAdmin() || $user->id === $store->user_id);

        if (! $isOwnerOrAdmin && $store->status !== 'approved') {
            abort(404, 'Store is not active or awaiting administrator approval.');
        }

        // 1. Categories for products in this store
        $storeCategories = Category::whereHas('products', function ($q) use ($store) {
            $q->where('store_id', $store->id)->where('status', 'published');
        })
        ->withCount([
            'products' => fn ($q) => $q->where('store_id', $store->id)->where('status', 'published'),
        ])
        ->get(['id', 'name', 'slug', 'icon']);

        // 2. Products Query with search, category filtering & sorting
        $productQuery = Product::with([
            'category:id,name,slug',
            'brand:id,name,slug',
            'images:id,product_id,image_path,is_primary',
        ])
        ->where('store_id', $store->id)
        ->where('status', 'published');

        if ($catSlug = $request->query('category')) {
            $productQuery->whereHas('category', fn ($q) => $q->where('slug', $catSlug));
        }

        if ($search = $request->query('q')) {
            $productQuery->where(function ($q) use ($search) {
                $q->where('name->en', 'like', "%{$search}%")
                    ->orWhere('name->ar', 'like', "%{$search}%")
                    ->orWhere('description->en', 'like', "%{$search}%")
                    ->orWhere('description->ar', 'like', "%{$search}%");
            });
        }

        $sort = $request->query('sort', 'featured');
        switch ($sort) {
            case 'price_low':
                $productQuery->orderBy('price', 'asc');
                break;
            case 'price_high':
                $productQuery->orderBy('price', 'desc');
                break;
            case 'top_rated':
                $productQuery->orderBy('rating_cache', 'desc');
                break;
            case 'newest':
                $productQuery->latest();
                break;
            case 'featured':
            default:
                $productQuery->orderBy('is_featured', 'desc')->latest();
                break;
        }

        $products = $productQuery->paginate(12, ['*'], 'products_page')->withQueryString();

        // 3. Approved Reviews on products sold by this store
        $reviewsQuery = Review::with([
            'user:id,name,avatar',
            'product:id,name,slug,thumbnail',
        ])
        ->whereHas('product', fn ($q) => $q->where('store_id', $store->id))
        ->where('is_approved', true);

        if ($ratingFilter = $request->query('rating')) {
            $reviewsQuery->where('rating', (int) $ratingFilter);
        }

        $reviews = $reviewsQuery->latest()->paginate(10, ['*'], 'reviews_page')->withQueryString();

        // 4. Rating Statistics & Breakdown for this Store
        $allStoreReviews = Review::whereHas('product', fn ($q) => $q->where('store_id', $store->id))
            ->where('is_approved', true);

        $totalReviewsCount = (clone $allStoreReviews)->count();
        $avgRating = $totalReviewsCount > 0 ? (clone $allStoreReviews)->avg('rating') : 5.0;

        $ratingCounts = [5 => 0, 4 => 0, 3 => 0, 2 => 0, 1 => 0];
        if ($totalReviewsCount > 0) {
            $grouped = (clone $allStoreReviews)
                ->selectRaw('rating, count(*) as count')
                ->groupBy('rating')
                ->pluck('count', 'rating')
                ->toArray();

            foreach ($grouped as $stars => $cnt) {
                if (isset($ratingCounts[$stars])) {
                    $ratingCounts[$stars] = (int) $cnt;
                }
            }
        }

        $ratingBreakdown = [];
        foreach ($ratingCounts as $stars => $count) {
            $percentage = $totalReviewsCount > 0 ? round(($count / $totalReviewsCount) * 100) : 0;
            $ratingBreakdown[] = [
                'stars' => $stars,
                'count' => $count,
                'percentage' => $percentage,
            ];
        }

        $totalProductsCount = $store->products()->where('status', 'published')->count();

        $sellerReviews = \App\Models\StoreReview::with('user:id,name')
            ->where('store_id', $store->id)
            ->where('is_approved', true)
            ->latest()
            ->take(30)
            ->get();

        return Inertia::render('stores/show', [
            'store' => $store,
            'products' => $products,
            'categories' => $storeCategories,
            'reviews' => $reviews,
            'sellerReviews' => $sellerReviews,
            'stats' => [
                'avg_rating' => round($avgRating, 1),
                'reviews_count' => $totalReviewsCount,
                'rating_breakdown' => $ratingBreakdown,
                'products_count' => $totalProductsCount,
                'joined_date' => $store->created_at ? $store->created_at->format('M Y') : '2026',
            ],
            'filters' => [
                'q' => $request->query('q', ''),
                'category' => $request->query('category', ''),
                'sort' => $sort,
                'rating' => $request->query('rating', ''),
                'tab' => $request->query('tab', 'products'),
            ],
        ]);
    }
}
