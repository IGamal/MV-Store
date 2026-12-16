<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\OrderDispute;
use App\Models\Store;
use App\Models\User;
use App\Notifications\AdminAlertNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminDisputeNotificationRedirectTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_dispute_notification_press_does_not_404_and_redirects_to_mediation(): void
    {
        $admin = User::factory()->create([
            'role' => User::ROLE_ADMIN,
        ]);

        $customer = User::factory()->create([
            'role' => User::ROLE_USER,
        ]);

        $vendor = User::factory()->create([
            'role' => User::ROLE_VENDOR,
        ]);

        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Gadget Hub'],
            'slug' => 'gadget-hub',
            'commission_rate' => 10.00,
            'status' => 'approved',
        ]);

        $order = Order::create([
            'order_number' => 'ORD-TEST-001',
            'user_id' => $customer->id,
            'subtotal' => 150.00,
            'tax' => 0.00,
            'shipping_fee' => 0.00,
            'discount' => 0.00,
            'total' => 150.00,
            'currency' => 'USD',
            'status' => 'delivered',
            'payment_status' => 'paid',
            'payment_method' => 'card',
            'shipping_address' => ['city' => 'Riyadh', 'street' => 'King Fahd Rd'],
        ]);

        $dispute = OrderDispute::create([
            'dispute_number' => 'DSP-TEST-001',
            'order_id' => $order->id,
            'store_id' => $store->id,
            'user_id' => $customer->id,
            'reason' => 'Defective Item',
            'description' => 'The product arrived broken and does not turn on.',
            'status' => 'escalated',
        ]);

        // Create the notification exactly as created when customer escalates dispute
        $admin->notify(new AdminAlertNotification(
            type: 'dispute_escalated',
            title: "Dispute Escalated: #{$dispute->dispute_number}",
            message: "Dispute for Order #{$order->order_number} has been escalated for administrator mediation.",
            url: "/admin/disputes/{$dispute->id}",
            meta: ['dispute_id' => $dispute->id]
        ));

        $notification = $admin->notifications()->first();
        $this->assertNotNull($notification);
        $this->assertEquals("/admin/disputes/{$dispute->id}", $notification->data['url']);

        // 1. Admin presses notification (which hits /notifications/{id}/go)
        $goResponse = $this->actingAs($admin)->get("/notifications/{$notification->id}/go");
        $goResponse->assertRedirect("/admin/disputes/{$dispute->id}");

        // 2. Admin navigates to /admin/disputes/{id} -> must NOT return 404!
        $showResponse = $this->actingAs($admin)->get("/admin/disputes/{$dispute->id}");
        $showResponse->assertRedirect(route('admin.disputes.index', ['dispute' => $dispute->id]));

        // 3. Admin visits /admin/disputes?dispute={id} -> loads disputes page with status 200
        $indexResponse = $this->actingAs($admin)->get(route('admin.disputes.index', ['dispute' => $dispute->id]));
        $indexResponse->assertStatus(200);
        $indexResponse->assertSee('DSP-TEST-001');
    }

    public function test_vendor_dispute_notification_does_not_404(): void
    {
        $vendor = User::factory()->create([
            'role' => User::ROLE_VENDOR,
        ]);

        $customer = User::factory()->create([
            'role' => User::ROLE_USER,
        ]);

        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Gadget Hub'],
            'slug' => 'gadget-hub',
            'status' => 'approved',
        ]);

        $order = Order::create([
            'order_number' => 'ORD-TEST-002',
            'user_id' => $customer->id,
            'subtotal' => 50.00,
            'tax' => 0.00,
            'shipping_fee' => 0.00,
            'discount' => 0.00,
            'total' => 50.00,
            'currency' => 'USD',
            'status' => 'delivered',
            'payment_status' => 'paid',
            'payment_method' => 'card',
            'shipping_address' => ['city' => 'Riyadh', 'street' => 'King Fahd Rd'],
        ]);

        $dispute = OrderDispute::create([
            'dispute_number' => 'DSP-TEST-002',
            'order_id' => $order->id,
            'store_id' => $store->id,
            'user_id' => $customer->id,
            'reason' => 'Missing parts',
            'description' => 'Cable was missing from the box.',
            'status' => 'open',
        ]);

        // Vendor accesses /vendor/disputes/{id} -> redirects to /vendor/disputes?dispute={id} without 404
        $response = $this->actingAs($vendor)->get("/vendor/disputes/{$dispute->id}");
        $response->assertRedirect(route('vendor.disputes.index', ['dispute' => $dispute->id]));

        $indexResponse = $this->actingAs($vendor)->get(route('vendor.disputes.index', ['dispute' => $dispute->id]));
        $indexResponse->assertStatus(200);
    }
}
