<?php

namespace Database\Factories;

use App\Models\Store;
use App\Models\VendorTier;
use App\Models\VendorTierSubscription;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<VendorTierSubscription>
 */
class VendorTierSubscriptionFactory extends Factory
{
    protected $model = VendorTierSubscription::class;

    public function definition(): array
    {
        return [
            'store_id' => Store::factory(),
            'vendor_tier_id' => VendorTier::factory(),
            'amount_paid' => fake()->randomElement([49.00, 99.00]),
            'billing_cycle' => 'monthly',
            'payment_method' => 'store_balance',
            'status' => 'active',
            'starts_at' => now(),
            'ends_at' => now()->addMonth(),
        ];
    }
}
