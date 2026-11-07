<?php

namespace App\Mail;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Store;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class OrderStatusMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    /**
     * Create a new message instance.
     */
    public function __construct(
        public Order $order,
        public string $status,
        public ?OrderItem $orderItem = null,
        public ?Store $store = null
    ) {
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        $storeName = $this->store
            ? (is_array($this->store->name) ? ($this->store->name['en'] ?? reset($this->store->name)) : $this->store->name)
            : 'Merchant';

        $subjectMap = [
            'processing' => "Order #{$this->order->order_number} Accepted by {$storeName}",
            'shipped' => "Your Order #{$this->order->order_number} Has Been Shipped! 🚀",
            'cancelled' => "Order #{$this->order->order_number} Update: Item Declined",
            'declined' => "Order #{$this->order->order_number} Update: Item Declined",
            'delivered' => "Order #{$this->order->order_number} Delivered!",
        ];

        $subject = $subjectMap[$this->status] ?? "Order #{$this->order->order_number} Status Update: " . ucfirst($this->status);

        return new Envelope(
            subject: $subject . ' - MV-Store',
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.order-status',
            with: [
                'order' => $this->order->loadMissing('user'),
                'status' => $this->status,
                'orderItem' => $this->orderItem,
                'store' => $this->store,
            ],
        );
    }

    /**
     * Get the attachments for the message.
     */
    public function attachments(): array
    {
        return [];
    }
}
