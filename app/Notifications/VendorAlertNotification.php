<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class VendorAlertNotification extends Notification
{
    use Queueable;

    /**
     * Create a new notification instance for vendors.
     *
     * @param string $type The notification category (e.g. product_approved, product_declined, store_status_updated)
     * @param string $title Short title for display
     * @param string $message Descriptive notification message
     * @param string $url Target redirect URL for vendor portal
     * @param array<string, mixed> $meta Additional context parameters
     */
    public function __construct(
        public string $type,
        public string $title,
        public string $message,
        public string $url,
        public array $meta = []
    ) {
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
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'type' => $this->type,
            'title' => $this->title,
            'message' => $this->message,
            'url' => $this->url,
            'meta' => $this->meta,
        ];
    }
}
