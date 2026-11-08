<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class AdminAlertNotification extends Notification
{
    use Queueable;

    /**
     * Create a new notification instance.
     *
     * @param string $type The notification category (e.g. store_created, product_created, review_created)
     * @param string $title Short title for display
     * @param string $message Descriptive notification message
     * @param string $url Target redirect URL for the admin action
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
