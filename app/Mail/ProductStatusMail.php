<?php

namespace App\Mail;

use App\Models\Product;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ProductStatusMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    /**
     * Create a new message instance.
     */
    public function __construct(
        public Product $product,
        public string $status,
        public ?string $reason = null
    ) {
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        $productName = is_array($this->product->name)
            ? ($this->product->name['en'] ?? reset($this->product->name))
            : (string) $this->product->name;

        $subjectMap = [
            'published' => "Product Approved: \"{$productName}\" is Now Live! 🎉",
            'declined' => "Product Submission Declined: \"{$productName}\"",
        ];

        $subject = $subjectMap[$this->status] ?? "Product Status Update: \"{$productName}\" - " . ucfirst($this->status);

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
            view: 'emails.product-status',
            with: [
                'product' => $this->product->loadMissing(['store.user', 'category', 'brand']),
                'status' => $this->status,
                'reason' => $this->reason,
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
