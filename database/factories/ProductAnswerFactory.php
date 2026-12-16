<?php

namespace Database\Factories;

use App\Models\ProductAnswer;
use App\Models\ProductQuestion;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ProductAnswer>
 */
class ProductAnswerFactory extends Factory
{
    protected $model = ProductAnswer::class;

    protected static array $answers = [
        'Yes, it comes with a 2-year authorized agency warranty included.',
        'نعم، المنتج مشمول بضمان لمدة سنتين لدى الوكيل المعتمد.',
        'It is fully compatible with standard 220V/240V outlets.',
        'جميع الألوان المعروضة في الصفحة متوفرة وجاهزة للشحن الفوري.',
        'Shipping takes approximately 2 to 4 business days.',
        'نعم، يمكنك طلب الإرجاع بكل سهولة خلال 14 يوماً عبر لوحة التحكم.',
        'It is crafted from premium aluminum and is IP68 water and dust resistant.',
        'نعم، جميع الأسلاك والملحقات الأصلية مرفقة داخل الصندوق.',
    ];

    public function definition(): array
    {
        return [
            'product_question_id' => ProductQuestion::factory(),
            'user_id' => User::factory(),
            'answer' => fake()->randomElement(static::$answers),
            'is_vendor_answer' => fake()->boolean(60),
            'is_approved' => true,
        ];
    }

    public function vendor(): static
    {
        return $this->state(fn () => [
            'is_vendor_answer' => true,
        ]);
    }

    public function customer(): static
    {
        return $this->state(fn () => [
            'is_vendor_answer' => false,
        ]);
    }

    public function pending(): static
    {
        return $this->state(fn () => [
            'is_approved' => false,
        ]);
    }
}
