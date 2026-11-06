<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Review;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    /**
     * Display the specified product with variants and approved reviews.
     */
    public function show(Request $request, string $slug): Response
    {
        $product = Product::with([
            'store:id,name,slug,logo,status,balance,commission_rate',
            'category:id,name,slug,icon',
            'brand:id,name,slug,website',
            'images' => fn ($q) => $q->orderBy('order')->orderBy('is_primary', 'desc'),
        ])
        ->where('slug', $slug)
        ->firstOrFail();

        // Approved reviews for everyone to see
        $approvedReviews = Review::with(['user:id,name,avatar'])
            ->where('product_id', $product->id)
            ->where('is_approved', true)
            ->latest()
            ->get();

        // If user is authenticated, also check if they have a review (approved or pending)
        $userReview = null;
        if ($request->user()) {
            $userReview = Review::with(['user:id,name,avatar'])
                ->where('product_id', $product->id)
                ->where('user_id', $request->user()->id)
                ->first();
        }

        // Related products in the same category or store
        $relatedProducts = Product::with(['store:id,name,slug', 'category:id,name,slug'])
            ->whereIn('status', ['published', 'active'])
            ->where('id', '!=', $product->id)
            ->where(function ($q) use ($product) {
                $q->where('category_id', $product->category_id)
                  ->orWhere('store_id', $product->store_id);
            })
            ->take(4)
            ->get(['id', 'store_id', 'category_id', 'name', 'slug', 'price', 'compare_at_price', 'rating_cache', 'reviews_count', 'stock_quantity', 'thumbnail']);

        return Inertia::render('products/show', [
            'product' => $product,
            'reviews' => $approvedReviews,
            'userReview' => $userReview,
            'relatedProducts' => $relatedProducts,
        ]);
    }
}
