<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use App\Models\VendorPayout;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class Batch1MarketplaceEnhancementsTest extends TestCase
{
    use RefreshDatabase;

    public function test_vendor_can_request_payout_and_store_balance_is_decremented(): void
    {
        $vendor = User::factory()->create(['role' => 'vendor']);
        $store = Store::factory()->create([
            'user_id' => $vendor->id,
            'balance' => 500.00,
        ]);

        $response = $this->actingAs($vendor)->post('/vendor/payouts', [
            'store_id' => $store->id,
            'amount' => 150.00,
            'payment_method' => 'bank_transfer',
            'payout_details' => [
                'bank_name_or_platform' => 'Chase Bank',
                'account_number_or_iban' => '987654321',
                'account_name' => 'Acme Inc',
            ],
            'notes' => 'Please transfer to main operating account',
        ]);

        $response->assertSessionHasNoErrors();
        $this->assertEquals(350.00, (float) $store->fresh()->balance);

        $this->assertDatabaseHas('vendor_payouts', [
            'store_id' => $store->id,
            'amount' => 150.00,
            'payment_method' => 'bank_transfer',
            'status' => 'pending',
        ]);
    }

    public function test_vendor_cannot_request_payout_exceeding_balance(): void
    {
        $vendor = User::factory()->create(['role' => 'vendor']);
        $store = Store::factory()->create([
            'user_id' => $vendor->id,
            'balance' => 100.00,
        ]);

        $response = $this->actingAs($vendor)->post('/vendor/payouts', [
            'store_id' => $store->id,
            'amount' => 250.00,
            'payment_method' => 'paypal',
            'payout_details' => [
                'account_name' => 'John Vendor',
                'account_number_or_iban' => 'vendor@store.com',
                'bank_name_or_platform' => 'PayPal',
            ],
        ]);

        $response->assertSessionHasErrors(['amount']);
        $this->assertEquals(100.00, (float) $store->fresh()->balance);
    }

    public function test_admin_can_complete_payout_with_reference(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $vendor = User::factory()->create(['role' => 'vendor']);
        $store = Store::factory()->create(['user_id' => $vendor->id, 'balance' => 200.00]);

        $payout = VendorPayout::create([
            'store_id' => $store->id,
            'amount' => 100.00,
            'payment_method' => 'bank_transfer',
            'payout_details' => ['iban' => 'SA1234567890'],
            'status' => 'pending',
        ]);

        $response = $this->actingAs($admin)->patch("/admin/payouts/{$payout->id}/status", [
            'status' => 'completed',
            'transaction_reference' => 'WIRE-2026-9901',
            'admin_notes' => 'Settled via ACH Wire.',
        ]);

        $response->assertSessionHasNoErrors();
        $this->assertEquals('completed', $payout->fresh()->status);
        $this->assertEquals('WIRE-2026-9901', $payout->fresh()->transaction_reference);
        $this->assertNotNull($payout->fresh()->processed_at);
    }

    public function test_admin_rejecting_payout_refunds_store_balance(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $vendor = User::factory()->create(['role' => 'vendor']);
        $store = Store::factory()->create(['user_id' => $vendor->id, 'balance' => 200.00]);

        $payout = VendorPayout::create([
            'store_id' => $store->id,
            'amount' => 150.00,
            'payment_method' => 'crypto',
            'payout_details' => ['usdt_address' => '0x99998888'],
            'status' => 'pending',
        ]);

        $response = $this->actingAs($admin)->patch("/admin/payouts/{$payout->id}/status", [
            'status' => 'rejected',
            'admin_notes' => 'USDT network fees too high, please request bank wire.',
        ]);

        $response->assertSessionHasNoErrors();
        $this->assertEquals('rejected', $payout->fresh()->status);
        // Assert balance was refunded back (+150 => 350)
        $this->assertEquals(350.00, (float) $store->fresh()->balance);
    }

    public function test_vendor_analytics_endpoint_renders_successfully(): void
    {
        $vendor = User::factory()->create(['role' => 'vendor']);
        $store = Store::factory()->create(['user_id' => $vendor->id, 'balance' => 500.00]);

        $response = $this->actingAs($vendor)->get('/vendor/analytics');
        $response->assertOk();
    }

    public function test_vendor_can_export_products_csv(): void
    {
        $vendor = User::factory()->create(['role' => 'vendor']);
        $store = Store::factory()->create(['user_id' => $vendor->id]);
        $category = Category::factory()->create();

        Product::factory()->create([
            'store_id' => $store->id,
            'category_id' => $category->id,
            'sku' => 'TEST-SKU-001',
            'price' => 49.99,
            'stock_quantity' => 20,
        ]);

        $response = $this->actingAs($vendor)->get('/vendor/products-export-csv');
        $response->assertOk();
        $response->assertHeader('content-type', 'text/csv; charset=UTF-8');
        $this->assertStringContainsString('TEST-SKU-001', $response->streamedContent());
    }

    public function test_storefront_persists_custom_shipping_rates(): void
    {
        $vendor = User::factory()->create(['role' => 'vendor']);
        $store = Store::factory()->create([
            'user_id' => $vendor->id,
            'flat_shipping_rate' => 15.00,
            'free_shipping_threshold' => 100.00,
        ]);

        $this->assertEquals(15.00, (float) $store->fresh()->flat_shipping_rate);
        $this->assertEquals(100.00, (float) $store->fresh()->free_shipping_threshold);
    }

    public function test_category_commission_override_can_be_saved(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $category = Category::factory()->create(['commission_rate' => null]);

        $response = $this->actingAs($admin)->put("/admin/categories/{$category->id}", [
            'name_en' => 'Electronics Premium',
            'name_ar' => 'إلكترونيات مميزة',
            'slug' => 'electronics-premium',
            'order' => 1,
            'is_active' => true,
            'commission_rate' => 7.50,
        ]);

        $response->assertSessionHasNoErrors();
        $this->assertEquals(7.50, (float) $category->fresh()->commission_rate);
    }
}
