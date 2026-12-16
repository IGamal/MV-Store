<?php

namespace Database\Factories;

use App\Models\Order;
use App\Models\OrderShipment;
use App\Models\Store;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<OrderShipment>
 */
class OrderShipmentFactory extends Factory
{
    protected $model = OrderShipment::class;

    public function definition(): array
    {
        $carrier = fake()->randomElement(['dhl', 'aramex', 'fedex', 'smsa']);
        $trackingNumber = strtoupper($carrier) . '-' . fake()->numerify('##########');
        $awbNumber = 'AWB-' . strtoupper(Str::random(10));

        return [
            'order_id' => Order::factory(),
            'store_id' => Store::factory(),
            'order_item_id' => null,
            'carrier' => $carrier,
            'carrier_service' => fake()->randomElement(['express', 'standard', 'priority']),
            'tracking_number' => $trackingNumber,
            'awb_number' => $awbNumber,
            'barcode' => 'BC' . fake()->numerify('############'),
            'status' => 'in_transit',
            'weight_kg' => fake()->randomFloat(2, 0.5, 5.0),
            'dimensions' => [
                'length' => fake()->numberBetween(10, 40),
                'width' => fake()->numberBetween(10, 30),
                'height' => fake()->numberBetween(5, 20),
            ],
            'sender_address' => [
                'name' => fake()->company(),
                'address' => fake()->streetAddress(),
                'city' => fake()->city(),
                'country' => 'Saudi Arabia',
                'phone' => fake()->phoneNumber(),
            ],
            'recipient_address' => [
                'name' => fake()->name(),
                'address' => fake()->streetAddress(),
                'city' => fake()->city(),
                'country' => 'Saudi Arabia',
                'phone' => fake()->phoneNumber(),
            ],
            'tracking_history' => [
                [
                    'status' => 'label_created',
                    'description' => 'Electronic shipping label generated',
                    'location' => 'Origin Hub',
                    'timestamp' => now()->subDays(2)->toIso8601String(),
                ],
                [
                    'status' => 'picked_up',
                    'description' => 'Package picked up by courier',
                    'location' => 'Riyadh Sorting Facility',
                    'timestamp' => now()->subDay()->toIso8601String(),
                ],
                [
                    'status' => 'in_transit',
                    'description' => 'In transit to local destination dispatch center',
                    'location' => 'Regional Distribution Center',
                    'timestamp' => now()->toIso8601String(),
                ],
            ],
            'estimated_delivery_at' => now()->addDays(2),
            'shipped_at' => now()->subDay(),
            'delivered_at' => null,
        ];
    }

    public function delivered(): static
    {
        return $this->state(fn () => [
            'status' => 'delivered',
            'delivered_at' => now(),
        ]);
    }

    public function labelCreated(): static
    {
        return $this->state(fn () => [
            'status' => 'label_created',
            'shipped_at' => null,
            'delivered_at' => null,
        ]);
    }
}
