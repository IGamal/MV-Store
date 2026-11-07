<?php

namespace App\Listeners;

use App\Events\OrderStatusUpdated as OrderStatusUpdatedEvent;
use App\Mail\OrderStatusMail;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class OrderStatusUpdated implements ShouldQueue
{
    use InteractsWithQueue;

    /**
     * Handle the OrderStatusUpdated event.
     */
    public function handle(OrderStatusUpdatedEvent $event): void
    {
        $order = $event->order->loadMissing('user');

        if ($order->user && ! empty($order->user->email)) {
            try {
                Mail::to($order->user->email)->send(
                    new OrderStatusMail(
                        order: $order,
                        status: $event->status,
                        orderItem: $event->orderItem,
                        store: $event->store
                    )
                );
            } catch (\Throwable $e) {
                Log::error("Failed to send order status email for order #{$order->order_number}: " . $e->getMessage());
            }
        }
    }
}
