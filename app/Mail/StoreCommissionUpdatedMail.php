<?php

namespace App\Mail;

use App\Models\Store;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class StoreCommissionUpdatedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    /**
     * Create a new message instance.
     */
    public function __construct(
        public Store $store,
        public float $oldCommissionRate,
        public float $newCommissionRate,
        public ?string $note = null,
        public ?string $changedBy = null
    ) {
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        $storeName = is_array($this->store->name)
            ? ($this->store->name['en'] ?? reset($this->store->name))
            : (string) $this->store->name;

        return new Envelope(
            subject: "Platform Commission Update: \"{$storeName}\" ({$this->newCommissionRate}%) - MV-Store",
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.store-commission-updated',
            with: [
                'store' => $this->store->loadMissing('user'),
                'oldCommissionRate' => $this->oldCommissionRate,
                'newCommissionRate' => $this->newCommissionRate,
                'note' => $this->note,
                'changedBy' => $this->changedBy,
            ],
        );
    }
}
