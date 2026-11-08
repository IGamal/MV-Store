<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    /**
     * Real-time polling endpoint returning live unread notifications and counts.
     */
    public function realtimeUnread(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['unreadCount' => 0, 'notifications' => []], 401);
        }

        $unreadCount = $user->unreadNotifications()->count();
        $notifications = $user->notifications()
            ->latest()
            ->take(15)
            ->get()
            ->map(fn ($n) => [
                'id' => $n->id,
                'type' => $n->data['type'] ?? 'general',
                'title' => $n->data['title'] ?? 'Notification',
                'message' => $n->data['message'] ?? '',
                'url' => $n->data['url'] ?? '#',
                'read' => ! is_null($n->read_at),
                'created_at' => $n->created_at->diffForHumans(),
                'timestamp' => $n->created_at->timestamp,
            ]);

        $latestNotification = $notifications->first();

        return response()->json([
            'unreadCount' => $unreadCount,
            'latestNotification' => $latestNotification,
            'notifications' => $notifications,
        ]);
    }
    /**
     * Mark a specific notification as read and redirect directly to its target URL.
     */
    public function go(Request $request, string $id): RedirectResponse
    {
        $notification = $request->user()->notifications()->where('id', $id)->first();

        if ($notification) {
            $notification->markAsRead();
            $redirectUrl = $notification->data['url'] ?? null;
            if ($redirectUrl && is_string($redirectUrl) && str_starts_with($redirectUrl, '/')) {
                return redirect($redirectUrl);
            }
        }

        return redirect()->back();
    }

    /**
     * Mark a specific notification as read and optionally redirect to its target URL.
     */
    public function markAsRead(Request $request, string $id): RedirectResponse
    {
        $notification = $request->user()->notifications()->where('id', $id)->first();

        if ($notification) {
            $notification->markAsRead();
        }

        $redirectUrl = $request->input('redirect_url');
        if ($redirectUrl && is_string($redirectUrl) && str_starts_with($redirectUrl, '/')) {
            return redirect($redirectUrl);
        }

        return redirect()->back();
    }

    /**
     * Mark all unread notifications for the authenticated user as read.
     */
    public function markAllAsRead(Request $request): RedirectResponse
    {
        $request->user()->unreadNotifications->markAsRead();

        return redirect()->back()->with('status', 'All notifications marked as read.');
    }
}
