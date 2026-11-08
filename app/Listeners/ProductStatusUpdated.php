<?php

namespace App\Listeners;

use App\Events\ProductStatusUpdated as ProductStatusUpdatedEvent;
use App\Mail\ProductStatusMail;
use App\Notifications\VendorAlertNotification;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class ProductStatusUpdated implements ShouldQueue
{
    use InteractsWithQueue;

    /**
     * Handle the ProductStatusUpdated event.
     */
    public function handle(ProductStatusUpdatedEvent $event): void
    {
        $product = $event->product->loadMissing(['store.user', 'category', 'brand']);
        $vendor = $product->store?->user;
        $vendorEmail = $vendor?->email ?? $product->store?->email;

        if (! empty($vendorEmail)) {
            try {
                Mail::to($vendorEmail)->send(
                    new ProductStatusMail(
                        product: $product,
                        status: $event->status,
                        reason: $event->reason
                    )
                );
            } catch (\Throwable $e) {
                Log::error("Failed to send product status email for product #{$product->id} ({$product->slug}): " . $e->getMessage());
            }
        }

        // Send in-app database notification to the vendor
        if ($vendor) {
            $prodName = is_array($product->name) ? ($product->name['en'] ?? reset($product->name)) : (string) $product->name;
            if ($event->status === 'published') {
                $vendor->notify(new VendorAlertNotification(
                    type: 'product_approved',
                    title: "Product Approved: {$prodName}",
                    message: "Your product '{$prodName}' has been approved and published to the live storefront.",
                    url: '/vendor/products',
                    meta: ['product_id' => $product->id, 'status' => 'published']
                ));
            } elseif ($event->status === 'declined') {
                $reasonText = $event->reason ? " Reason: {$event->reason}" : '';
                $vendor->notify(new VendorAlertNotification(
                    type: 'product_declined',
                    title: "Product Declined: {$prodName}",
                    message: "Your product '{$prodName}' was declined.{$reasonText}",
                    url: '/vendor/products',
                    meta: ['product_id' => $product->id, 'status' => 'declined', 'reason' => $event->reason]
                ));
            }
        }
    }
}
