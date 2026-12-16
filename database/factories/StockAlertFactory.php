<?php

namespace Database\Factories;

use App\Models\Product;
use App\Models\StockAlert;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<StockAlert>
 */
class StockAlertFactory extends Factory
{
    protected $model = StockAlert::class;

    public function definition(): array
    {
        return [
            'product_id' => Product::factory(),
            'user_id' => User::factory(),
            'email' => fake()->safeEmail(),
            'is_notified' => false,
            'notified_at' => null,
        ];
    }

    public function notified(): static
    {
        return $this->state(fn () => [
            'is_notified' => true,
            'notified_at' => fake()->dateTimeBetween('-3 days', 'now'),
        ]);
    }

    public function guest(): static
    {
        return $this->state(fn () => [
            'user_id' => null,
            'email' => fake()->safeEmail(),
        ]);
    }
}
