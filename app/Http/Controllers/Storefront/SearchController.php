<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SearchController extends Controller
{
    /**
     * Return live suggestions as the user types in the search bar.
     */
    public function suggestions(Request $request): JsonResponse
    {
        $q = trim((string) $request->query('q', ''));

        if (mb_strlen($q) < 1) {
            return response()->json([]);
        }

        $products = Product::query()
            ->with([
                'store:id,name,slug,logo,status',
                'category:id,name,slug',
                'brand:id,name,slug',
                'images:id,product_id,image_path,is_primary',
            ])
            ->where('status', 'published')
            ->whereHas('store', function ($storeQuery) {
                $storeQuery->where('status', 'approved');
            })
            ->where(function ($sub) use ($q) {
                $sub->where('name->en', 'like', "%{$q}%")
                    ->orWhere('name->ar', 'like', "%{$q}%")
                    ->orWhere('sku', 'like', "%{$q}%")
                    ->orWhereHas('category', function ($catQuery) use ($q) {
                        $catQuery->where('name->en', 'like', "%{$q}%")
                            ->orWhere('name->ar', 'like', "%{$q}%");
                    })
                    ->orWhereHas('brand', function ($brandQuery) use ($q) {
                        $brandQuery->where('name->en', 'like', "%{$q}%")
                            ->orWhere('name->ar', 'like', "%{$q}%");
                    })
                    ->orWhereHas('store', function ($storeQuery) use ($q) {
                        $storeQuery->where('name->en', 'like', "%{$q}%")
                            ->orWhere('name->ar', 'like', "%{$q}%");
                    });
            })
            ->latest()
            ->take(8)
            ->get([
                'id',
                'store_id',
                'category_id',
                'brand_id',
                'name',
                'slug',
                'price',
                'compare_at_price',
                'rating_cache',
                'reviews_count',
                'stock_quantity',
                'thumbnail',
            ]);

        return response()->json($products);
    }

    /**
     * Full Search Results Page.
     */
    public function index(Request $request): Response
    {
        $q = trim((string) $request->query('q', ''));
        $categorySlug = $request->query('category');
        $brandSlug = $request->query('brand');
        $minPrice = $request->query('min_price');
        $maxPrice = $request->query('max_price');
        $sort = $request->query('sort', 'relevance');
        $direction = strtolower($request->query('direction', ''));

        if ($direction === '') {
            if ($sort === 'price_asc' || $sort === 'rating_asc' || $sort === 'oldest' || $sort === 'name_asc') {
                $direction = 'asc';
            } else {
                $direction = 'desc';
            }
        }

        // Base matching query: published products from approved stores
        $baseMatching = Product::query()
            ->where('status', 'published')
            ->whereHas('store', function ($storeQuery) {
                $storeQuery->where('status', 'approved');
            });

        // Search text matching
        if ($q !== '') {
            $baseMatching->where(function ($sub) use ($q) {
                $sub->where('name->en', 'like', "%{$q}%")
                    ->orWhere('name->ar', 'like', "%{$q}%")
                    ->orWhere('description->en', 'like', "%{$q}%")
                    ->orWhere('description->ar', 'like', "%{$q}%")
                    ->orWhere('sku', 'like', "%{$q}%")
                    ->orWhereHas('category', function ($catQuery) use ($q) {
                        $catQuery->where('name->en', 'like', "%{$q}%")
                            ->orWhere('name->ar', 'like', "%{$q}%");
                    })
                    ->orWhereHas('brand', function ($brandQuery) use ($q) {
                        $brandQuery->where('name->en', 'like', "%{$q}%")
                            ->orWhere('name->ar', 'like', "%{$q}%");
                    })
                    ->orWhereHas('store', function ($storeQuery) use ($q) {
                        $storeQuery->where('name->en', 'like', "%{$q}%")
                            ->orWhere('name->ar', 'like', "%{$q}%");
                    });
            });
        }

        // Clone base query for final products list with all active filters
        $query = (clone $baseMatching)->with([
            'store:id,name,slug,logo,status',
            'category:id,name,slug,icon',
            'brand:id,name,slug',
            'images:id,product_id,image_path,is_primary',
        ]);

        // Category filter
        if ($categorySlug) {
            $query->whereHas('category', function ($catQuery) use ($categorySlug) {
                $catQuery->where('slug', $categorySlug);
            });
        }

        // Brand filter
        if ($brandSlug) {
            $query->whereHas('brand', function ($brandQuery) use ($brandSlug) {
                $brandQuery->where('slug', $brandSlug);
            });
        }

        // Price range
        if (is_numeric($minPrice) && (float) $minPrice >= 0) {
            $query->where('price', '>=', (float) $minPrice);
        }
        if (is_numeric($maxPrice) && (float) $maxPrice > 0) {
            $query->where('price', '<=', (float) $maxPrice);
        }

        // Sorting
        switch ($sort) {
            case 'price_asc':
                $query->orderBy('price', $direction === 'desc' ? 'desc' : 'asc');
                break;
            case 'price_desc':
                $query->orderBy('price', $direction === 'asc' ? 'asc' : 'desc');
                break;
            case 'price':
                $query->orderBy('price', $direction === 'asc' ? 'asc' : 'desc');
                break;
            case 'rating_asc':
                $orderDir = $direction === 'desc' ? 'desc' : 'asc';
                $query->orderBy('rating_cache', $orderDir)->orderBy('reviews_count', $orderDir);
                break;
            case 'rating':
            case 'rating_desc':
                $orderDir = $direction === 'asc' ? 'asc' : 'desc';
                $query->orderBy('rating_cache', $orderDir)->orderBy('reviews_count', $orderDir);
                break;
            case 'oldest':
                if ($direction === 'desc') {
                    $query->latest();
                } else {
                    $query->oldest();
                }
                break;
            case 'newest':
                if ($direction === 'asc') {
                    $query->oldest();
                } else {
                    $query->latest();
                }
                break;
            case 'name_asc':
                $query->orderBy('name->en', $direction === 'desc' ? 'desc' : 'asc');
                break;
            case 'name_desc':
            case 'name':
                $query->orderBy('name->en', $direction === 'asc' ? 'asc' : 'desc');
                break;
            case 'relevance':
            default:
                if ($direction === 'asc') {
                    $query->oldest();
                } else {
                    $query->latest();
                }
                break;
        }

        $products = $query->paginate(24)->withQueryString();

        // Calculate accurate real-time product counts for each category
        $catCountsQuery = (clone $baseMatching);
        if ($brandSlug) {
            $catCountsQuery->whereHas('brand', fn ($bq) => $bq->where('slug', $brandSlug));
        }
        if (is_numeric($minPrice) && (float) $minPrice >= 0) {
            $catCountsQuery->where('price', '>=', (float) $minPrice);
        }
        if (is_numeric($maxPrice) && (float) $maxPrice > 0) {
            $catCountsQuery->where('price', '<=', (float) $maxPrice);
        }

        $categoryCounts = $catCountsQuery
            ->selectRaw('category_id, count(*) as count')
            ->groupBy('category_id')
            ->pluck('count', 'category_id')
            ->toArray();

        // Calculate accurate real-time product counts for each brand
        $brandCountsQuery = (clone $baseMatching);
        if ($categorySlug) {
            $brandCountsQuery->whereHas('category', fn ($cq) => $cq->where('slug', $categorySlug));
        }
        if (is_numeric($minPrice) && (float) $minPrice >= 0) {
            $brandCountsQuery->where('price', '>=', (float) $minPrice);
        }
        if (is_numeric($maxPrice) && (float) $maxPrice > 0) {
            $brandCountsQuery->where('price', '<=', (float) $maxPrice);
        }

        $brandCounts = $brandCountsQuery
            ->whereNotNull('brand_id')
            ->selectRaw('brand_id, count(*) as count')
            ->groupBy('brand_id')
            ->pluck('count', 'brand_id')
            ->toArray();

        // Populate categories with accurate count of matching products
        $categories = Category::where('is_active', true)
            ->orderBy('order')
            ->get(['id', 'name', 'slug', 'icon'])
            ->map(function ($cat) use ($categoryCounts) {
                $cat->products_count = (int) ($categoryCounts[$cat->id] ?? 0);
                return $cat;
            })
            ->filter(function ($cat) use ($categorySlug, $q, $brandSlug, $minPrice, $maxPrice) {
                if ($q !== '' || $brandSlug || $minPrice || $maxPrice) {
                    return $cat->products_count > 0 || $cat->slug === $categorySlug;
                }
                return $cat->products_count > 0;
            })
            ->values();

        // Populate brands with accurate count of matching products
        $brands = Brand::where('is_active', true)
            ->get(['id', 'name', 'slug'])
            ->map(function ($brand) use ($brandCounts) {
                $brand->products_count = (int) ($brandCounts[$brand->id] ?? 0);
                return $brand;
            })
            ->filter(function ($brand) use ($brandSlug, $q, $categorySlug, $minPrice, $maxPrice) {
                if ($q !== '' || $categorySlug || $minPrice || $maxPrice) {
                    return $brand->products_count > 0 || $brand->slug === $brandSlug;
                }
                return $brand->products_count > 0;
            })
            ->values();

        $activeCategory = $categorySlug
            ? Category::where('slug', $categorySlug)->first(['id', 'name', 'slug', 'icon'])
            : null;

        $activeBrand = $brandSlug
            ? Brand::where('slug', $brandSlug)->first(['id', 'name', 'slug'])
            : null;

        // Fetch Sponsored / Promoted Products for this search / category context
        $sponsoredCampaigns = \App\Models\AdCampaign::with([
            'product.store:id,name,slug,logo,status,is_verified,vendor_tier_id',
            'product.category:id,name,slug,icon',
            'product.brand:id,name,slug',
            'product.images:id,product_id,image_path,is_primary',
        ])
        ->where('status', 'active')
        ->where(function ($cq) {
            $cq->whereNull('ends_at')->orWhere('ends_at', '>', now());
        })
        ->whereHas('product', fn ($p) => $p->where('status', 'published'))
        ->whereHas('store', fn ($s) => $s->where('status', 'approved'))
        ->inRandomOrder()
        ->take(3)
        ->get();

        foreach ($sponsoredCampaigns as $sc) {
            $sc->recordImpression();
        }

        $sponsoredProducts = $sponsoredCampaigns->map(function ($camp) {
            $prod = $camp->product;
            if ($prod) {
                $prod->setAttribute('is_sponsored', true);
                $prod->setAttribute('ad_campaign_id', $camp->id);
            }
            return $prod;
        })->filter()->values();

        return Inertia::render('search', [
            'products' => $products,
            'sponsoredProducts' => $sponsoredProducts,
            'categories' => $categories,
            'brands' => $brands,
            'activeCategory' => $activeCategory,
            'activeBrand' => $activeBrand,
            'filters' => [
                'q' => $q,
                'category' => $categorySlug,
                'brand' => $brandSlug,
                'min_price' => $minPrice,
                'max_price' => $maxPrice,
                'sort' => $sort,
                'direction' => $direction,
            ],
        ]);
    }

    /**
     * Dedicated category page showing category products with search and filters.
     */
    public function category(Request $request, string $slug)
    {
        Category::where('slug', $slug)->firstOrFail();
        $request->merge(['category' => $slug]);

        return $this->index($request);
    }

    /**
     * Dedicated brand page showing brand products with search and filters.
     */
    public function brand(Request $request, string $slug)
    {
        Brand::where('slug', $slug)->firstOrFail();
        $request->merge(['brand' => $slug]);

        return $this->index($request);
    }

    /**
     * Lightweight JSON endpoint for categories and brands.
     */
    public function navCatalog()
    {
        return response()->json([
            'categories' => Category::where('is_active', true)
                ->withCount(['products' => fn ($q) => $q->where('status', 'published')->whereHas('store', fn ($sq) => $sq->where('status', 'approved'))])
                ->orderBy('order')
                ->get(['id', 'name', 'slug', 'icon']),
            'brands' => Brand::where('is_active', true)
                ->withCount(['products' => fn ($q) => $q->where('status', 'published')->whereHas('store', fn ($sq) => $sq->where('status', 'approved'))])
                ->get(['id', 'name', 'slug']),
        ]);
    }
}
