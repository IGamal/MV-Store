<?php

namespace Database\Factories;

use App\Models\Product;
use App\Models\ProductQuestion;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ProductQuestion>
 */
class ProductQuestionFactory extends Factory
{
    protected $model = ProductQuestion::class;

    protected static array $questions = [
        'Does this product include an official manufacturer warranty?',
        'هل المنتج يأتي مع ضمان محلي معتمد؟',
        'Is this model compatible with standard 220V power outlets?',
        'ما هي الألوان والمقاسات المتوفرة في المخزون حالياً؟',
        'How many days does standard express delivery take?',
        'هل يمكن استرجاع المنتج في حال عدم توافقه مع جهازي؟',
        'What material is this made of, and is it water-resistant?',
        'هل الملحقات والكابلات مرفقة داخل العلبة الأصلية؟',
    ];

    public function definition(): array
    {
        return [
            'product_id' => Product::factory(),
            'user_id' => User::factory(),
            'question' => fake()->randomElement(static::$questions),
            'is_approved' => true,
        ];
    }

    public function pending(): static
    {
        return $this->state(fn () => [
            'is_approved' => false,
        ]);
    }

    public function approved(): static
    {
        return $this->state(fn () => [
            'is_approved' => true,
        ]);
    }
}
