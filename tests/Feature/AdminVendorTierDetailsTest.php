<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use App\Models\VendorTier;
use App\Models\VendorTierSubscription;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminVendorTierDetailsTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_view_vendor_tier_details_page_with_subscribed_vendors(): void
    {
        $admin = User::factory()->admin()->create();

        // Create tier
        $tier = VendorTier::factory()->create([
            'name' => ['en' => 'Growth Merchant', 'ar' => 'تاجر النمو'],
            'slug' => 'growth-merchant',
            'price_monthly' => 39.00,
            'price_yearly' => 390.00,
            'commission_rate' => 10.00,
            'max_products' => 150,
            'payout_frequency_days' => 7,
            'has_verified_badge' => true,
            'has_priority_placement' => true,
            'has_advanced_analytics' => true,
            'badge_color' => 'emerald',
            'is_active' => true,
        ]);

        // Create vendors and stores subscribed to this tier
        $vendor1 = User::factory()->vendor()->create([
            'name' => 'Alice Seller',
            'email' => 'alice@seller.com',
        ]);
        $store1 = Store::factory()->create([
            'user_id' => $vendor1->id,
            'name' => ['en' => 'Alice Electronics', 'ar' => 'إلكترونيات أليس'],
            'slug' => 'alice-electronics',
            'vendor_tier_id' => $tier->id,
            'status' => 'approved',
            'tier_subscribed_at' => now()->subDays(5),
            'tier_expires_at' => now()->addDays(25),
        ]);
        Product::factory()->count(3)->create(['store_id' => $store1->id]);

        $vendor2 = User::factory()->vendor()->create([
            'name' => 'Bob Fashion',
            'email' => 'bob@fashion.com',
        ]);
        $store2 = Store::factory()->create([
            'user_id' => $vendor2->id,
            'name' => ['en' => 'Bob Boutique', 'ar' => 'بوتيك بوب'],
            'slug' => 'bob-boutique',
            'vendor_tier_id' => $tier->id,
            'status' => 'approved',
            'tier_subscribed_at' => now()->subDays(10),
            'tier_expires_at' => now()->addDays(20),
        ]);
        Product::factory()->count(5)->create(['store_id' => $store2->id]);

        // Add subscription invoice
        VendorTierSubscription::factory()->create([
            'store_id' => $store1->id,
            'vendor_tier_id' => $tier->id,
            'amount_paid' => 39.00,
            'billing_cycle' => 'monthly',
            'payment_method' => 'store_balance',
            'status' => 'active',
            'starts_at' => now()->subDays(5),
            'ends_at' => now()->addDays(25),
        ]);

        // Access plan details page as admin
        $response = $this->actingAs($admin)->get(route('admin.tiers.show', $tier));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('admin/tiers/show')
            ->has('tier')
            ->where('tier.id', $tier->id)
            ->where('tier.slug', 'growth-merchant')
            ->has('stores', 2)
            ->where('stores.0.id', $store1->id)
            ->has('subscriptions', 1)
            ->where('subscriptions.0.amount_paid', '39.00')
            ->where('stats.total_stores', 2)
            ->where('stats.active_stores', 2)
            ->where('stats.total_revenue', 39)
        );
    }

    public function test_non_admin_cannot_view_plan_details(): void
    {
        $customer = User::factory()->create();
        $tier = VendorTier::factory()->create();

        $response = $this->actingAs($customer)->get(route('admin.tiers.show', $tier));
        $response->assertForbidden();
    }

    public function test_guest_is_redirected_to_login(): void
    {
        $tier = VendorTier::factory()->create();

        $response = $this->get(route('admin.tiers.show', $tier));
        $response->assertRedirect(route('login'));
    }

    public function test_admin_can_update_plan_details_including_description_and_badge_color(): void
    {
        $admin = User::factory()->admin()->create();
        $tier = VendorTier::factory()->create([
            'slug' => 'test-plan',
            'price_monthly' => 20.00,
            'price_yearly' => 200.00,
            'commission_rate' => 12.00,
            'badge_color' => 'blue',
        ]);

        $response = $this->actingAs($admin)->put(route('admin.tiers.update', $tier), [
            'name_en' => 'Updated Plan Name',
            'name_ar' => 'اسم الباقة المحدث',
            'description_en' => 'Exclusive merchant privileges and perks',
            'description_ar' => 'ميزات وخصومات حصرية للبائعين',
            'price_monthly' => 29.00,
            'price_yearly' => 290.00,
            'commission_rate' => 7.50,
            'max_products' => 200,
            'payout_frequency_days' => 5,
            'has_verified_badge' => true,
            'has_priority_placement' => true,
            'has_advanced_analytics' => true,
            'badge_color' => 'purple',
            'is_active' => true,
        ]);

        $response->assertRedirect();

        $tier->refresh();
        $this->assertEquals('Updated Plan Name', $tier->name['en']);
        $this->assertEquals('اسم الباقة المحدث', $tier->name['ar']);
        $this->assertEquals(29.00, (float) $tier->price_monthly);
        $this->assertEquals(290.00, (float) $tier->price_yearly);
        $this->assertEquals(7.50, (float) $tier->commission_rate);
        $this->assertEquals('purple', $tier->badge_color);
        $this->assertEquals('Exclusive merchant privileges and perks', $tier->description['en']);
    }
}
