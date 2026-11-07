<?php

namespace Database\Factories;

use App\Models\Order;
use App\Models\SupportChat;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<SupportChat>
 */
class SupportChatFactory extends Factory
{
    protected $model = SupportChat::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'assigned_to' => null,
            'order_id' => null,
            'subject' => fake()->sentence(4),
            'category' => fake()->randomElement(['general', 'order_inquiry', 'refund_return', 'payment', 'shipping', 'technical']),
            'status' => 'open',
            'priority' => fake()->randomElement(['low', 'medium', 'high']),
            'guest_name' => null,
            'guest_email' => null,
            'last_message_at' => now(),
        ];
    }

    public function inProgress(): static
    {
        return $this->state(fn () => [
            'status' => 'in_progress',
            'assigned_to' => User::factory()->customerService(),
        ]);
    }

    public function resolved(): static
    {
        return $this->state(fn () => [
            'status' => 'resolved',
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
