<?php

namespace Database\Factories;

use App\Models\Store;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Store>
 */
class StoreFactory extends Factory
{
    protected $model = Store::class;

    public function definition(): array
    {
        $englishName = fake()->company() . ' ' . fake()->randomElement(['Hub', 'Store', 'Market', 'Boutique', 'Trading', 'Emporium', 'Outlet']);
        $arabicPrefixes = ['متجر', 'سوق', 'معرض', 'بوتيك', 'دار'];
        $arabicAdjectives = ['الأصيل', 'الذهبي', 'الحديث', 'القمة', 'النخبة', 'الشرق', 'الريادة', 'البركة'];
        $arabicName = fake()->randomElement($arabicPrefixes) . ' ' . fake()->randomElement($arabicAdjectives);

        $slug = Str::slug($englishName) . '-' . fake()->unique()->numberBetween(100, 9999);

        return [
            'user_id' => User::factory()->vendor(),
            'name' => [
                'en' => $englishName,
                'ar' => $arabicName,
            ],
            'slug' => $slug,
            'description' => [
                'en' => fake()->paragraph(),
                'ar' => 'متجر رائد يقدم أفضل المنتجات الحصرية بجودة فائقة وخدمة متميزة لعملائنا في كل مكان.',
            ],
            'logo' => null,
            'banner' => null,
            'email' => fake()->safeEmail(),
            'phone' => fake()->phoneNumber(),
            'address' => fake()->address(),
            'commission_rate' => fake()->randomFloat(2, 5, 15),
            'balance' => fake()->randomFloat(2, 0, 5000),
            'status' => 'approved',
            'is_featured' => fake()->boolean(20),
        ];
    }

    public function approved(): static
    {
        return $this->state(fn () => [
            'status' => 'approved',
        ]);
    }

    public function pending(): static
    {
        return $this->state(fn () => [
            'status' => 'pending',
        ]);
    }

    public function blocked(): static
    {
        return $this->state(fn () => [
            'status' => 'blocked',
        ]);
    }

    public function featured(): static
    {
        return $this->state(fn () => [
            'is_featured' => true,
        ]);
    }
}
