<?php

namespace Database\Factories;

use App\Models\Order;
use App\Models\OrderDispute;
use App\Models\Store;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<OrderDispute>
 */
class OrderDisputeFactory extends Factory
{
    protected $model = OrderDispute::class;

    protected static array $reasons = [
        'Item not received within shipping window',
        'Product received damaged or defective',
        'Item significantly different from listing description',
        'Missing parts or essential accessories',
        'Wrong item delivered by vendor',
    ];

    public function definition(): array
    {
        return [
            'dispute_number' => 'DSP-' . strtoupper(Str::random(8)),
            'order_id' => Order::factory(),
            'store_id' => Store::factory(),
            'user_id' => User::factory(),
            'reason' => fake()->randomElement(static::$reasons),
            'description' => fake()->paragraph(),
            'evidence_images' => null,
            'status' => 'open',
            'vendor_reply' => null,
            'vendor_replied_at' => null,
            'admin_resolution' => null,
            'refund_amount' => null,
            'resolved_at' => null,
        ];
    }

    public function vendorReplied(): static
    {
        return $this->state(fn () => [
            'status' => 'vendor_replied',
            'vendor_reply' => 'We apologize for this inconvenience. We have verified with the carrier and offered a replacement or partial refund.',
            'vendor_replied_at' => now(),
        ]);
    }

    public function escalated(): static
    {
        return $this->state(fn () => [
            'status' => 'escalated',
            'vendor_reply' => 'Seller provided delivery slip, customer disputes signature.',
            'vendor_replied_at' => now()->subDay(),
        ]);
    }

    public function resolvedRefund(float $amount = 75.00): static
    {
        return $this->state(fn () => [
            'status' => 'resolved_refund',
            'vendor_reply' => 'Approved refund request.',
            'vendor_replied_at' => now()->subDays(2),
            'admin_resolution' => 'Investigation concluded in favor of the customer. Full refund issued to wallet.',
            'refund_amount' => $amount,
            'resolved_at' => now(),
        ]);
    }

    public function resolvedRejected(): static
    {
        return $this->state(fn () => [
            'status' => 'resolved_rejected',
            'admin_resolution' => 'Carrier tracking confirms signed delivery with matching recipient ID. Dispute rejected.',
            'resolved_at' => now(),
        ]);
    }
}
