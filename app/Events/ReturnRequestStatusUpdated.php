<?php

namespace App\Events;

use App\Models\ReturnRequest;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ReturnRequestStatusUpdated
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    /**
     * Create a new event instance.
     *
     * @param ReturnRequest $returnRequest The return request whose status has changed
     * @param string $status The new status (approved, rejected, in_transit, received, completed, cancelled)
     * @param string|null $notes Optional notes or resolution reason from vendor or admin
     */
    public function __construct(
        public ReturnRequest $returnRequest,
        public string $status,
        public ?string $notes = null
    ) {
    }
}
