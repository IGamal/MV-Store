<?php

namespace Database\Factories;

use App\Models\Store;
use App\Models\VendorPayout;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<VendorPayout>
 */
class VendorPayoutFactory extends Factory
{
    protected $model = VendorPayout::class;

    public function definition(): array
    {
        return [
            'store_id' => Store::factory(),
            'amount' => fake()->randomFloat(2, 100, 3500),
            'payment_method' => fake()->randomElement(['bank_transfer', 'paypal', 'wire_transfer']),
            'payout_details' => [
                'bank_name' => fake()->randomElement(['Riyadh Bank', 'Al Rajhi Bank', 'Emirates NBD', 'National Bank of Egypt']),
                'iban' => 'SA' . fake()->numerify('######################'),
                'account_name' => fake()->name(),
            ],
            'status' => fake()->randomElement(['pending', 'processing', 'completed']),
            'notes' => fake()->optional(0.3)->sentence(),
        ];
    }

    public function completed(): static
    {
        return $this->state(fn () => [
            'status' => 'completed',
        ]);
    }

    public function pending(): static
    {
        return $this->state(fn () => [
            'status' => 'pending',
        ]);
    }
}
