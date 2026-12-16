<?php

namespace Database\Factories;

use App\Models\AbandonedCart;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AbandonedCart>
 */
class AbandonedCartFactory extends Factory
{
    protected $model = AbandonedCart::class;

    public function definition(): array
    {
        $itemsCount = fake()->numberBetween(1, 3);
        $cartItems = [];
        $subtotal = 0;

        for ($i = 0; $i < $itemsCount; $i++) {
            $price = fake()->randomFloat(2, 15, 250);
            $qty = fake()->numberBetween(1, 3);
            $cartItems[] = [
                'product_id' => fake()->numberBetween(1, 50),
                'name' => fake()->words(3, true),
                'price' => $price,
                'quantity' => $qty,
                'image' => fake()->imageUrl(200, 200, 'technics'),
            ];
            $subtotal += ($price * $qty);
        }

        return [
            'user_id' => User::factory(),
            'email' => fake()->safeEmail(),
            'cart_items' => $cartItems,
            'subtotal' => round($subtotal, 2),
            'reminder_sent_at' => null,
            'recovered_at' => null,
        ];
    }

    public function reminderSent(): static
    {
        return $this->state(fn () => [
            'reminder_sent_at' => fake()->dateTimeBetween('-2 days', 'now'),
        ]);
    }

    public function recovered(): static
    {
        return $this->state(fn () => [
            'reminder_sent_at' => fake()->dateTimeBetween('-4 days', '-2 days'),
            'recovered_at' => fake()->dateTimeBetween('-1 days', 'now'),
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
