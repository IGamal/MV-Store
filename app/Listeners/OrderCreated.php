<?php

namespace App\Listeners;

use App\Events\OrderCreated as OrderCreatedEvent;
use App\Mail\OrderConfirmationMail;
use App\Notifications\VendorOrderCreatedNotification;
use App\Services\AdminNotificationService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class OrderCreated implements ShouldQueue
{
    use InteractsWithQueue;

    /**
     * Handle the OrderCreated event.
     */
    public function handle(OrderCreatedEvent $event): void
    {
        $order = $event->order->loadMissing(['user', 'items.store.user', 'items.product']);

        // 1. Send Order Confirmation Email to the Customer
        if ($order->user && ! empty($order->user->email)) {
            try {
                Mail::to($order->user->email)->send(new OrderConfirmationMail($order));
            } catch (\Throwable $e) {
                Log::error("Failed to send order confirmation email for order #{$order->order_number}: " . $e->getMessage());
            }
        }

        // 2. Notify Each Vendor Whose Products Were Ordered (Single notification per vendor per order)
        $itemsByVendor = $order->items->groupBy(fn ($item) => $item->store?->user_id);

        foreach ($itemsByVendor as $vendorUserId => $items) {
            $store = $items->first()?->store;
            $vendor = $store?->user;

            if ($vendor) {
                try {
                    $vendor->notify(new VendorOrderCreatedNotification($order, $store, $items));
                } catch (\Throwable $e) {
                    Log::error("Failed to notify vendor #{$vendor->id} for order #{$order->order_number}: " . $e->getMessage());
                }
            }
        }

        // 3. Notify All Administrators
        AdminNotificationService::notifyAllAdmins(
            type: 'order_created',
            title: "New Customer Order #{$order->order_number}",
            message: "Customer " . ($order->user->name ?? 'Customer') . " placed order #{$order->order_number} totaling $" . number_format((float) $order->total, 2) . ".",
            url: "/admin/orders/{$order->order_number}",
            meta: ['order_id' => $order->id, 'order_number' => $order->order_number]
        );
    }
}
