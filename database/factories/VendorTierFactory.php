<?php

namespace Database\Factories;

use App\Models\VendorTier;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<VendorTier>
 */
class VendorTierFactory extends Factory
{
    protected $model = VendorTier::class;

    public function definition(): array
    {
        $name = fake()->unique()->randomElement(['Starter', 'Growth', 'Scale', 'Enterprise']);

        return [
            'name' => [
                'en' => $name . ' Plan',
                'ar' => 'باقة ' . $name,
            ],
            'slug' => strtolower($name),
            'description' => [
                'en' => fake()->sentence(8),
                'ar' => 'خطة اشتراك متطورة للبائعين مع ميزات حصرية.',
            ],
            'price_monthly' => fake()->randomElement([0.00, 29.00, 49.00, 99.00]),
            'price_yearly' => fake()->randomElement([0.00, 290.00, 490.00, 990.00]),
            'commission_rate' => fake()->randomElement([15.00, 10.00, 8.00, 5.00]),
            'max_products' => fake()->randomElement([50, 200, 500, null]),
            'payout_frequency_days' => fake()->randomElement([14, 7, 3]),
            'has_verified_badge' => fake()->boolean(60),
            'has_priority_placement' => fake()->boolean(50),
            'has_advanced_analytics' => fake()->boolean(50),
            'badge_color' => fake()->randomElement(['blue', 'emerald', 'amber', 'purple']),
            'features_list' => [
                'Reduced marketplace commissions',
                'Priority customer support',
                'Verified seller badge on product listings',
            ],
            'is_active' => true,
        ];
    }

    public function pro(): static
    {
        return $this->state(fn () => [
            'name' => ['en' => 'Pro Merchant', 'ar' => 'التاجر المحترف'],
            'slug' => 'pro',
            'price_monthly' => 49.00,
            'price_yearly' => 490.00,
            'commission_rate' => 8.00,
            'max_products' => 300,
            'payout_frequency_days' => 7,
            'has_verified_badge' => true,
            'has_priority_placement' => true,
            'has_advanced_analytics' => true,
            'badge_color' => 'blue',
        ]);
    }

    public function elite(): static
    {
        return $this->state(fn () => [
            'name' => ['en' => 'Elite Partner', 'ar' => 'الشريك النخبوي'],
            'slug' => 'elite',
            'price_monthly' => 99.00,
            'price_yearly' => 990.00,
            'commission_rate' => 5.00,
            'max_products' => null,
            'payout_frequency_days' => 3,
            'has_verified_badge' => true,
            'has_priority_placement' => true,
            'has_advanced_analytics' => true,
            'badge_color' => 'amber',
        ]);
    }
}
