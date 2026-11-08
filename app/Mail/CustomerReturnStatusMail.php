<?php

namespace App\Mail;

use App\Models\ReturnRequest;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class CustomerReturnStatusMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    /**
     * Create a new message instance.
     *
     * @param ReturnRequest $returnRequest
     * @param string $status
     * @param string|null $notes
     */
    public function __construct(
        public ReturnRequest $returnRequest,
        public string $status,
        public ?string $notes = null
    ) {
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        $subjectMap = [
            'approved' => "Your Return Request #{$this->returnRequest->return_number} Has Been Approved! 🎉",
            'rejected' => "Update on Return Request #{$this->returnRequest->return_number}: Declined",
            'in_transit' => "Return #{$this->returnRequest->return_number} Is Now In Transit 🚚",
            'received' => "Return #{$this->returnRequest->return_number} Received at Facility 📦",
            'completed' => "Return #{$this->returnRequest->return_number} Completed & Refund Issued! 💰",
            'cancelled' => "Return Request #{$this->returnRequest->return_number} Cancelled",
        ];

        $subject = $subjectMap[$this->status] ?? "Return #{$this->returnRequest->return_number} Status Updated: " . ucfirst($this->status);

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
            view: 'emails.return-status',
            with: [
                'returnRequest' => $this->returnRequest->loadMissing(['user', 'order', 'store', 'items.orderItem.product']),
                'status' => $this->status,
                'notes' => $this->notes,
            ],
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
