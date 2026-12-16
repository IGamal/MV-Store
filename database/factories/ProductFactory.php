<?php

namespace Database\Factories;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\Store;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
    protected $model = Product::class;

    protected static array $productTitles = [
        ['en' => 'Wireless Noise-Cancelling Headphones', 'ar' => 'سماعات لاسلكية عازلة للضوضاء'],
        ['en' => 'Ultra Slim Mechanical Keyboard', 'ar' => 'لوحة مفاتيح ميكانيكية فائقة النحافة'],
        ['en' => 'Pro Ergonomic Office Chair', 'ar' => 'كرسي مكتب مريح متطور'],
        ['en' => 'Smart Fitness Watch Series 5', 'ar' => 'ساعة لياقة ذكية الإصدار الخامس'],
        ['en' => 'Organic Arabica Coffee Beans 1kg', 'ar' => 'حبوب بن أرابيكا عضوي 1 كجم'],
        ['en' => '4K Ultra HD Action Camera', 'ar' => 'كاميرا تصوير بدقة 4K عالية الوضوح'],
        ['en' => 'Leather Travel Duffle Bag', 'ar' => 'حقيبة سفر جلدية أنيقة'],
        ['en' => 'Fast Wireless Charging Pad 15W', 'ar' => 'قاعدة شحن لاسلكي سريع 15 واط'],
        ['en' => 'Waterproof Bluetooth Speaker', 'ar' => 'مكبر صوت بلوتوث مقاوم للماء'],
        ['en' => 'Stainless Steel Insulated Bottle', 'ar' => 'قارورة ماء عازلة للحرارة ستانلس ستيل'],
    ];

    public function definition(): array
    {
        $sample = fake()->randomElement(static::$productTitles);
        $uniqueSuffix = fake()->unique()->numberBetween(100, 99999);
        $nameEn = $sample['en'] . ' ' . $uniqueSuffix;
        $nameAr = $sample['ar'] . ' ' . $uniqueSuffix;

        $price = fake()->randomFloat(2, 25, 1200);
        $compareAtPrice = fake()->boolean(60) ? round($price * 1.25, 2) : null;
        $costPrice = round($price * 0.65, 2);

        return [
            'store_id' => Store::factory(),
            'category_id' => Category::factory(),
            'brand_id' => Brand::factory(),
            'name' => [
                'en' => $nameEn,
                'ar' => $nameAr,
            ],
            'slug' => Str::slug($nameEn),
            'short_description' => [
                'en' => fake()->sentence(8),
                'ar' => 'منتج متميز مصنوع بأعلى درجات الإتقان لتوفير أفضل تجربة استخدام.',
            ],
            'description' => [
                'en' => fake()->paragraphs(2, true),
                'ar' => 'تم تصميم هذا المنتج خصيصاً ليجمع بين الأداء العالي والتصميم العصري الجذاب مع متانة فائقة تدوم طويلاً.',
            ],
            'sku' => strtoupper(fake()->unique()->bothify('SKU-###-???-####')),
            'barcode' => fake()->ean13(),
            'price' => $price,
            'compare_at_price' => $compareAtPrice,
            'cost_price' => $costPrice,
            'stock_quantity' => fake()->numberBetween(5, 150),
            'low_stock_threshold' => 5,
            'thumbnail' => null,
            'status' => 'draft',
            'is_featured' => fake()->boolean(20),
            'rating_cache' => fake()->randomFloat(2, 3.5, 5.0),
            'reviews_count' => fake()->numberBetween(0, 30),
            'variants' => [
                'colors' => [
                    [
                        'name' => ['en' => 'Midnight Black', 'ar' => 'أسود ليلي'],
                        'value' => 'black',
                        'hex' => '#18181b',
                        'image' => 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80',
                    ],
                    [
                        'name' => ['en' => 'Titanium Silver', 'ar' => 'فضي تيتانيوم'],
                        'value' => 'silver',
                        'hex' => '#e4e4e7',
                        'image' => 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80',
                    ],
                    [
                        'name' => ['en' => 'Ocean Blue', 'ar' => 'أزرق محيطي'],
                        'value' => 'blue',
                        'hex' => '#2563eb',
                        'image' => 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80',
                    ],
                ],
                'sizes' => [
                    ['name' => ['en' => 'Standard', 'ar' => 'قياسي'], 'value' => 'standard', 'price_diff' => 0],
                    ['name' => ['en' => 'Max / Pro', 'ar' => 'ماكس / برو'], 'value' => 'pro', 'price_diff' => 100],
                ],
                'configurations' => [
                    ['name' => ['en' => '128 GB', 'ar' => '128 جيجابايت'], 'value' => '128gb', 'price_diff' => 0],
                    ['name' => ['en' => '256 GB', 'ar' => '256 جيجابايت'], 'value' => '256gb', 'price_diff' => 100],
                    ['name' => ['en' => '512 GB', 'ar' => '512 جيجابايت'], 'value' => '512gb', 'price_diff' => 250],
                ],
            ],
        ];
    }

    public function published(): static
    {
        return $this->state(fn () => [
            'status' => 'published',
        ]);
    }

    public function draft(): static
    {
        return $this->state(fn () => [
            'status' => 'draft',
        ]);
    }

    public function declined(): static
    {
        return $this->state(fn () => [
            'status' => 'declined',
        ]);
    }

    public function featured(): static
    {
        return $this->state(fn () => [
            'is_featured' => true,
        ]);
    }

    public function outOfStock(): static
    {
        return $this->state(fn () => [
            'stock_quantity' => 0,
        ]);
    }
}
