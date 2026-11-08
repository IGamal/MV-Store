<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Mail\CustomerReviewStatusMail;
use App\Models\Product;
use App\Models\Review;
use App\Notifications\VendorAlertNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Inertia\Response;

class AdminReviewController extends Controller
{
    /**
     * Display a listing of all customer reviews with approval statuses.
     */
    public function index(): Response
    {
        $reviews = Review::with([
            'user:id,name,email,avatar',
            'product:id,name,slug,thumbnail',
        ])
        ->latest()
        ->get();

        $pendingCount = Review::where('is_approved', false)->count();

        return Inertia::render('admin/reviews/index', [
            'reviews' => $reviews,
            'pendingCount' => $pendingCount,
        ]);
    }

    /**
     * Toggle the approval status of a review.
     */
    public function toggleApproval(Review $review): RedirectResponse
    {
        $review->loadMissing(['user', 'product.store.user']);

        $review->update([
            'is_approved' => ! $review->is_approved,
        ]);

        $this->updateProductRatingCache($review->product);

        // Notify customer when their review is approved
        if ($review->is_approved && $review->user && ! empty($review->user->email)) {
            try {
                Mail::to($review->user->email)->send(new CustomerReviewStatusMail($review, 'approved'));
            } catch (\Throwable $e) {
                Log::error("Failed to send review approval email: " . $e->getMessage());
            }
        }

        // Notify vendor when a review on their product is approved
        if ($review->is_approved && $review->product) {
            $vendor = $review->product->store?->user;
            if ($vendor) {
                $prodName = is_array($review->product->name)
                    ? ($review->product->name['en'] ?? reset($review->product->name))
                    : (string) $review->product->name;
                $vendor->notify(new VendorAlertNotification(
                    type: 'review_approved',
                    title: "New Review on {$prodName}",
                    message: "Customer " . ($review->user->name ?? 'Verified Buyer') . " left a {$review->rating}-star review on '{$prodName}'.",
                    url: '/vendor/products',
                    meta: ['review_id' => $review->id, 'product_id' => $review->product_id, 'rating' => $review->rating]
                ));
            }
        }

        return back()->with('success', $review->is_approved ? 'Review approved and published.' : 'Review marked as pending moderation.');
    }

    /**
     * Update review contents (e.g. moderate profanity).
     */
    public function update(Request $request, Review $review): RedirectResponse
    {
        $validated = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['required', 'string', 'min:5', 'max:2000'],
            'is_approved' => ['required', 'boolean'],
        ]);

        $review->update($validated);
        $this->updateProductRatingCache($review->product);

        return back()->with('success', 'Review updated.');
    }

    /**
     * Remove the review from storage.
     */
    public function destroy(Review $review): RedirectResponse
    {
        $review->loadMissing(['user', 'product']);
        $product = $review->product;
        $user = $review->user;

        // Notify customer when their review is deleted
        if ($user && ! empty($user->email)) {
            try {
                Mail::to($user->email)->send(new CustomerReviewStatusMail($review, 'deleted'));
            } catch (\Throwable $e) {
                Log::error("Failed to send review deletion email: " . $e->getMessage());
            }
        }

        $review->delete();

        $this->updateProductRatingCache($product);

        return back()->with('success', 'Review permanently removed.');
    }

    /**
     * Re-calculate product's rating cache and count from approved reviews only.
     */
    protected function updateProductRatingCache(?Product $product): void
    {
        if (! $product) {
            return;
        }

        $approvedReviews = $product->reviews()->where('is_approved', true);
        $count = $approvedReviews->count();
        $avg = $count > 0 ? (float) $approvedReviews->avg('rating') : 0.0;

        $product->update([
            'rating_cache' => round($avg, 2),
            'reviews_count' => $count,
        ]);
    }
}
