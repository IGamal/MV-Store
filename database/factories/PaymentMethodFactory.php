<?php

namespace Database\Factories;

use App\Models\PaymentMethod;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PaymentMethod>
 */
class PaymentMethodFactory extends Factory
{
    protected $model = PaymentMethod::class;

    public function definition(): array
    {
        $brands = ['Visa', 'Mastercard', 'American Express'];
        $brand = fake()->randomElement($brands);

        return [
            'user_id' => User::factory(),
            'type' => 'credit_card',
            'card_brand' => $brand,
            'last_four' => (string) fake()->numberBetween(1000, 9999),
            'holder_name' => fake()->name(),
            'expiry_month' => fake()->numberBetween(1, 12),
            'expiry_year' => fake()->numberBetween(2027, 2031),
            'paypal_email' => null,
            'is_default' => false,
        ];
    }

    public function paypal(): static
    {
        return $this->state(fn () => [
            'type' => 'paypal',
            'card_brand' => null,
            'last_four' => null,
            'expiry_month' => null,
            'expiry_year' => null,
            'paypal_email' => fake()->safeEmail(),
        ]);
    }

    public function default(): static
    {
        return $this->state(fn () => [
            'is_default' => true,
        ]);
    }
}
