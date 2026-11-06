<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class StoreSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // 1. Admin User
        $admin = User::firstOrCreate(
            ['email' => 'admin@mv-store.com'],
            [
                'name' => 'Store Admin',
                'role' => User::ROLE_ADMIN,
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'preferred_locale' => 'en',
            ]
        );

        // 2. Vendor User & Store
        $vendorUser = User::firstOrCreate(
            ['email' => 'vendor@mv-store.com'],
            [
                'name' => 'Tariq Al-Mansoor',
                'role' => User::ROLE_VENDOR,
                'phone' => '+966500000001',
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'preferred_locale' => 'ar',
            ]
        );

        $store = Store::firstOrCreate(
            ['slug' => 'tech-horizon'],
            [
                'user_id' => $vendorUser->id,
                'name' => [
                    'en' => 'Tech Horizon',
                    'ar' => 'أفق التقنية',
                ],
                'description' => [
                    'en' => 'Leading vendor for smartphones, laptops, and smart consumer electronics.',
                    'ar' => 'المتجر الرائد للهواتف الذكية وأجهزة الكمبيوتر المحمولة والإلكترونيات الاستهلاكية الذكية.',
                ],
                'status' => 'approved',
                'is_featured' => true,
                'commission_rate' => 10.00,
                'balance' => 1540.00,
            ]
        );

        // 3. Customer User
        User::firstOrCreate(
            ['email' => 'customer@mv-store.com'],
            [
                'name' => 'Sarah Johnson',
                'role' => User::ROLE_USER,
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'preferred_locale' => 'en',
            ]
        );

        // 4. Categories (Bilingual)
        $electronics = Category::firstOrCreate(
            ['slug' => 'electronics'],
            [
                'name' => ['en' => 'Electronics', 'ar' => 'إلكترونيات'],
                'description' => ['en' => 'Gadgets, phones, audio & computing', 'ar' => 'أجهزة ذكية وهواتف وصوتيات'],
                'icon' => 'Smartphone',
                'order' => 1,
            ]
        );

        $fashion = Category::firstOrCreate(
            ['slug' => 'fashion'],
            [
                'name' => ['en' => 'Fashion & Apparel', 'ar' => 'الأزياء والملابس'],
                'description' => ['en' => 'Trendy clothing, shoes & accessories', 'ar' => 'أحدث صيحات الملابس والأحذية والإكسسوارات'],
                'icon' => 'Shirt',
                'order' => 2,
            ]
        );

        // 5. Brands (Bilingual)
        $apple = Brand::firstOrCreate(
            ['slug' => 'apple'],
            [
                'name' => ['en' => 'Apple', 'ar' => 'آبل'],
                'website' => 'https://apple.com',
                'is_featured' => true,
            ]
        );

        $samsung = Brand::firstOrCreate(
            ['slug' => 'samsung'],
            [
                'name' => ['en' => 'Samsung', 'ar' => 'سامسونج'],
                'website' => 'https://samsung.com',
                'is_featured' => true,
            ]
        );

        // 6. Sample Bilingual Products
        Product::firstOrCreate(
            ['slug' => 'iphone-16-pro-max'],
            [
                'store_id' => $store->id,
                'category_id' => $electronics->id,
                'brand_id' => $apple->id,
                'name' => [
                    'en' => 'iPhone 16 Pro Max 256GB - Titanium',
                    'ar' => 'آيفون 16 برو ماكس 256 جيجابايت - تيتانيوم',
                ],
                'short_description' => [
                    'en' => 'A18 Pro chip, 48MP Fusion camera, titanium design.',
                    'ar' => 'شريحة A18 برو، كاميرا فيوجن 48 ميجابكسل، وتصميم من التيتانيوم.',
                ],
                'description' => [
                    'en' => 'The most advanced iPhone with superfast processing and industry-leading battery life.',
                    'ar' => 'أقوى آيفون على الإطلاق بأداء فائق السرعة وبطارية تدوم طوال اليوم.',
                ],
                'sku' => 'IPH16PM-256-TI',
                'price' => 1199.00,
                'compare_at_price' => 1299.00,
                'stock_quantity' => 45,
                'status' => 'active',
                'is_featured' => true,
                'rating_cache' => 4.90,
                'reviews_count' => 128,
            ]
        );

        Product::firstOrCreate(
            ['slug' => 'galaxy-s25-ultra'],
            [
                'store_id' => $store->id,
                'category_id' => $electronics->id,
                'brand_id' => $samsung->id,
                'name' => [
                    'en' => 'Samsung Galaxy S25 Ultra 5G',
                    'ar' => 'سامسونج جالاكسي إس 25 ألترا الجيل الخامس',
                ],
                'short_description' => [
                    'en' => 'Galaxy AI, 200MP camera, Snapdragon 8 Elite.',
                    'ar' => 'مدعوم بالذكاء الاصطناعي Galaxy AI، كاميرا 200 ميجابكسل.',
                ],
                'description' => [
                    'en' => 'Next-gen flagship smartphone with integrated S-Pen and pro-grade photo capture.',
                    'ar' => 'الهاتف الرائد الجديد مع قلم S-Pen مدمج وقدرات تصوير احترافية.',
                ],
                'sku' => 'SAMS25U-512-TI',
                'price' => 1249.00,
                'compare_at_price' => 1349.00,
                'stock_quantity' => 30,
                'status' => 'active',
                'is_featured' => true,
                'rating_cache' => 4.85,
                'reviews_count' => 94,
            ]
        );
    }
}
