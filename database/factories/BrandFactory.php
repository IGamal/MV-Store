<?php

namespace Database\Factories;

use App\Models\Brand;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Brand>
 */
class BrandFactory extends Factory
{
    protected $model = Brand::class;

    protected static array $sampleBrands = [
        ['en' => 'NovaTech', 'ar' => 'نوفاتيك'],
        ['en' => 'Apex Horizon', 'ar' => 'أبيكس هورايزون'],
        ['en' => 'Lumina Electronics', 'ar' => 'لومينا للإلكترونيات'],
        ['en' => 'Atlas Gear', 'ar' => 'أطلس جير'],
        ['en' => 'Vortex Studio', 'ar' => 'فورتكس ستوديو'],
        ['en' => 'Silk & Velvet', 'ar' => 'سيلك وفيلفيت'],
        ['en' => 'Oasis Crafts', 'ar' => 'حرف الواحة'],
        ['en' => 'Prime Pulse', 'ar' => 'برايم بلس'],
        ['en' => 'Starlight Goods', 'ar' => 'بضائع ستارلايت'],
        ['en' => 'Zenith Lifestyle', 'ar' => 'زينيث لايف ستايل'],
    ];

    public function definition(): array
    {
        $sample = fake()->randomElement(static::$sampleBrands);
        $suffix = fake()->unique()->numberBetween(10, 9999);
        $nameEn = $sample['en'] . ' ' . $suffix;
        $nameAr = $sample['ar'] . ' ' . $suffix;

        return [
            'name' => [
                'en' => $nameEn,
                'ar' => $nameAr,
            ],
            'slug' => Str::slug($nameEn),
            'logo' => null,
            'website' => fake()->url(),
            'is_featured' => fake()->boolean(30),
            'is_active' => true,
        ];
    }

    public function featured(): static
    {
        return $this->state(fn () => [
            'is_featured' => true,
        ]);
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
}
