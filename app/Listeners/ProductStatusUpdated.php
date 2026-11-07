<?php

namespace App\Listeners;

use App\Events\ProductStatusUpdated as ProductStatusUpdatedEvent;
use App\Mail\ProductStatusMail;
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
    }
}
