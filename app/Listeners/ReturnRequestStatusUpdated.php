<?php

namespace App\Listeners;

use App\Events\ReturnRequestStatusUpdated as ReturnRequestStatusUpdatedEvent;
use App\Mail\CustomerReturnStatusMail;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class ReturnRequestStatusUpdated implements ShouldQueue
{
    use InteractsWithQueue;

    /**
     * Handle the ReturnRequestStatusUpdated event.
     */
    public function handle(ReturnRequestStatusUpdatedEvent $event): void
    {
        $returnRequest = $event->returnRequest->loadMissing([
            'user',
            'order',
            'store',
            'items.orderItem.product',
        ]);

        if ($returnRequest->user && ! empty($returnRequest->user->email)) {
            try {
                Mail::to($returnRequest->user->email)->send(
                    new CustomerReturnStatusMail(
                        returnRequest: $returnRequest,
                        status: $event->status,
                        notes: $event->notes
                    )
                );
            } catch (\Throwable $e) {
                Log::error("Failed to send return status email to customer for return #{$returnRequest->return_number}: " . $e->getMessage());
            }
        }
    }
}
