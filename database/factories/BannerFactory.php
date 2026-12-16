<?php

namespace Database\Factories;

use App\Models\Banner;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Banner>
 */
class BannerFactory extends Factory
{
    protected $model = Banner::class;

    protected static array $sampleBanners = [
        [
            'en' => 'Mega Summer Tech Sale',
            'ar' => 'تخفيضات الصيف الكبرى على التقنية',
            'subtitle_en' => 'Up to 50% off on smartphones, laptops and accessories.',
            'subtitle_ar' => 'خصومات تصل إلى 50٪ على الهواتف وأجهزة الكمبيوتر والإكسسوارات.',
        ],
        [
            'en' => 'New Season Fashion Arrivals',
            'ar' => 'أحدث تشكيلات الموسم الجديد للموضة',
            'subtitle_en' => 'Discover the trendiest styles with fast doorstep delivery.',
            'subtitle_ar' => 'اكتشف أرقى خطوط الموضة مع خدمة التوصيل السريع إلى باب منزلك.',
        ],
        [
            'en' => 'Upgrade Your Home Living',
            'ar' => 'جدد منزلك مع أفضل الأجهزة العصرية',
            'subtitle_en' => 'Smart appliances and home comfort at unbeatable prices.',
            'subtitle_ar' => 'أجهزة منزلية ذكية ومستلزمات منزلية بأسعار لا تقبل المنافسة.',
        ],
        [
            'en' => 'Exclusive Weekend Deals',
            'ar' => 'عروض نهاية الأسبوع الحصرية',
            'subtitle_en' => 'Save big on selected top brands before stock runs out.',
            'subtitle_ar' => 'وفّر الكثير على أرقى العلامات التجارية قبل نفاد الكمية.',
        ],
    ];

    public function definition(): array
    {
        $sample = fake()->randomElement(static::$sampleBanners);

        return [
            'title' => [
                'en' => $sample['en'],
                'ar' => $sample['ar'],
            ],
            'subtitle' => [
                'en' => $sample['subtitle_en'],
                'ar' => $sample['subtitle_ar'],
            ],
            'image' => fake()->imageUrl(1200, 450, 'commerce'),
            'link' => fake()->randomElement(['/products', '/categories', '/flash-deals']),
            'position' => fake()->randomElement(['hero', 'sidebar', 'middle', 'footer']),
            'order' => fake()->numberBetween(0, 10),
            'is_active' => true,
        ];
    }

    public function hero(): static
    {
        return $this->state(fn () => [
            'position' => 'hero',
        ]);
    }

    public function inactive(): static
    {
        return $this->state(fn () => [
            'is_active' => false,
        ]);
    }
}
