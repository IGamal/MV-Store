<?php

namespace App\Events;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Store;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class OrderStatusUpdated
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    /**
     * Create a new event instance.
     *
     * @param Order $order The order whose status has changed
     * @param string $status The new status (processing, shipped, cancelled, declined, delivered)
     * @param OrderItem|null $orderItem The specific order item if updated at item level
     * @param Store|null $store The vendor store updating the order status
     */
    public function __construct(
        public Order $order,
        public string $status,
        public ?OrderItem $orderItem = null,
        public ?Store $store = null
    ) {
    }
}
