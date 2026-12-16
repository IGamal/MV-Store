<?php

namespace Tests\Feature;

use App\Mail\StoreCommissionUpdatedMail;
use App\Models\AuditLog;
use App\Models\Store;
use App\Models\User;
use App\Notifications\VendorAlertNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AdminStoreCommissionTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_view_store_details_with_commission_and_audit_logs(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);

        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Apex Tech Store', 'ar' => 'متجر أبيكس للتقنية'],
            'slug' => 'apex-tech-store',
            'commission_rate' => 12.50,
            'balance' => 500.00,
            'status' => 'approved',
        ]);

        AuditLog::log(
            action: 'Updated Store Commission',
            entityType: 'Store',
            entityId: $store->id,
            details: [
                'store_id' => $store->id,
                'old_commission_rate' => 10.00,
                'new_commission_rate' => 12.50,
            ]
        );

        $response = $this->actingAs($admin)->get("/admin/stores/{$store->id}");

        $response->assertStatus(200);
        $response->assertSee('Apex Tech Store');
    }

    public function test_admin_can_edit_platform_commission_and_it_saves_to_audit_logs_and_emails_vendor(): void
    {
        Mail::fake();
        Notification::fake();

        $admin = User::factory()->create([
            'name' => 'Super Admin',
            'email' => 'admin@mvstore.com',
            'role' => User::ROLE_ADMIN,
        ]);

        $vendor = User::factory()->create([
            'name' => 'John Vendor',
            'email' => 'vendor@example.com',
            'role' => User::ROLE_VENDOR,
        ]);

        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Elite Gadgets', 'ar' => 'أجهزة النخبة'],
            'slug' => 'elite-gadgets',
            'commission_rate' => 10.00,
            'balance' => 1200.00,
            'status' => 'approved',
        ]);

        $response = $this->actingAs($admin)->patch("/admin/stores/{$store->id}/commission", [
            'commission_rate' => 15.50,
            'note' => 'Standard category volume fee adjustment',
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('status');

        // 1. Verify store commission rate updated in database
        $store->refresh();
        $this->assertEquals(15.50, (float) $store->commission_rate);

        // 2. Verify automatically saved in Audit Logs
        $auditLog = AuditLog::where('entity_type', 'Store')
            ->where('entity_id', $store->id)
            ->where('action', 'Updated Store Commission')
            ->first();

        $this->assertNotNull($auditLog);
        $this->assertEquals('Super Admin', $auditLog->user_name);
        $this->assertEquals(User::ROLE_ADMIN, $auditLog->user_role);
        $this->assertEquals(10.00, (float) $auditLog->details['old_commission_rate']);
        $this->assertEquals(15.50, (float) $auditLog->details['new_commission_rate']);
        $this->assertEquals('Elite Gadgets', $auditLog->details['store_name']);
        $this->assertEquals('Standard category volume fee adjustment', $auditLog->details['note']);

        // 3. Verify vendor receives StoreCommissionUpdatedMail
        Mail::assertQueued(StoreCommissionUpdatedMail::class, function ($mail) use ($vendor, $store) {
            return $mail->hasTo('vendor@example.com')
                && $mail->store->id === $store->id
                && $mail->oldCommissionRate === 10.00
                && $mail->newCommissionRate === 15.50
                && $mail->note === 'Standard category volume fee adjustment';
        });

        // 4. Verify vendor receives in-app alert notification
        Notification::assertSentTo($vendor, VendorAlertNotification::class, function ($notification) use ($store) {
            return $notification->type === 'store_commission_updated'
                && $notification->meta['store_id'] === $store->id
                && (float) $notification->meta['new_commission_rate'] === 15.50;
        });
    }

    public function test_commission_rate_validation_rules(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $store = Store::create([
            'user_id' => $admin->id,
            'name' => ['en' => 'Test Store'],
            'slug' => 'test-store',
            'commission_rate' => 10.00,
            'status' => 'approved',
        ]);

        // Negative commission rate
        $response = $this->actingAs($admin)->patch("/admin/stores/{$store->id}/commission", [
            'commission_rate' => -5,
        ]);
        $response->assertSessionHasErrors('commission_rate');

        // Greater than 100%
        $response = $this->actingAs($admin)->patch("/admin/stores/{$store->id}/commission", [
            'commission_rate' => 105,
        ]);
        $response->assertSessionHasErrors('commission_rate');

        // Non numeric
        $response = $this->actingAs($admin)->patch("/admin/stores/{$store->id}/commission", [
            'commission_rate' => 'not-a-number',
        ]);
        $response->assertSessionHasErrors('commission_rate');
    }

    public function test_non_admin_cannot_edit_platform_commission(): void
    {
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Vendor Store'],
            'slug' => 'vendor-store',
            'commission_rate' => 10.00,
            'status' => 'approved',
        ]);

        $response = $this->actingAs($vendor)->patch("/admin/stores/{$store->id}/commission", [
            'commission_rate' => 5.00,
        ]);

        $response->assertStatus(403);
        $this->assertEquals(10.00, (float) $store->fresh()->commission_rate);
    }
}
