<?php

namespace Database\Factories;

use App\Models\GoodwillCreditRequest;
use App\Models\Order;
use App\Models\SupportChat;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<GoodwillCreditRequest>
 */
class GoodwillCreditRequestFactory extends Factory
{
    protected $model = GoodwillCreditRequest::class;

    protected static array $reasons = [
        'Delayed order delivery beyond promised SLA',
        'Item packaging arrived damaged but product intact',
        'Wrong color variation delivered initially',
        'Customer inconvenience during courier pickup reschedule',
        'Special goodwill gesture for long-standing VIP buyer',
    ];

    public function definition(): array
    {
        return [
            'support_chat_id' => SupportChat::factory(),
            'user_id' => User::factory(),
            'agent_id' => User::factory()->customerService(),
            'order_id' => null,
            'amount' => fake()->randomElement([10.00, 15.00, 20.00, 30.00, 50.00]),
            'reason' => fake()->randomElement(static::$reasons),
            'notes' => fake()->sentence(8),
            'status' => 'pending',
            'admin_id' => null,
            'admin_notes' => null,
            'reviewed_at' => null,
        ];
    }

    public function approved(): static
    {
        return $this->state(fn () => [
            'status' => 'approved',
            'admin_id' => User::factory()->admin(),
            'admin_notes' => 'Approved as appropriate customer retention gesture.',
            'reviewed_at' => now(),
        ]);
    }

    public function rejected(): static
    {
        return $this->state(fn () => [
            'status' => 'rejected',
            'admin_id' => User::factory()->admin(),
            'admin_notes' => 'Rejected: Courier confirmed delivery was within standard window.',
            'reviewed_at' => now(),
        ]);
    }

    public function forOrder(Order $order): static
    {
        return $this->state(fn () => [
            'order_id' => $order->id,
            'user_id' => $order->user_id,
        ]);
    }
}
