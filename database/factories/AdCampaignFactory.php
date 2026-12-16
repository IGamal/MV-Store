<?php

namespace Database\Factories;

use App\Models\AdCampaign;
use App\Models\Product;
use App\Models\Store;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AdCampaign>
 */
class AdCampaignFactory extends Factory
{
    protected $model = AdCampaign::class;

    public function definition(): array
    {
        $daily = fake()->randomElement([5.00, 10.00, 20.00, 50.00]);
        $total = $daily * fake()->numberBetween(5, 15);
        $spent = fake()->randomFloat(2, 0, $total * 0.7);

        return [
            'store_id' => Store::factory(),
            'product_id' => Product::factory(),
            'campaign_name' => fake()->words(3, true) . ' Campaign',
            'placement' => fake()->randomElement(['all', 'search', 'category', 'home']),
            'daily_budget' => $daily,
            'total_budget' => $total,
            'spent_amount' => $spent,
            'cpc_bid' => fake()->randomElement([0.25, 0.50, 0.75, 1.00]),
            'impressions' => fake()->numberBetween(50, 2000),
            'clicks' => fake()->numberBetween(5, 150),
            'status' => 'active',
            'starts_at' => now()->subDays(2),
            'ends_at' => now()->addDays(10),
        ];
    }

    public function active(): static
    {
        return $this->state(fn () => [
            'status' => 'active',
            'starts_at' => now()->subDay(),
            'ends_at' => now()->addDays(7),
        ]);
    }

    public function paused(): static
    {
        return $this->state(fn () => [
            'status' => 'paused',
        ]);
    }
}
