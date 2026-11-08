<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Review;
use App\Services\AdminNotificationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
    /**
     * Store a new product review (defaults to pending admin approval).
     */
    public function store(Request $request, Product $product): RedirectResponse
    {
        $validated = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['required', 'string', 'min:5', 'max:2000'],
        ]);

        $userId = $request->user()->id;

        // Check if user already submitted a review
        $review = Review::updateOrCreate(
            [
                'product_id' => $product->id,
                'user_id' => $userId,
            ],
            [
                'rating' => $validated['rating'],
                'comment' => $validated['comment'],
                'is_approved' => false, // Requires admin approval
            ]
        );

        $this->updateProductRatingCache($product);

        $prodName = is_array($product->name) ? ($product->name['en'] ?? reset($product->name)) : $product->name;
        AdminNotificationService::notifyAllAdmins(
            type: 'review_created',
            title: "New Review Pending Moderation",
            message: "Customer {$request->user()->name} submitted a {$validated['rating']}-star review for '{$prodName}'.",
            url: '/admin/reviews',
            meta: ['review_id' => $review->id, 'product_id' => $product->id, 'rating' => $validated['rating']]
        );

        return back()->with('success', 'Your review has been submitted and is pending administrator approval.');
    }

    /**
     * Update an existing review created by the authenticated user.
     */
    public function update(Request $request, Review $review): RedirectResponse
    {
        if ($review->user_id !== $request->user()->id && ! $request->user()->isAdmin()) {
            abort(403, 'Unauthorized action.');
        }

        $validated = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['required', 'string', 'min:5', 'max:2000'],
        ]);

        $review->update([
            'rating' => $validated['rating'],
            'comment' => $validated['comment'],
            'is_approved' => false, // Set back to pending after edit
        ]);

        $this->updateProductRatingCache($review->product);

        $prodName = is_array($review->product?->name)
            ? ($review->product->name['en'] ?? reset($review->product->name))
            : ($review->product?->name ?? 'Product');
        AdminNotificationService::notifyAllAdmins(
            type: 'review_updated',
            title: "Review Edited Pending Moderation",
            message: "Customer {$request->user()->name} updated their review for '{$prodName}'.",
            url: '/admin/reviews',
            meta: ['review_id' => $review->id, 'product_id' => $review->product_id]
        );

        return back()->with('success', 'Review updated and submitted for moderation.');
    }

    /**
     * Delete a review.
     */
    public function destroy(Request $request, Review $review): RedirectResponse
    {
        if ($review->user_id !== $request->user()->id && ! $request->user()->isAdmin()) {
            abort(403, 'Unauthorized action.');
        }

        $product = $review->product;
        $review->delete();

        $this->updateProductRatingCache($product);

        return back()->with('success', 'Review deleted successfully.');
    }

    /**
     * Helper to re-compute product rating cache from approved reviews.
     */
    protected function updateProductRatingCache(Product $product): void
    {
        $approvedReviews = $product->reviews()->where('is_approved', true);
        $count = $approvedReviews->count();
        $avg = $count > 0 ? (float) $approvedReviews->avg('rating') : 0.0;

        $product->update([
            'rating_cache' => round($avg, 2),
            'reviews_count' => $count,
        ]);
    }
}
