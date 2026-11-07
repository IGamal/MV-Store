<?php

namespace App\Events;

use App\Models\Product;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ProductStatusUpdated
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    /**
     * Create a new event instance.
     *
     * @param Product $product The product whose status changed
     * @param string $status The new status ('published' or 'declined')
     * @param string|null $reason Optional notes or decline reason from admin
     */
    public function __construct(
        public Product $product,
        public string $status,
        public ?string $reason = null
    ) {
    }
}
