<?php

namespace App\Mail;

use App\Models\Review;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class CustomerReviewStatusMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    /**
     * Create a new message instance.
     *
     * @param Review $review
     * @param string $status 'approved' or 'deleted'
     * @param string|null $productName
     */
    public function __construct(
        public Review $review,
        public string $status,
        public ?string $productName = null
    ) {
        if (! $this->productName && $this->review->product) {
            $pName = $this->review->product->name;
            $this->productName = is_array($pName) ? ($pName['en'] ?? reset($pName)) : (string) $pName;
        }
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        $subject = $this->status === 'approved'
            ? "Your Review for \"{$this->productName}\" has been Approved! ⭐"
            : "Update Regarding Your Review for \"{$this->productName}\"";

        return new Envelope(
            subject: $subject,
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.review-status',
        );
    }

    /**
     * Get the attachments for the message.
     *
     * @return array<int, \Illuminate\Mail\Mailables\Attachment>
     */
    public function attachments(): array
    {
        return [];
    }
}
