<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Store;
use App\Models\StoreReview;
use App\Notifications\VendorAlertNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class StoreReviewController extends Controller
{
    /**
     * Submit a customer rating and review for a vendor storefront.
     */
    public function store(Request $request, Store $store): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['nullable', 'string', 'max:2000'],
            'order_id' => ['nullable', 'exists:orders,id'],
        ]);

        $review = StoreReview::updateOrCreate(
            [
                'store_id' => $store->id,
                'user_id' => $user->id,
            ],
            [
                'order_id' => $validated['order_id'] ?? null,
                'rating' => $validated['rating'],
                'comment' => $validated['comment'] ?? null,
                'is_approved' => true,
            ]
        );

        // Notify store vendor
        $vendor = $store->user;
        if ($vendor) {
            $storeName = is_array($store->name) ? ($store->name['en'] ?? 'Store') : $store->name;
            $vendor->notify(new VendorAlertNotification(
                type: 'new_store_review',
                title: "New {$validated['rating']}-Star Store Review",
                message: "{$user->name} left a review on {$storeName}.",
                url: "/stores/{$store->slug}",
                meta: ['store_id' => $store->id, 'rating' => $validated['rating']]
            ));
        }

        return back()->with('success', 'Thank you! Your seller rating has been submitted.');
    }

    /**
     * Store owner replies to a customer review.
     */
    public function reply(Request $request, StoreReview $review): RedirectResponse
    {
        $user = $request->user();
        $store = $review->store;

        if (!$store || $store->user_id !== $user->id) {
            abort(403, 'Unauthorized to reply to this store review.');
        }

        $validated = $request->validate([
            'vendor_reply' => ['required', 'string', 'max:2000'],
        ]);

        $review->update([
            'vendor_reply' => $validated['vendor_reply'],
            'vendor_replied_at' => now(),
        ]);

        return back()->with('success', 'Your reply has been posted.');
    }
}
