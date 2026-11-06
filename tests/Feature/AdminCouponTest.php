<?php

namespace Tests\Feature;

use App\Models\Coupon;
use App\Models\Store;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminCouponTest extends TestCase
{
    use RefreshDatabase;

    public function test_regular_user_cannot_access_admin_coupons(): void
    {
        $user = User::factory()->create(['role' => User::ROLE_USER]);

        $response = $this->actingAs($user)->get('/admin/coupons');

        $response->assertStatus(403);
    }

    public function test_vendor_cannot_access_admin_coupons(): void
    {
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);

        $response = $this->actingAs($vendor)->get('/admin/coupons');

        $response->assertStatus(403);
    }

    public function test_admin_can_view_coupons_index(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        Coupon::factory()->count(3)->create();

        $response = $this->actingAs($admin)->get('/admin/coupons');

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('admin/coupons/index')
            ->has('coupons', 3)
            ->has('stats')
        );
    }

    public function test_admin_can_create_percentage_coupon(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);

        $response = $this->actingAs($admin)->post('/admin/coupons', [
            'code' => 'MEGA25',
            'name_en' => 'Mega 25% Off',
            'name_ar' => 'خصم ميجا 25%',
            'description_en' => '25% discount on all orders',
            'description_ar' => 'خصم 25% على كافة الطلبات',
            'discount_type' => 'percentage',
            'discount_value' => 25,
            'max_discount_amount' => 50,
            'min_order_amount' => 100,
            'usage_limit_total' => 200,
            'usage_limit_per_user' => 1,
            'is_active' => true,
        ]);

        $response->assertRedirect('/admin/coupons');

        $coupon = Coupon::where('code', 'MEGA25')->first();
        $this->assertNotNull($coupon);
        $this->assertEquals('percentage', $coupon->discount_type);
        $this->assertEquals(25, $coupon->discount_value);
        $this->assertEquals(50, $coupon->max_discount_amount);
        $this->assertEquals('Mega 25% Off', $coupon->name['en']);
        $this->assertEquals('خصم ميجا 25%', $coupon->name['ar']);
        $this->assertTrue($coupon->is_active);
    }

    public function test_admin_can_update_existing_coupon(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $coupon = Coupon::factory()->create([
            'code' => 'OLDCODE',
            'discount_value' => 10,
        ]);

        $response = $this->actingAs($admin)->put("/admin/coupons/{$coupon->id}", [
            'code' => 'NEWCODE',
            'name_en' => 'Updated Name',
            'name_ar' => 'اسم محدث',
            'discount_type' => 'fixed',
            'discount_value' => 30,
            'min_order_amount' => 50,
            'is_active' => true,
        ]);

        $response->assertRedirect('/admin/coupons');

        $coupon->refresh();
        $this->assertEquals('NEWCODE', $coupon->code);
        $this->assertEquals('fixed_amount', $coupon->discount_type);
        $this->assertEquals(30, $coupon->discount_value);
    }

    public function test_admin_can_toggle_coupon_status(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $coupon = Coupon::factory()->create(['is_active' => true]);

        $response = $this->actingAs($admin)->patch("/admin/coupons/{$coupon->id}/toggle-status");

        $response->assertRedirect('/admin/coupons');
        $coupon->refresh();
        $this->assertFalse($coupon->is_active);

        $this->actingAs($admin)->patch("/admin/coupons/{$coupon->id}/toggle-status");
        $coupon->refresh();
        $this->assertTrue($coupon->is_active);
    }

    public function test_admin_can_delete_coupon(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $coupon = Coupon::factory()->create();

        $response = $this->actingAs($admin)->delete("/admin/coupons/{$coupon->id}");

        $response->assertRedirect('/admin/coupons');
        $this->assertDatabaseMissing('coupons', ['id' => $coupon->id]);
    }

    public function test_coupon_validity_and_discount_calculation(): void
    {
        $user = User::factory()->create();

        // 1. Valid percentage coupon with cap
        $coupon = Coupon::factory()->create([
            'discount_type' => 'percentage',
            'discount_value' => 20,
            'max_discount_amount' => 30,
            'min_order_amount' => 50,
            'is_active' => true,
        ]);

        $this->assertTrue($coupon->isValid(100, $user->id));
        $this->assertFalse($coupon->isValid(40, $user->id)); // below min order

        // 20% of 100 = 20
        $this->assertEquals(20, $coupon->calculateDiscount(100));
        // 20% of 200 = 40, capped at max_discount_amount 30
        $this->assertEquals(30, $coupon->calculateDiscount(200));

        // 2. Expired coupon
        $expiredCoupon = Coupon::factory()->create([
            'is_active' => true,
            'end_date' => Carbon::yesterday(),
        ]);
        $this->assertFalse($expiredCoupon->isValid(100, $user->id));

        // 3. Depleted total usages
        $depletedCoupon = Coupon::factory()->create([
            'is_active' => true,
            'usage_limit_total' => 5,
            'times_used' => 5,
        ]);
        $this->assertFalse($depletedCoupon->isValid(100, $user->id));
    }
}
