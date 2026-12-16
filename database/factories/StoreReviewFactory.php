<?php

namespace Database\Factories;

use App\Models\Order;
use App\Models\Store;
use App\Models\StoreReview;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<StoreReview>
 */
class StoreReviewFactory extends Factory
{
    protected $model = StoreReview::class;

    protected static array $comments = [
        'Fantastic seller! Items were securely packed and delivered super fast.',
        'متجر رائع وموثوق جداً، المنتجات أصلية والتوصيل سريع وتعامل محترم.',
        'Great communication from the vendor and seamless transaction.',
        'تجربة شراء مريحة جداً والدعم الفني للمتجر كان متعاوناً للغاية.',
        'High quality items and accurate description. Will certainly order again.',
        'خدمة عملاء ممتازة وسرعة استجابة مذهلة في الرد على الاستفسارات.',
    ];

    public function definition(): array
    {
        return [
            'store_id' => Store::factory(),
            'user_id' => User::factory(),
            'order_id' => null,
            'rating' => fake()->numberBetween(4, 5),
            'comment' => fake()->randomElement(static::$comments),
            'vendor_reply' => null,
            'vendor_replied_at' => null,
            'is_approved' => true,
        ];
    }

    public function withReply(): static
    {
        return $this->state(fn () => [
            'vendor_reply' => 'Thank you so much for your kind review! We look forward to serving you again soon.',
            'vendor_replied_at' => now(),
        ]);
    }

    public function pending(): static
    {
        return $this->state(fn () => [
            'is_approved' => false,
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
