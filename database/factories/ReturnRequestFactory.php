<?php

namespace Database\Factories;

use App\Models\Order;
use App\Models\ReturnRequest;
use App\Models\Store;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<ReturnRequest>
 */
class ReturnRequestFactory extends Factory
{
    protected $model = ReturnRequest::class;

    public function definition(): array
    {
        $status = fake()->randomElement([
            ReturnRequest::STATUS_PENDING,
            ReturnRequest::STATUS_APPROVED,
            ReturnRequest::STATUS_IN_TRANSIT,
            ReturnRequest::STATUS_RECEIVED,
            ReturnRequest::STATUS_COMPLETED,
            ReturnRequest::STATUS_CANCELLED,
            ReturnRequest::STATUS_REJECTED,
        ]);

        return [
            'return_number' => 'RET-' . date('Ymd') . '-' . strtoupper(Str::random(6)),
            'user_id' => User::factory(),
            'order_id' => Order::factory()->delivered(5),
            'store_id' => Store::factory(),
            'status' => $status,
            'reason' => fake()->randomElement([
                ReturnRequest::REASON_DAMAGED_OR_DEFECTIVE,
                ReturnRequest::REASON_WRONG_ITEM,
                ReturnRequest::REASON_NOT_AS_DESCRIBED,
                ReturnRequest::REASON_CHANGED_MIND,
                ReturnRequest::REASON_MISSING_PARTS,
                ReturnRequest::REASON_QUALITY_NOT_EXPECTED,
            ]),
            'customer_notes' => fake()->sentence(),
            'vendor_notes' => fake()->optional(0.4)->sentence(),
            'preferred_resolution' => fake()->randomElement([
                ReturnRequest::RESOLUTION_REFUND,
                ReturnRequest::RESOLUTION_STORE_CREDIT,
                ReturnRequest::RESOLUTION_EXCHANGE,
            ]),
            'refund_amount' => fake()->randomFloat(2, 20, 200),
            'shipping_carrier' => fake()->optional(0.6)->randomElement(['DHL Express', 'FedEx', 'Aramex', 'UPS', 'SMSA']),
            'tracking_number' => fake()->optional(0.6)->bothify('TRK-#####-????'),
            'proof_images' => null,
            'requested_at' => now()->subDays(2),
            'reviewed_at' => in_array($status, ['approved', 'in_transit', 'received', 'completed', 'rejected']) ? now()->subDay() : null,
            'shipped_at' => in_array($status, ['in_transit', 'received', 'completed']) ? now()->subHours(12) : null,
            'received_at' => in_array($status, ['received', 'completed']) ? now()->subHours(6) : null,
            'completed_at' => $status === 'completed' ? now()->subHour() : null,
        ];
    }

    public function pending(): static
    {
        return $this->state(fn () => [
            'status' => ReturnRequest::STATUS_PENDING,
            'reviewed_at' => null,
            'shipped_at' => null,
            'received_at' => null,
            'completed_at' => null,
        ]);
    }

    public function approved(): static
    {
        return $this->state(fn () => [
            'status' => ReturnRequest::STATUS_APPROVED,
            'reviewed_at' => now(),
            'vendor_notes' => 'Return approved. Please use the provided shipping address.',
        ]);
    }

    public function inTransit(): static
    {
        return $this->state(fn () => [
            'status' => ReturnRequest::STATUS_IN_TRANSIT,
            'shipping_carrier' => 'SMSA Express',
            'tracking_number' => 'SMSA-987654321',
            'shipped_at' => now(),
        ]);
    }

    public function completed(): static
    {
        return $this->state(fn () => [
            'status' => ReturnRequest::STATUS_COMPLETED,
            'completed_at' => now(),
            'vendor_notes' => 'Items received and inspected. Full refund issued.',
        ]);
    }
}
