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
    meta?: Record<string, any>;
}

export interface NotificationsPayload {
    unreadCount: number;
    list: NotificationItem[];
}

// Synthesize an elegant, subtle notification chime without external mp3 files
export function localizeNotificationTitle(item: NotificationItem | { type?: string; title?: string; message?: string } | undefined, isRtl: boolean): string {
    if (!item) return '';
    if (!isRtl) return item.title || '';
    const title = item.title || '';

    // Goodwill credit titles
    const goodwillApproved = title.match(/^Goodwill Credit Approved(?:\s*\((.*?)\))?/i);
    if (goodwillApproved) {
        return goodwillApproved[1] ? `تمت الموافقة على رصيد الترضية (${goodwillApproved[1]})` : 'تمت الموافقة على رصيد الترضية';
    }
    if (title.toLowerCase().includes('goodwill credit') && (title.toLowerCase().includes('reject') || title.toLowerCase().includes('decline'))) {
        return 'تم رفض طلب رصيد الترضية';
    }
    if (title.toLowerCase().includes('goodwill credit received')) {
        return 'تم استلام رصيد الترضية في محفظتك';
    }

    if (title.startsWith('New Order #')) {
        return `طلب جديد #${title.replace('New Order #', '')}`;
    }
    if (title.startsWith('New Return Request #')) {
        return `طلب استرجاع جديد #${title.replace('New Return Request #', '')}`;
    }
    const prodApprovedMatch = title.match(/^Product Approved(?::\s*(.*))?$/i);
    if (prodApprovedMatch) {
        return prodApprovedMatch[1] ? `تمت الموافقة على المنتج: ${prodApprovedMatch[1]}` : 'تمت الموافقة على المنتج';
    }
    const prodDeclinedMatch = title.match(/^Product (?:Declined|Rejected)(?::\s*(.*))?$/i);
    if (prodDeclinedMatch) {
        return prodDeclinedMatch[1] ? `تم رفض المنتج: ${prodDeclinedMatch[1]}` : 'تم رفض المنتج';
    }
    if (title.toLowerCase().includes('product approved')) {
        return 'تمت الموافقة على المنتج';
    }
    if (title.toLowerCase().includes('product declined') || title.toLowerCase().includes('product rejected')) {
        return 'تم رفض المنتج';
    }
    if (title.toLowerCase().includes('store approved')) {
        return 'تم اعتماد المتجر';
    }
    if (title.toLowerCase().includes('store suspended')) {
        return 'تم تعليق المتجر';
    }
    if (title.toLowerCase().includes('payout request approved') || title.toLowerCase().includes('payout approved')) {
        return 'تمت الموافقة على سحب الأرباح';
    }
    if (title.toLowerCase().includes('payout processed') || title.toLowerCase().includes('payout sent')) {
        return 'تم إرسال وتحويل مبلغ السحب';
    }
    if (title.toLowerCase().includes('payout request') || title.toLowerCase().includes('new payout')) {
        return 'طلب سحب أرباح جديد';
    }
    if (title.toLowerCase().includes('dispute') && (title.toLowerCase().includes('filed') || title.toLowerCase().includes('opened') || title.toLowerCase().includes('new'))) {
        return 'تم فتح نزاع جديد';
    }
    if (title.toLowerCase().includes('dispute resolved') || title.toLowerCase().includes('dispute closed')) {
        return 'تم إغلاق النزاع وحله';
    }
    if (title.toLowerCase().includes('customer inquiry')) {
        return 'استفسار عميل جديد';
    }
    const csInquiryTitleMatch = title.match(/^CS Inquiry on Order #?(\S+)/i);
    if (csInquiryTitleMatch) {
        return `استفسار خدمة العملاء بخصوص الطلب #${csInquiryTitleMatch[1]}`;
    }
    if (/^New [Mm]essage from\s+/i.test(title)) {
        return `رسالة جديدة من ${title.replace(/^New [Mm]essage from\s+/i, '')}`;
    }
    if (title.toLowerCase().includes('new message')) {
        return 'رسالة جديدة';
    }
    if (title.toLowerCase().includes('new review')) {
        return 'تقييم جديد مستلم';
    }
    if (title.toLowerCase().includes('review approved')) {
        return 'تمت الموافقة على التقييم';
    }
    if (title.toLowerCase().includes('order status updated')) {
        return 'تم تحديث حالة الطلب';
    }

    return title;
}

export function localizeNotificationMessage(item: NotificationItem | { type?: string; title?: string; message?: string } | undefined, isRtl: boolean): string {
    if (!item) return '';
    if (!isRtl) return item.message || '';
    const msg = item.message || '';

    // Goodwill credit messages
    const goodwillApproveMsg = msg.match(/^Admin (.*?) approved your credit request for customer (.*?)\.?$/i);
    if (goodwillApproveMsg) {
        return `وافق المسؤول ${goodwillApproveMsg[1]} على طلب الرصيد للعميل ${goodwillApproveMsg[2]}.`;
    }
    const goodwillRejectMsg = msg.match(/^Admin (.*?) declined your credit request(?::\s*(.*))?$/i);
    if (goodwillRejectMsg) {
        const reason = goodwillRejectMsg[2] ? `: ${goodwillRejectMsg[2]}` : '.';
        return `رفض المسؤول ${goodwillRejectMsg[1]} طلب الرصيد الخاص بك${reason}`;
    }
    const goodwillCreditCustomer = msg.match(/You have been credited \$?([\d,.]+) to your store wallet balance for Ticket #?(\S+)\.?/i);
    if (goodwillCreditCustomer) {
        return `تمت إضافة $${goodwillCreditCustomer[1]} إلى رصيد محفظتك بخصوص التذكرة #${goodwillCreditCustomer[2]}.`;
    }

    const csTicketMsg = msg.match(/^Customer Service agent (.*?) opened a ticket regarding your store items\.?/i);
    if (csTicketMsg) {
        return `فتح موظف خدمة العملاء ${csTicketMsg[1]} استفساراً بخصوص منتجات متجرك.`;
    }

    const customerOrderPlaced = msg.match(/Customer (.*?) placed order #?(\S+) totaling \$?([\d,.]+)\.?/i);
    if (customerOrderPlaced) {
        return `قام العميل ${customerOrderPlaced[1]} بتقديم الطلب #${customerOrderPlaced[2]} بإجمالي $${customerOrderPlaced[3]}.`;
    }

    const customerReturnRequested = msg.match(/Customer (.*?) requested a return for Order #?(\S+) \(\$?([\d,.]+)\)\.?/i);
    if (customerReturnRequested) {
        return `طلب العميل ${customerReturnRequested[1]} استرجاعاً للطلب #${customerReturnRequested[2]} ($${customerReturnRequested[3]}).`;
    }

    const customerReturnAmount = msg.match(/Customer (.*?) requested return of \$?([\d,.]+) for order #?(\S+)\.?/i);
    if (customerReturnAmount) {
        return `طلب العميل ${customerReturnAmount[1]} استرجاع $${customerReturnAmount[2]} للطلب #${customerReturnAmount[3]}.`;
    }

    const orderMatch = msg.match(/New order received with (\d+) item\(s\)\. Your earnings: \$?([\d,.]+)\.?/i);
    if (orderMatch) {
        return `تم استلام طلب جديد يتضمن ${orderMatch[1]} منتج. أرباحك الصافية: $${orderMatch[2]}.`;
    }

    const returnMatch = msg.match(/Return request #?(\S+) submitted by (.+?)\./i);
    if (returnMatch) {
        return `تم تقديم طلب استرجاع #${returnMatch[1]} من قبل ${returnMatch[2]}.`;
    }

    const prodApproveLiveMatch = msg.match(/Your product [\'"]?(.*?)[\'"]? has been approved and published to the live storefront\./i);
    if (prodApproveLiveMatch) {
        return `تمت الموافقة على منتجك '${prodApproveLiveMatch[1]}' ونشره في المتجر المباشر.`;
    }

    const prodDeclineMatch = msg.match(/Your product [\'"]?(.*?)[\'"]? was declined(?:\.(.*))?/i);
    if (prodDeclineMatch) {
        const reason = prodDeclineMatch[2] && prodDeclineMatch[2].trim() ? ` السبب: ${prodDeclineMatch[2].trim()}` : '';
        return `تم رفض منتجك '${prodDeclineMatch[1]}'.${reason}`;
    }

    if (msg.toLowerCase().includes('has been approved and is now live')) {
        return 'تمت الموافقة على المنتج وأصبح معروضاً للمشترين الآن.';
    }

    if (msg.toLowerCase().includes('your store') && msg.toLowerCase().includes('has been approved')) {
        return 'تمت مراجعة متجرك واعتماده وتفعيله بنجاح.';
    }

    if (msg.toLowerCase().includes('a new customer inquiry has been opened')) {
        return 'تم فتح استفسار محادثة جديد من قبل أحد المشترين.';
    }

    if (msg.toLowerCase().includes('payout request of') && msg.toLowerCase().includes('approved')) {
        return msg.replace(/Payout request of/i, 'طلب سحب بمبلغ').replace(/has been approved and sent\./i, 'تمت الموافقة عليه وإرساله بنجاح.');
    }

    if (msg.toLowerCase().includes('new dispute submitted for order')) {
        return msg.replace(/New dispute submitted for order/i, 'تم تقديم نزاع جديد بخصوص الطلب');
    }

    return msg;
}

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
                // Determine whether user is currently inside this chat's active conversation
                const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
                const isChatNotification =
                    latestItem.type === 'new_customer_message' ||
                    latestItem.type === 'cs_new_message' ||
                    Boolean(latestItem.meta?.chat_id);

                const chatId = latestItem.meta?.chat_id;
                const isCurrentlyOnThisChatPage =
                    isChatNotification &&
                    Boolean(
                        (latestItem.url && currentPath === latestItem.url) ||
                        (chatId && (currentPath === `/cs/chats/${chatId}` || currentPath === `/vendor/messages/${chatId}`))
                    );

                // If user is NOT on this chat page, show the real-time notification toast & chime
                if (!isCurrentlyOnThisChatPage) {
                    playNotificationChime();
                    setHasPulse(true);
                    setTimeout(() => setHasPulse(false), 3000);

                    const isRtl = typeof document !== 'undefined' && (document.documentElement.dir === 'rtl' || document.documentElement.lang === 'ar');
                    toast(localizeNotificationTitle(latestItem, isRtl), {
                        description: localizeNotificationMessage(latestItem, isRtl),
                        action: {
                            label: isRtl ? 'عرض' : 'Open',
                            onClick: () => router.visit(latestItem.id ? `/notifications/${latestItem.id}/go` : latestItem.url),
                        },
                        duration: 6500,
                    });
                }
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
