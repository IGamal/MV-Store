<?php

namespace Database\Factories;

use App\Models\Product;
use App\Models\Review;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Review>
 */
class ReviewFactory extends Factory
{
    protected $model = Review::class;

    protected static array $comments = [
        'Excellent product! Exactly what I was looking for, fast shipping.',
        'منتج ممتاز وجودة عالية جداً والتوصيل في الموعد، أنصح به بشدة.',
        'Great build quality and very comfortable to use daily.',
        'تجربة شراء رائعة والمنتج مطابق تماماً للصور والمواصفات.',
        'Very satisfied with this purchase, worth every penny.',
        'خدمة عملاء راقية وتغليف ممتاز، سأشتري من هذا المتجر مجدداً.',
    ];

    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'product_id' => Product::factory(),
            'order_item_id' => null,
            'rating' => fake()->numberBetween(4, 5),
            'comment' => fake()->randomElement(static::$comments),
            'is_approved' => true,
        ];
    }

    public function approved(): static
    {
        return $this->state(fn () => [
            'is_approved' => true,
        ]);
    }

    public function pending(): static
    {
        return $this->state(fn () => [
            'is_approved' => false,
        ]);
    }
}
