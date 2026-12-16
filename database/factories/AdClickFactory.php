<?php

namespace Database\Factories;

use App\Models\AdCampaign;
use App\Models\AdClick;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AdClick>
 */
class AdClickFactory extends Factory
{
    protected $model = AdClick::class;

    public function definition(): array
    {
        return [
            'ad_campaign_id' => AdCampaign::factory(),
            'product_id' => Product::factory(),
            'user_id' => User::factory(),
            'ip_address' => fake()->ipv4(),
            'cpc_cost' => 0.50,
            'created_at' => now(),
        ];
    }
}
