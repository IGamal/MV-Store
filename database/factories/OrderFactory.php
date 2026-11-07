<?php

namespace Database\Factories;

use App\Models\Order;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Order>
 */
class OrderFactory extends Factory
{
    protected $model = Order::class;

    public function definition(): array
    {
        $subtotal = fake()->randomFloat(2, 50, 800);
        $tax = round($subtotal * 0.15, 2);
        $shippingFee = fake()->randomElement([0.00, 15.00, 25.00]);
        $discount = fake()->randomElement([0.00, 10.00, 20.00]);
        $total = round($subtotal + $tax + $shippingFee - $discount, 2);

        return [
            'user_id' => User::factory(),
            'order_number' => 'ORD-' . strtoupper(Str::random(8)),
            'status' => fake()->randomElement(['pending', 'processing', 'shipped', 'delivered', 'completed', 'cancelled']),
            'currency' => 'USD',
            'subtotal' => $subtotal,
            'tax' => $tax,
            'shipping_fee' => $shippingFee,
            'discount' => $discount,
            'total' => $total,
            'payment_method' => fake()->randomElement(['credit_card', 'cash_on_delivery', 'paypal', 'apple_pay']),
            'payment_status' => fake()->randomElement(['paid', 'unpaid']),
            'shipping_address' => [
                'full_name' => fake()->name(),
                'phone' => fake()->phoneNumber(),
                'street' => fake()->streetAddress(),
                'city' => fake()->city(),
                'country' => 'Saudi Arabia',
            ],
            'notes' => fake()->optional(0.3)->sentence(),
        ];
    }

    public function completed(): static
    {
        return $this->state(fn () => [
            'status' => 'completed',
            'payment_status' => 'paid',
        ]);
    }

    public function delivered(int $daysAgo = 0): static
    {
        return $this->state(fn () => [
            'status' => 'delivered',
            'payment_status' => 'paid',
            'delivered_at' => now()->subDays($daysAgo),
        ]);
    }

    public function pending(): static
    {
        return $this->state(fn () => [
            'status' => 'pending',
            'payment_status' => 'unpaid',
        ]);
    }

    public function processing(): static
    {
        return $this->state(fn () => [
            'status' => 'processing',
            'payment_status' => 'paid',
        ]);
    }

    public function cancelled(): static
    {
        return $this->state(fn () => [
            'status' => 'cancelled',
        ]);
    }
}
