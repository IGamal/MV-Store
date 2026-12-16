<?php

namespace Database\Factories;

use App\Models\GiftCard;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<GiftCard>
 */
class GiftCardFactory extends Factory
{
    protected $model = GiftCard::class;

    public function definition(): array
    {
        $amount = fake()->randomElement([25.00, 50.00, 100.00, 150.00, 200.00, 500.00]);

        return [
            'code' => 'GC-' . strtoupper(Str::random(4)) . '-' . strtoupper(Str::random(4)),
            'initial_balance' => $amount,
            'current_balance' => $amount,
            'currency' => 'USD',
            'expires_at' => now()->addMonths(fake()->numberBetween(3, 12)),
            'is_active' => true,
        ];
    }

    public function redeemed(): static
    {
        return $this->state(fn () => [
            'current_balance' => 0.00,
        ]);
    }

    public function expired(): static
    {
        return $this->state(fn () => [
            'expires_at' => now()->subDays(10),
            'is_active' => false,
        ]);
    }

    public function partiallyUsed(float $remainingAmount = 25.00): static
    {
        return $this->state(fn (array $attributes) => [
            'current_balance' => min($remainingAmount, $attributes['initial_balance']),
        ]);
    }
}
