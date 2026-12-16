<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    /**
     * Format a notification for Inertia / JSON responses, with bilingual support.
     */
    public static function formatNotification($n, ?string $locale = null): array
    {
        $locale = $locale ?? app()->getLocale();
        $type = $n->data['type'] ?? 'general';
        $title = $n->data['title'] ?? 'Notification';
        $message = $n->data['message'] ?? '';

        if ($locale === 'ar') {
            // Goodwill credit titles
            if (preg_match('/^Goodwill Credit Approved(?:\s*\((.*?)\))?/i', $title, $m)) {
                $title = isset($m[1]) && $m[1] !== '' ? "تمت الموافقة على رصيد الترضية ({$m[1]})" : 'تمت الموافقة على رصيد الترضية';
            } elseif (stripos($title, 'Goodwill Credit') !== false && (stripos($title, 'Reject') !== false || stripos($title, 'Decline') !== false)) {
                $title = 'تم رفض طلب رصيد الترضية';
            } elseif (stripos($title, 'Goodwill Credit Received') !== false) {
                $title = 'تم استلام رصيد الترضية في محفظتك';
            } elseif (preg_match('/^New (?:Customer )?Order #?(\S+)/i', $title, $m)) {
                $title = 'طلب جديد #' . $m[1];
            } elseif (preg_match('/^(?:New )?Return Request #?(\S+)/i', $title, $m)) {
                $title = 'طلب استرجاع جديد #' . $m[1];
            } elseif (preg_match('/^Product Approved(?::\s*(.*))?$/i', $title, $m)) {
                $title = isset($m[1]) && $m[1] !== '' ? "تمت الموافقة على المنتج: {$m[1]}" : 'تمت الموافقة على المنتج';
            } elseif (preg_match('/^Product (?:Declined|Rejected)(?::\s*(.*))?$/i', $title, $m)) {
                $title = isset($m[1]) && $m[1] !== '' ? "تم رفض المنتج: {$m[1]}" : 'تم رفض المنتج';
            } elseif (stripos($title, 'Store Approved') !== false) {
                $title = 'تم اعتماد وتفعيل المتجر';
            } elseif (stripos($title, 'Store Suspended') !== false) {
                $title = 'تم تعليق المتجر';
            } elseif (stripos($title, 'Payout Request Approved') !== false || stripos($title, 'Payout Approved') !== false) {
                $title = 'تمت الموافقة على طلب سحب الأرباح';
            } elseif (stripos($title, 'Payout Processed') !== false || stripos($title, 'Payout Sent') !== false) {
                $title = 'تم تحويل مبلغ السحب بنجاح';
            } elseif (stripos($title, 'Payout Request #') !== false || stripos($title, 'New Payout Request') !== false) {
                $title = 'طلب سحب أرباح جديد';
            } elseif (stripos($title, 'New Dispute') !== false || stripos($title, 'Dispute Filed') !== false || stripos($title, 'Dispute Opened') !== false) {
                $title = 'تم فتح نزاع جديد';
            } elseif (stripos($title, 'Dispute Resolved') !== false || stripos($title, 'Dispute Closed') !== false) {
                $title = 'تم إغلاق النزاع وحله';
            } elseif (stripos($title, 'New Customer Inquiry') !== false) {
                $title = 'استفسار عميل جديد';
            } elseif (preg_match('/^CS Inquiry on Order #?(\S+)/i', $title, $m)) {
                $title = 'استفسار خدمة العملاء بخصوص الطلب #' . $m[1];
            } elseif (preg_match('/^New [Mm]essage from (.*)$/i', $title, $m)) {
                $title = 'رسالة جديدة من ' . $m[1];
            } elseif (stripos($title, 'New Message') !== false) {
                $title = 'رسالة جديدة';
            } elseif (stripos($title, 'New Review') !== false) {
                $title = 'تقييم جديد تم استلامه';
            } elseif (stripos($title, 'Review Approved') !== false) {
                $title = 'تمت الموافقة على التقييم';
            } elseif (stripos($title, 'Order Status Updated') !== false) {
                $title = 'تم تحديث حالة الطلب';
            }

            // Goodwill credit messages
            if (preg_match('/^Admin (.*?) approved your credit request for customer (.*?)\.?$/i', $message, $m)) {
                $message = "وافق المسؤول {$m[1]} على طلب الرصيد للعميل {$m[2]}.";
            } elseif (preg_match('/^Admin (.*?) declined your credit request(?::\s*(.*))?$/i', $message, $m)) {
                $reasonNote = isset($m[2]) && $m[2] !== '' ? ": {$m[2]}" : '.';
                $message = "رفض المسؤول {$m[1]} طلب الرصيد الخاص بك{$reasonNote}";
            } elseif (preg_match('/You have been credited \$?([\d,.]+) to your store wallet balance for Ticket #?(\S+)\.?/i', $message, $m)) {
                $message = "تمت إضافة \${$m[1]} إلى رصيد محفظتك بخصوص التذكرة #{$m[2]}.";
            } elseif (preg_match('/Customer (.*?) placed order #?(\S+) totaling \$?([\d,.]+)\.?/i', $message, $m)) {
                $message = "قام العميل {$m[1]} بتقديم الطلب #{$m[2]} بإجمالي \${$m[3]}.";
            } elseif (preg_match('/New order received with (\d+) item\(s\)\. Your earnings: \$?([\d,.]+)\.?/i', $message, $m)) {
                $message = "تم استلام طلب جديد يتضمن {$m[1]} منتج. أرباحك الصافية: \${$m[2]}.";
            } elseif (preg_match('/Customer (.*?) requested a return for Order #?(\S+) \(\$?([\d,.]+)\)\.?/i', $message, $m)) {
                $message = "طلب العميل {$m[1]} استرجاعاً للطلب #{$m[2]} (\${$m[3]}).";
            } elseif (preg_match('/Customer (.*?) requested return of \$?([\d,.]+) for order #?(\S+)\.?/i', $message, $m)) {
                $message = "طلب العميل {$m[1]} استرجاع \${$m[2]} للطلب #{$m[3]}.";
            } elseif (preg_match('/Return request #?(\S+) submitted by (.+?)\./i', $message, $m)) {
                $message = "تم تقديم طلب استرجاع #{$m[1]} بواسطة {$m[2]}.";
            } elseif (preg_match('/Your product [\'"]?(.*?)[\'"]? has been approved and published to the live storefront\./i', $message, $m)) {
                $message = "تمت الموافقة على منتجك '{$m[1]}' ونشره في المتجر المباشر.";
            } elseif (preg_match('/Your product [\'"]?(.*?)[\'"]? was declined(?:\.(.*))?/i', $message, $m)) {
                $reasonText = isset($m[2]) && trim($m[2]) !== '' ? " السبب: " . trim($m[2]) : '';
                $message = "تم رفض منتجك '{$m[1]}'.{$reasonText}";
            } elseif (stripos($message, 'has been approved and is now live') !== false) {
                $message = 'تمت الموافقة على المنتج وهو معروض للبيع الآن.';
            } elseif (stripos($message, 'Your store') !== false && stripos($message, 'has been approved') !== false) {
                $message = 'تمت مراجعة متجرك واعتماده وتفعيله بنجاح.';
            } elseif (preg_match('/^Customer Service agent (.*?) opened a ticket regarding your store items\.?/i', $message, $m)) {
                $message = "فتح موظف خدمة العملاء {$m[1]} استفساراً بخصوص منتجات متجرك.";
            } elseif (stripos($message, 'A new customer inquiry has been opened') !== false) {
                $message = 'تم فتح محادثة واستفسار جديد من قبل أحد العملاء.';
            } elseif (stripos($message, 'Payout request of') !== false && stripos($message, 'approved') !== false) {
                $message = preg_replace('/Payout request of (.*?) has been approved and sent\./i', 'تمت الموافقة على طلب سحب بمبلغ $1 وإرساله.', $message);
            } elseif (stripos($message, 'New dispute submitted for order') !== false) {
                $message = preg_replace('/New dispute submitted for order (.*)/i', 'تم تقديم نزاع جديد بخصوص الطلب $1', $message);
            }
        }

        return [
            'id' => $n->id,
            'type' => $type,
            'title' => $title,
            'message' => $message,
            'url' => $n->data['url'] ?? '#',
            'meta' => $n->data['meta'] ?? [],
            'read' => ! is_null($n->read_at),
            'created_at' => $n->created_at->locale($locale)->diffForHumans(),
            'timestamp' => $n->created_at->timestamp,
        ];
    }

    /**
     * Real-time polling endpoint returning live unread notifications and counts.
     */
    public function realtimeUnread(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['unreadCount' => 0, 'notifications' => []], 401);
        }

        $locale = $request->cookie('locale') ?? app()->getLocale();
        $unreadCount = $user->unreadNotifications()->count();
        $notifications = $user->notifications()
            ->latest()
            ->take(15)
            ->get()
            ->map(fn ($n) => self::formatNotification($n, $locale));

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

        $msg = app()->getLocale() === 'ar'
            ? 'تم تحديد جميع الإشعارات كمقروءة.'
            : 'All notifications marked as read.';

        return redirect()->back()->with('status', $msg);
    }
}
