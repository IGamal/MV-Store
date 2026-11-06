<?php

namespace Database\Factories;

use App\Models\SocialAccount;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<SocialAccount>
 */
class SocialAccountFactory extends Factory
{
    protected $model = SocialAccount::class;

    public function definition(): array
    {
        $provider = fake()->randomElement(['google', 'facebook', 'twitter']);

        return [
            'user_id' => User::factory(),
            'provider' => $provider,
            'provider_id' => (string) fake()->unique()->numerify('10#############'),
            'nickname' => fake()->userName(),
            'token' => Str::random(40),
            'refresh_token' => Str::random(40),
            'expires_at' => now()->addDays(30),
        ];
    }

    public function google(): static
    {
        return $this->state(fn () => [
            'provider' => 'google',
        ]);
    }

    public function facebook(): static
    {
        return $this->state(fn () => [
            'provider' => 'facebook',
        ]);
    }

    public function twitter(): static
    {
        return $this->state(fn () => [
            'provider' => 'twitter',
        ]);
    }
}
