import { useState, useEffect, useRef, useCallback } from 'react';
import { router } from '@inertiajs/react';
import { toast } from 'sonner';

export interface NotificationItem {
    id: string;
    type: string;
    title: string;
    message: string;
    url: string;
    read: boolean;
    created_at: string;
    timestamp?: number;
}

export interface NotificationsPayload {
    unreadCount: number;
    list: NotificationItem[];
}

// Synthesize an elegant, subtle notification chime without external mp3 files
function playNotificationChime() {
    try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioContextClass) return;
        const ctx = new AudioContextClass();
        const now = ctx.currentTime;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        // Ascending harmonic chime: 523.25Hz (C5) -> 783.99Hz (G5)
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.12);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.18, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.38);
    } catch {
        // Audio playback may be restricted before first user interaction; ignore silently
    }
}

export function useRealtimeNotifications(initialData?: NotificationsPayload | null) {
    const [notifications, setNotifications] = useState<NotificationItem[]>(initialData?.list || []);
    const [unreadCount, setUnreadCount] = useState<number>(initialData?.unreadCount || 0);
    const [hasPulse, setHasPulse] = useState(false);

    // Keep track of the latest known notification id
    const latestKnownIdRef = useRef<string | null>(initialData?.list?.[0]?.id || null);
    const previousUnreadCountRef = useRef<number>(initialData?.unreadCount || 0);

    // Update if Inertia page props change
    useEffect(() => {
        if (initialData) {
            setNotifications(initialData.list || []);
            setUnreadCount(initialData.unreadCount || 0);
            if (initialData.list?.[0]?.id) {
                latestKnownIdRef.current = initialData.list[0].id;
            }
            previousUnreadCountRef.current = initialData.unreadCount || 0;
        }
    }, [initialData]);

    // Polling function
    const checkNotifications = useCallback(async () => {
        if (typeof document !== 'undefined' && document.hidden) {
            return; // Skip polling when tab is inactive to save battery/bandwidth
        }

        try {
            const res = await fetch('/notifications/unread', {
                headers: {
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });

            if (!res.ok) return;

            const data = await res.json();
            const serverUnreadCount: number = data.unreadCount ?? 0;
            const serverList: NotificationItem[] = data.notifications ?? [];
            const latestItem: NotificationItem | undefined = data.latestNotification;

            // Check if a brand-new notification arrived
            if (
                latestItem &&
                latestItem.id !== latestKnownIdRef.current &&
                !latestItem.read &&
                serverUnreadCount > previousUnreadCountRef.current
            ) {
                // Play subtle chime
                playNotificationChime();

                // Trigger bell animation
                setHasPulse(true);
                setTimeout(() => setHasPulse(false), 3000);

                // Show interactive toast
                toast(latestItem.title, {
                    description: latestItem.message,
                    action: {
                        label: 'Open',
                        onClick: () => router.visit(latestItem.id ? `/notifications/${latestItem.id}/go` : latestItem.url),
                    },
                    duration: 6500,
                });
            }

            // Sync state
            setUnreadCount(serverUnreadCount);
            setNotifications(serverList);
            previousUnreadCountRef.current = serverUnreadCount;
            if (latestItem) {
                latestKnownIdRef.current = latestItem.id;
            }
        } catch {
            // Ignore network dropouts gracefully
        }
    }, []);

    // Set up polling interval (every 4.5 seconds)
    useEffect(() => {
        const interval = setInterval(checkNotifications, 4500);

        // Immediate check when returning to active tab
        const handleVisibilityChange = () => {
            if (!document.hidden) {
                checkNotifications();
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            clearInterval(interval);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [checkNotifications]);

    // Optimistic read actions
    const markAsRead = useCallback((id: string, redirectUrl?: string) => {
        setNotifications((prev) =>
            prev.map((item) => (item.id === id ? { ...item, read: true } : item))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));

        router.patch(`/notifications/${id}/read`, {}, {
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => {
                if (redirectUrl) router.visit(redirectUrl);
            },
        });
    }, []);

    const markAllAsRead = useCallback(() => {
        setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
        setUnreadCount(0);
        router.post('/notifications/mark-all-read', {}, { preserveState: true, preserveScroll: true });
    }, []);

    return {
        notifications,
        unreadCount,
        hasPulse,
        markAsRead,
        markAllAsRead,
        refresh: checkNotifications,
    };
}
