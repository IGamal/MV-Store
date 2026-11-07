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

        $query = Product::query()
            ->with([
                'store:id,name,slug,logo,status',
                'category:id,name,slug,icon',
                'brand:id,name,slug',
                'images:id,product_id,image_path,is_primary',
            ])
            ->where('status', 'published')
            ->whereHas('store', function ($storeQuery) {
                $storeQuery->where('status', 'approved');
            });

        // Search text matching
        if ($q !== '') {
            $query->where(function ($sub) use ($q) {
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
                $query->orderBy('price', 'asc');
                break;
            case 'price_desc':
                $query->orderBy('price', 'desc');
                break;
            case 'rating':
                $query->orderBy('rating_cache', 'desc')->orderBy('reviews_count', 'desc');
                break;
            case 'newest':
                $query->latest();
                break;
            case 'relevance':
            default:
                $query->latest();
                break;
        }

        $products = $query->paginate(24)->withQueryString();

        // Active categories and brands with published products for filter sidebar
        $categories = Category::where('is_active', true)
            ->whereHas('products', function ($q) {
                $q->where('status', 'published');
            })
            ->withCount(['products' => function ($q) {
                $q->where('status', 'published');
            }])
            ->orderBy('order')
            ->get(['id', 'name', 'slug', 'icon']);

        $brands = Brand::where('is_active', true)
            ->whereHas('products', function ($q) {
                $q->where('status', 'published');
            })
            ->withCount(['products' => function ($q) {
                $q->where('status', 'published');
            }])
            ->get(['id', 'name', 'slug']);

        return Inertia::render('search', [
            'products' => $products,
            'categories' => $categories,
            'brands' => $brands,
            'filters' => [
                'q' => $q,
                'category' => $categorySlug,
                'brand' => $brandSlug,
                'min_price' => $minPrice,
                'max_price' => $maxPrice,
                'sort' => $sort,
            ],
        ]);
    }
}
