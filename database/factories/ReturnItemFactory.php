<?php

namespace Database\Factories;

use App\Models\OrderItem;
use App\Models\ReturnItem;
use App\Models\ReturnRequest;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ReturnItem>
 */
class ReturnItemFactory extends Factory
{
    protected $model = ReturnItem::class;

    public function definition(): array
    {
        $quantity = fake()->numberBetween(1, 2);
        $price = fake()->randomFloat(2, 25, 150);

        return [
            'return_request_id' => ReturnRequest::factory(),
            'order_item_id' => OrderItem::factory(),
            'quantity' => $quantity,
            'price' => $price,
            'subtotal' => round($quantity * $price, 2),
            'condition' => fake()->randomElement(['unopened', 'opened', 'damaged']),
            'reason_details' => fake()->optional()->sentence(),
        ];
    }
}
