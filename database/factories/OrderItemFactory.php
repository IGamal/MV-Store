<?php

namespace Database\Factories;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Store;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<OrderItem>
 */
class OrderItemFactory extends Factory
{
    protected $model = OrderItem::class;

    public function definition(): array
    {
        $price = fake()->randomFloat(2, 20, 300);
        $quantity = fake()->numberBetween(1, 4);
        $commissionRate = 10.00;
        $totalItemPrice = $price * $quantity;
        $vendorEarning = round($totalItemPrice * (1 - ($commissionRate / 100)), 2);

        return [
            'order_id' => Order::factory(),
            'store_id' => Store::factory(),
            'product_id' => Product::factory(),
            'product_name' => [
                'en' => fake()->words(3, true),
                'ar' => 'منتج فاخر عالي الجودة',
            ],
            'price' => $price,
            'quantity' => $quantity,
            'vendor_commission_rate' => $commissionRate,
            'vendor_earning' => $vendorEarning,
            'fulfillment_status' => fake()->randomElement(['pending', 'processing', 'shipped', 'delivered']),
        ];
    }

    public function pending(): static
    {
        return $this->state(fn () => [
            'fulfillment_status' => 'pending',
        ]);
    }

    public function shipped(): static
    {
        return $this->state(fn () => [
            'fulfillment_status' => 'shipped',
        ]);
    }

    public function delivered(): static
    {
        return $this->state(fn () => [
            'fulfillment_status' => 'delivered',
        ]);
    }
}
