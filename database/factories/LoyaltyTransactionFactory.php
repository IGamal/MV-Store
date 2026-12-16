<?php

namespace Database\Factories;

use App\Models\LoyaltyTransaction;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<LoyaltyTransaction>
 */
class LoyaltyTransactionFactory extends Factory
{
    protected $model = LoyaltyTransaction::class;

    public function definition(): array
    {
        $types = [
            'earned_order' => ['points' => fake()->numberBetween(20, 200), 'desc' => 'Points earned from order purchase'],
            'redeemed_checkout' => ['points' => -fake()->numberBetween(20, 100), 'desc' => 'Points redeemed on checkout discount'],
            'bonus' => ['points' => fake()->numberBetween(50, 250), 'desc' => 'Welcome registration bonus points'],
            'adjusted' => ['points' => fake()->randomElement([50, -50]), 'desc' => 'Administrative customer service point adjustment'],
        ];

        $chosenType = fake()->randomElement(array_keys($types));
        $meta = $types[$chosenType];

        return [
            'user_id' => User::factory(),
            'points' => $meta['points'],
            'type' => $chosenType,
            'description' => $meta['desc'],
            'created_at' => fake()->dateTimeBetween('-1 month', 'now'),
        ];
    }

    public function earned(): static
    {
        return $this->state(fn () => [
            'type' => 'earned_order',
            'points' => fake()->numberBetween(50, 300),
            'description' => 'Points earned from completed order',
        ]);
    }

    public function redeemed(): static
    {
        return $this->state(fn () => [
            'type' => 'redeemed_checkout',
            'points' => -fake()->numberBetween(50, 200),
            'description' => 'Points redeemed for discount at checkout',
        ]);
    }

    public function bonus(): static
    {
        return $this->state(fn () => [
            'type' => 'bonus',
            'points' => fake()->numberBetween(100, 500),
            'description' => 'Seasonal loyalty reward bonus',
        ]);
    }
}
