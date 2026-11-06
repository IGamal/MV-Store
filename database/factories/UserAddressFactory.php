<?php

namespace Database\Factories;

use App\Models\User;
use App\Models\UserAddress;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<UserAddress>
 */
class UserAddressFactory extends Factory
{
    protected $model = UserAddress::class;

    protected static array $arabCities = [
        ['country' => 'Saudi Arabia', 'city' => 'Riyadh', 'district' => 'Al Olaya'],
        ['country' => 'Saudi Arabia', 'city' => 'Jeddah', 'district' => 'Al Rawdah'],
        ['country' => 'United Arab Emirates', 'city' => 'Dubai', 'district' => 'Downtown'],
        ['country' => 'United Arab Emirates', 'city' => 'Abu Dhabi', 'district' => 'Al Reem'],
        ['country' => 'Egypt', 'city' => 'Cairo', 'district' => 'Maadi'],
        ['country' => 'Egypt', 'city' => 'Alexandria', 'district' => 'Smouha'],
        ['country' => 'Kuwait', 'city' => 'Kuwait City', 'district' => 'Salmiya'],
        ['country' => 'Qatar', 'city' => 'Doha', 'district' => 'West Bay'],
    ];

    public function definition(): array
    {
        $loc = fake()->randomElement(static::$arabCities);

        return [
            'user_id' => User::factory(),
            'type' => fake()->randomElement(['shipping', 'billing']),
            'full_name' => fake()->name(),
            'phone' => fake()->phoneNumber(),
            'country' => $loc['country'],
            'city' => $loc['city'],
            'district' => $loc['district'],
            'street_address' => fake()->streetAddress(),
            'postal_code' => fake()->postcode(),
            'is_default' => false,
        ];
    }

    public function shipping(): static
    {
        return $this->state(fn () => [
            'type' => 'shipping',
        ]);
    }

    public function billing(): static
    {
        return $this->state(fn () => [
            'type' => 'billing',
        ]);
    }

    public function default(): static
    {
        return $this->state(fn () => [
            'is_default' => true,
        ]);
    }
}
