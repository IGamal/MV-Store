<?php

namespace Database\Factories;

use App\Models\SupportChat;
use App\Models\SupportMessage;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<SupportMessage>
 */
class SupportMessageFactory extends Factory
{
    protected $model = SupportMessage::class;

    public function definition(): array
    {
        return [
            'support_chat_id' => SupportChat::factory(),
            'sender_id' => User::factory(),
            'sender_type' => 'user',
            'message' => fake()->paragraph(),
            'is_internal_note' => false,
            'attachments' => null,
            'read_at' => null,
        ];
    }

    public function fromAgent(User $agent): static
    {
        return $this->state(fn () => [
            'sender_id' => $agent->id,
            'sender_type' => 'customer_service',
        ]);
    }

    public function internalNote(): static
    {
        return $this->state(fn () => [
            'is_internal_note' => true,
            'sender_type' => 'customer_service',
        ]);
    }
}
