<?php

namespace Database\Factories;

use App\Models\Coupon;
use App\Models\Store;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Coupon>
 */
class CouponFactory extends Factory
{
    protected $model = Coupon::class;

    public function definition(): array
    {
        $code = strtoupper(Str::random(3)) . fake()->numberBetween(10, 99);
        $isPercentage = fake()->boolean(70);

        return [
            'code' => $code,
            'name' => [
                'en' => fake()->randomElement(['Special Promotion', 'Flash Discount', 'VIP Reward', 'Welcome Offer']),
                'ar' => fake()->randomElement(['عرض ترويجي خاص', 'خصم فوري', 'مكافأة العملاء', 'عرض الترحيب']),
            ],
            'description' => [
                'en' => fake()->sentence(),
                'ar' => 'خصم حصري على مشترياتك من متجر إم في.',
            ],
            'discount_type' => $isPercentage ? 'percentage' : 'fixed_amount',
            'discount_value' => $isPercentage ? fake()->randomElement([10, 15, 20, 25, 30]) : fake()->randomElement([10, 20, 50]),
            'max_discount_amount' => $isPercentage ? fake()->randomElement([50, 100, null]) : null,
            'min_order_amount' => fake()->randomElement([0, 50, 100, 150]),
            'usage_limit_total' => fake()->randomElement([100, 500, null]),
            'usage_limit_per_user' => fake()->randomElement([1, 2]),
            'times_used' => fake()->numberBetween(0, 45),
            'store_id' => null, // Platform-wide by default
            'start_date' => now()->subDays(5),
            'end_date' => now()->addDays(30),
            'is_active' => true,
            'created_by' => null,
        ];
    }

    public function active(): static
    {
        return $this->state(fn () => [
            'is_active' => true,
            'start_date' => now()->subDay(),
            'end_date' => now()->addDays(30),
        ]);
    }

    public function expired(): static
    {
        return $this->state(fn () => [
            'end_date' => now()->subDay(),
        ]);
    }

    public function inactive(): static
    {
        return $this->state(fn () => [
            'is_active' => false,
        ]);
    }

    public function forStore(Store $store): static
    {
        return $this->state(fn () => [
            'store_id' => $store->id,
        ]);
    }
}
