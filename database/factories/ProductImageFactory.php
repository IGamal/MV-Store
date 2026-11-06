<?php

namespace Database\Factories;

use App\Models\Product;
use App\Models\ProductImage;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ProductImage>
 */
class ProductImageFactory extends Factory
{
    protected $model = ProductImage::class;

    public function definition(): array
    {
        return [
            'product_id' => Product::factory(),
            'image_path' => 'https://picsum.photos/seed/' . fake()->unique()->word() . '/800/800',
            'order' => fake()->numberBetween(0, 5),
            'is_primary' => false,
        ];
    }

    public function primary(): static
    {
        return $this->state(fn () => [
            'is_primary' => true,
            'order' => 0,
        ]);
    }

    public function forColor(string $color): static
    {
        return $this->state(fn () => [
            'variant_color' => $color,
        ]);
    }
}
