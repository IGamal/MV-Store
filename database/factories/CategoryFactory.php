<?php

namespace Database\Factories;

use App\Models\Category;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Category>
 */
class CategoryFactory extends Factory
{
    protected $model = Category::class;

    protected static array $sampleCategories = [
        ['en' => 'Smartphones & Tablets', 'ar' => 'الهواتف الذكية والأجهزة اللوحية', 'icon' => 'Smartphone'],
        ['en' => 'Computers & Laptops', 'ar' => 'أجهزة الكمبيوتر والمحمول', 'icon' => 'Laptop'],
        ['en' => 'Audio & Headphones', 'ar' => 'الصوتيات وسماعات الرأس', 'icon' => 'Headphones'],
        ['en' => 'Watches & Wearables', 'ar' => 'الساعات والأجهزة الذكية', 'icon' => 'Watch'],
        ['en' => 'Cameras & Photography', 'ar' => 'الكاميرات والتصوير', 'icon' => 'Camera'],
        ['en' => 'Gaming & Consoles', 'ar' => 'ألعاب الفيديو ومنصات الألعاب', 'icon' => 'Gamepad2'],
        ['en' => 'Home Appliances', 'ar' => 'الأجهزة المنزلية', 'icon' => 'Home'],
        ['en' => 'Men\'s Fashion', 'ar' => 'أزياء رجالية', 'icon' => 'Shirt'],
        ['en' => 'Women\'s Fashion', 'ar' => 'أزياء نسائية', 'icon' => 'Sparkles'],
        ['en' => 'Sports & Outdoors', 'ar' => 'الرياضة والأنشطة الخارجية', 'icon' => 'Dumbbell'],
        ['en' => 'Beauty & Personal Care', 'ar' => 'الجمال والعناية الشخصية', 'icon' => 'Heart'],
        ['en' => 'Books & Office', 'ar' => 'الكتب والمستلزمات المكتبية', 'icon' => 'Book'],
    ];

    public function definition(): array
    {
        $sample = fake()->randomElement(static::$sampleCategories);
        $randomSuffix = fake()->unique()->numberBetween(10, 9999);
        $slug = Str::slug($sample['en']) . '-' . $randomSuffix;

        return [
            'parent_id' => null,
            'name' => [
                'en' => $sample['en'] . ' ' . $randomSuffix,
                'ar' => $sample['ar'] . ' ' . $randomSuffix,
            ],
            'slug' => $slug,
            'description' => [
                'en' => fake()->sentence(10),
                'ar' => 'تصفح تشكيلة واسعة من أرقى المنتجات ضمن هذا القسم المميز.',
            ],
            'icon' => $sample['icon'],
            'image' => null,
            'order' => fake()->numberBetween(0, 20),
            'is_active' => true,
        ];
    }

    public function active(): static
    {
        return $this->state(fn () => [
            'is_active' => true,
        ]);
    }

    public function inactive(): static
    {
        return $this->state(fn () => [
            'is_active' => false,
        ]);
    }

    public function subcategory(?Category $parent = null): static
    {
        return $this->state(fn () => [
            'parent_id' => $parent?->id ?? Category::factory(),
        ]);
    }
}
