<?php

namespace Tests\Feature;

use App\Http\Controllers\NotificationController;
use Tests\TestCase;

class NotificationLocalizationTest extends TestCase
{
    public function test_goodwill_credit_notifications_are_properly_localized_in_arabic(): void
    {
        $mockApproved = (object)[
            'id' => 'notif-1',
            'data' => [
                'type' => 'goodwill_credit_approved',
                'title' => 'Goodwill Credit Approved ($10.00)',
                'message' => 'Admin Store Admin approved your credit request for customer Sarah Johnson.',
                'url' => '/cs/chats/5',
            ],
            'read_at' => null,
            'created_at' => now(),
        ];

        $resApproved = NotificationController::formatNotification($mockApproved, 'ar');
        $this->assertEquals('تمت الموافقة على رصيد الترضية ($10.00)', $resApproved['title']);
        $this->assertEquals('وافق المسؤول Store Admin على طلب الرصيد للعميل Sarah Johnson.', $resApproved['message']);

        $mockRejected = (object)[
            'id' => 'notif-2',
            'data' => [
                'type' => 'goodwill_credit_rejected',
                'title' => 'Goodwill Credit Request Rejected',
                'message' => 'Admin Store Admin declined your credit request: noooooooo koooo',
                'url' => '/cs/chats/5',
            ],
            'read_at' => null,
            'created_at' => now(),
        ];

        $resRejected = NotificationController::formatNotification($mockRejected, 'ar');
        $this->assertEquals('تم رفض طلب رصيد الترضية', $resRejected['title']);
        $this->assertEquals('رفض المسؤول Store Admin طلب الرصيد الخاص بك: noooooooo koooo', $resRejected['message']);

        // In English, it should keep original English title & message
        $resEn = NotificationController::formatNotification($mockApproved, 'en');
        $this->assertEquals('Goodwill Credit Approved ($10.00)', $resEn['title']);
        $this->assertEquals('Admin Store Admin approved your credit request for customer Sarah Johnson.', $resEn['message']);

        // CS Inquiry notification
        $mockInquiry = (object)[
            'id' => 'notif-3',
            'data' => [
                'type' => 'new_customer_message',
                'title' => 'CS Inquiry on Order #ORD-20261108-DTDTG',
                'message' => 'Customer Service agent Islam Cs opened a ticket regarding your store items.',
                'url' => '/vendor/messages/4',
            ],
            'read_at' => null,
            'created_at' => now(),
        ];
        $resInquiryAr = NotificationController::formatNotification($mockInquiry, 'ar');
        $this->assertEquals('استفسار خدمة العملاء بخصوص الطلب #ORD-20261108-DTDTG', $resInquiryAr['title']);
        $this->assertEquals('فتح موظف خدمة العملاء Islam Cs استفساراً بخصوص منتجات متجرك.', $resInquiryAr['message']);
    }
}
