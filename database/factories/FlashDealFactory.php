<?php

namespace Database\Factories;

use App\Models\FlashDeal;
use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<FlashDeal>
 */
class FlashDealFactory extends Factory
{
    protected $model = FlashDeal::class;

    protected static array $dealTitles = [
        ['en' => 'Midnight Flash Sale', 'ar' => 'عروض منتصف الليل السريعة'],
        ['en' => 'Weekend Super Deals', 'ar' => 'عروض نهاية الأسبوع الفائقة'],
        ['en' => 'Electronics Bonanza', 'ar' => 'مهرجان الإلكترونيات المخفضة'],
        ['en' => 'Payday Extravaganza', 'ar' => 'عروض يوم الراتب الكبرى'],
        ['en' => 'Limited Hours Clearance', 'ar' => 'تصفية الساعات المحدودة'],
    ];

    public function definition(): array
    {
        $deal = fake()->randomElement(static::$dealTitles);
        $randomSuffix = fake()->unique()->numberBetween(100, 9999);
        $titleEn = $deal['en'] . ' ' . $randomSuffix;

        return [
            'title' => [
                'en' => $titleEn,
                'ar' => $deal['ar'] . ' ' . $randomSuffix,
            ],
            'slug' => Str::slug($titleEn),
            'banner' => fake()->imageUrl(800, 300, 'sales'),
            'discount_percentage' => fake()->randomFloat(2, 10, 60),
            'starts_at' => now()->subDay(),
            'ends_at' => now()->addDays(fake()->numberBetween(2, 7)),
            'is_active' => true,
        ];
    }

    public function expired(): static
    {
        return $this->state(fn () => [
            'starts_at' => now()->subDays(5),
            'ends_at' => now()->subDay(),
            'is_active' => false,
        ]);
    }

    public function upcoming(): static
    {
        return $this->state(fn () => [
            'starts_at' => now()->addDay(),
            'ends_at' => now()->addDays(6),
            'is_active' => true,
        ]);
    }

    public function withProducts(int $count = 3): static
    {
        return $this->afterCreating(function (FlashDeal $deal) use ($count) {
            $products = Product::inRandomOrder()->limit($count)->get();
            if ($products->isEmpty()) {
                $products = Product::factory()->count($count)->create();
            }

            foreach ($products as $product) {
                $deal->products()->attach($product->id, [
                    'quantity' => fake()->numberBetween(5, 50),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        });
    }
}
