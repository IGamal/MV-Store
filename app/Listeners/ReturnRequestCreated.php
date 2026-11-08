<?php

namespace App\Listeners;

use App\Events\ReturnRequestCreated as ReturnRequestCreatedEvent;
use App\Mail\CustomerReturnRequestCreatedMail;
use App\Notifications\VendorReturnRequestNotification;
use App\Services\AdminNotificationService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class ReturnRequestCreated implements ShouldQueue
{
    use InteractsWithQueue;

    /**
     * Handle the ReturnRequestCreated event.
     */
    public function handle(ReturnRequestCreatedEvent $event): void
    {
        $returnRequest = $event->returnRequest->loadMissing([
            'user',
            'order',
            'store.user',
            'items.orderItem.product',
        ]);

        // 1. Send Confirmation Email to the Customer
        if ($returnRequest->user && ! empty($returnRequest->user->email)) {
            try {
                Mail::to($returnRequest->user->email)->send(
                    new CustomerReturnRequestCreatedMail($returnRequest)
                );
            } catch (\Throwable $e) {
                Log::error("Failed to send return confirmation email to customer for return #{$returnRequest->return_number}: " . $e->getMessage());
            }
        }

        // 2. Send Notification (Database & Email) to the Vendor who owns the store
        $vendor = $returnRequest->store?->user;
        if ($vendor) {
            try {
                $vendor->notify(new VendorReturnRequestNotification($returnRequest));
            } catch (\Throwable $e) {
                Log::error("Failed to notify vendor #{$vendor->id} for return #{$returnRequest->return_number}: " . $e->getMessage());
            }
        }

        // 3. Notify All Administrators
        AdminNotificationService::notifyAllAdmins(
            type: 'return_requested',
            title: "New Return Request #{$returnRequest->return_number}",
            message: "Customer " . ($returnRequest->user->name ?? 'Customer') . " requested return of $" . number_format((float) $returnRequest->refund_amount, 2) . " for order #" . ($returnRequest->order->order_number ?? '') . ".",
            url: '/admin/returns',
            meta: ['return_id' => $returnRequest->id, 'return_number' => $returnRequest->return_number]
        );
    }
}
