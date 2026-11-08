<?php

namespace App\Services;

use App\Models\User;
use App\Notifications\AdminAlertNotification;
use Illuminate\Support\Facades\Log;

class AdminNotificationService
{
    /**
     * Dispatch an in-app database notification to all administrator users.
     *
     * @param string $type The notification category
     * @param string $title Short title for display
     * @param string $message Descriptive notification message
     * @param string $url Target redirect URL for the admin action
     * @param array<string, mixed> $meta Additional context parameters
     */
    public static function notifyAllAdmins(
        string $type,
        string $title,
        string $message,
        string $url,
        array $meta = []
    ): void {
        try {
            $admins = User::where('role', User::ROLE_ADMIN)->get();

            foreach ($admins as $admin) {
                $admin->notify(new AdminAlertNotification(
                    type: $type,
                    title: $title,
                    message: $message,
                    url: $url,
                    meta: $meta
                ));
            }
        } catch (\Throwable $e) {
            Log::error("Failed to notify admins ({$type}): " . $e->getMessage());
        }
    }
}
