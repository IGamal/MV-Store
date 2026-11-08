<?php

namespace App\Notifications;

use App\Models\ReturnRequest;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class VendorReturnRequestNotification extends Notification implements ShouldQueue
{
    use Queueable;

    /**
     * Create a new notification instance.
     *
     * @param ReturnRequest $returnRequest
     */
    public function __construct(public ReturnRequest $returnRequest)
    {
    }

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        $storeName = $this->returnRequest->store
            ? (is_array($this->returnRequest->store->name)
                ? ($this->returnRequest->store->name['en'] ?? reset($this->returnRequest->store->name))
                : (string) $this->returnRequest->store->name)
            : 'Your Store';

        $customerName = $this->returnRequest->user->name ?? 'Customer';
        $orderNumber = $this->returnRequest->order->order_number ?? 'Order';
        $refundAmount = number_format((float) $this->returnRequest->refund_amount, 2);
        $reasonFormatted = ucwords(str_replace('_', ' ', $this->returnRequest->reason));
        $resolutionFormatted = ucwords(str_replace('_', ' ', $this->returnRequest->preferred_resolution));

        $mail = (new MailMessage)
            ->subject("Customer Return Request #{$this->returnRequest->return_number} - {$storeName}")
            ->greeting("Hello {$notifiable->name}!")
            ->line("A customer has submitted a return request for items purchased from **{$storeName}**.")
            ->line("**Return Number:** #{$this->returnRequest->return_number}")
            ->line("**Original Order:** #{$orderNumber}")
            ->line("**Customer:** {$customerName}")
            ->line("**Reason:** {$reasonFormatted}")
            ->line("**Preferred Resolution:** {$resolutionFormatted}")
            ->line("**Requested Refund Amount:** \${$refundAmount}");

        if ($this->returnRequest->customer_notes) {
            $mail->line("**Customer Notes:** {$this->returnRequest->customer_notes}");
        }

        $mail->line('---')
            ->line('**Returned Items:**');

        foreach ($this->returnRequest->items as $item) {
            $prodName = $item->orderItem?->product_name
                ? (is_array($item->orderItem->product_name)
                    ? ($item->orderItem->product_name['en'] ?? reset($item->orderItem->product_name))
                    : $item->orderItem->product_name)
                : 'Product';

            $mail->line("• {$prodName} (Qty: {$item->quantity}) — Condition: " . ucfirst($item->condition));
        }

        $mail->line('---')
            ->line('Please review this return request in your Vendor Portal and choose to approve or reject.')
            ->action('Review Return in Portal', url("/vendor/returns/{$this->returnRequest->return_number}"))
            ->line('Thank you for selling on MV-Store!');

        return $mail;
    }

    /**
     * Get the array representation of the notification for the database.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $storeName = $this->returnRequest->store
            ? (is_array($this->returnRequest->store->name)
                ? ($this->returnRequest->store->name['en'] ?? reset($this->returnRequest->store->name))
                : (string) $this->returnRequest->store->name)
            : 'Your Store';

        $customerName = $this->returnRequest->user->name ?? 'Customer';
        $orderNumber = $this->returnRequest->order->order_number ?? 'Order';
        $refundAmount = number_format((float) $this->returnRequest->refund_amount, 2);

        return [
            'type' => 'return_request_created',
            'return_id' => $this->returnRequest->id,
            'return_number' => $this->returnRequest->return_number,
            'order_number' => $orderNumber,
            'store_id' => $this->returnRequest->store_id,
            'store_name' => $storeName,
            'refund_amount' => (float) $this->returnRequest->refund_amount,
            'customer_name' => $customerName,
            'title' => "Return Request #{$this->returnRequest->return_number}",
            'message' => "Customer {$customerName} requested a return for Order #{$orderNumber} (\${$refundAmount}).",
            'url' => "/vendor/returns/{$this->returnRequest->return_number}",
        ];
    }
}
