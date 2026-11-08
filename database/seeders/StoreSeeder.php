<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\CartItem;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\CouponUsage;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\Review;
use App\Models\SocialAccount;
use App\Models\Store;
use App\Models\User;
use App\Models\UserAddress;
use App\Models\VendorPayout;
use App\Models\Wishlist;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class StoreSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // =========================================================================
        // 1. Guaranteed Demo Accounts
        // =========================================================================

        // Admin Accounts
        $admin = User::firstOrCreate(
            ['email' => 'admin@mv-store.com'],
            [
                'name' => 'Store Admin',
                'role' => User::ROLE_ADMIN,
                'phone' => '+966500000000',
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'preferred_locale' => 'en',
                'preferred_theme' => 'system',
                'is_active' => true,
            ]
        );

        User::firstOrCreate(
            ['email' => 'admin@admin.com'],
            [
                'name' => 'Admin User',
                'role' => User::ROLE_ADMIN,
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'preferred_locale' => 'en',
                'is_active' => true,
            ]
        );

        // Vendor Accounts
        $vendorUser = User::firstOrCreate(
            ['email' => 'vendor@mv-store.com'],
            [
                'name' => 'Tariq Al-Mansoor',
                'role' => User::ROLE_VENDOR,
                'phone' => '+966500000001',
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'preferred_locale' => 'ar',
                'preferred_theme' => 'system',
                'is_active' => true,
            ]
        );

        User::firstOrCreate(
            ['email' => 'vendor@vendor.com'],
            [
                'name' => 'Vendor Merchant',
                'role' => User::ROLE_VENDOR,
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'preferred_locale' => 'en',
                'is_active' => true,
            ]
        );

        // Primary Demo Store
        $primaryStore = Store::firstOrCreate(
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
                'email' => 'contact@techhorizon.com',
                'phone' => '+966500000001',
                'address' => 'Riyadh, King Fahd Road, Tech District',
                'status' => 'approved',
                'is_featured' => true,
                'commission_rate' => 10.00,
                'balance' => 1850.00,
            ]
        );

        // Second Demo Store for Multi-Storefront demonstration
        $secondStore = Store::firstOrCreate(
            ['slug' => 'apex-audio-labs'],
            [
                'user_id' => $vendorUser->id,
                'name' => [
                    'en' => 'Apex Audio Labs',
                    'ar' => 'معامل أبيكس للصوتيات',
                ],
                'description' => [
                    'en' => 'High-fidelity audio equipment, studio monitoring headphones, and pro microphones.',
                    'ar' => 'أجهزة صوتية فائقة الدقة وسماعات استوديو وميكروفونات احترافية.',
                ],
                'email' => 'audio@apex-audio.com',
                'phone' => '+966500000099',
                'address' => 'Jeddah, Audio Tech Zone',
                'status' => 'approved',
                'is_featured' => true,
                'commission_rate' => 10.00,
                'balance' => 450.00,
            ]
        );

        // Customer Demo Accounts
        $customer = User::firstOrCreate(
            ['email' => 'user@mv-store.com'],
            [
                'name' => 'Sarah Johnson',
                'role' => User::ROLE_USER,
                'phone' => '+966500000003',
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'preferred_locale' => 'en',
                'preferred_theme' => 'system',
                'is_active' => true,
            ]
        );

        User::firstOrCreate(
            ['email' => 'user@user.com'],
            [
                'name' => 'Customer User',
                'role' => User::ROLE_USER,
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'preferred_locale' => 'en',
                'is_active' => true,
            ]
        );

        // Customer Shipping Address
        UserAddress::firstOrCreate(
            ['user_id' => $customer->id, 'is_default' => true],
            [
                'type' => 'shipping',
                'full_name' => 'Sarah Johnson',
                'phone' => '+966500000003',
                'country' => 'Saudi Arabia',
                'city' => 'Riyadh',
                'district' => 'Al-Olaya',
                'street_address' => 'King Fahd Rd, Building 142',
                'postal_code' => '12214',
            ]
        );

        // Link a demo social account
        SocialAccount::firstOrCreate(
            ['provider' => 'google', 'provider_id' => '109876543210123'],
            [
                'user_id' => $customer->id,
                'nickname' => 'sarah_j',
                'token' => 'demo_mock_google_token',
                'expires_at' => now()->addDays(60),
            ]
        );

        // Base Seed Categories
        $electronics = Category::firstOrCreate(
            ['slug' => 'electronics'],
            [
                'name' => ['en' => 'Electronics', 'ar' => 'إلكترونيات'],
                'description' => ['en' => 'Gadgets, phones, audio & computing', 'ar' => 'أجهزة ذكية وهواتف وصوتيات'],
                'icon' => 'Smartphone',
                'order' => 1,
                'is_active' => true,
            ]
        );

        $fashion = Category::firstOrCreate(
            ['slug' => 'fashion'],
            [
                'name' => ['en' => 'Fashion & Apparel', 'ar' => 'الأزياء والملابس'],
                'description' => ['en' => 'Trendy clothing, shoes & accessories', 'ar' => 'أحدث صيحات الملابس والأحذية والإكسسوارات'],
                'icon' => 'Shirt',
                'order' => 2,
                'is_active' => true,
            ]
        );

        // Base Seed Brands
        $apple = Brand::firstOrCreate(
            ['slug' => 'apple'],
            [
                'name' => ['en' => 'Apple', 'ar' => 'آبل'],
                'website' => 'https://apple.com',
                'is_featured' => true,
                'is_active' => true,
            ]
        );

        $samsung = Brand::firstOrCreate(
            ['slug' => 'samsung'],
            [
                'name' => ['en' => 'Samsung', 'ar' => 'سامسونج'],
                'website' => 'https://samsung.com',
                'is_featured' => true,
                'is_active' => true,
            ]
        );

        // Base Seed Products
        $p1 = Product::firstOrCreate(
            ['slug' => 'iphone-16-pro-max'],
            [
                'store_id' => $primaryStore->id,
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
                'status' => 'published',
                'is_featured' => true,
                'rating_cache' => 4.90,
                'reviews_count' => 128,
                'variants' => [
                    'colors' => [
                        [
                            'name' => ['en' => 'Natural Titanium', 'ar' => 'تيتانيوم طبيعي'],
                            'value' => 'natural',
                            'hex' => '#9e9a93',
                            'image' => 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=800&auto=format&fit=crop',
                        ],
                        [
                            'name' => ['en' => 'Desert Titanium', 'ar' => 'تيتانيوم صحراوي'],
                            'value' => 'desert',
                            'hex' => '#c8b29b',
                            'image' => 'https://images.unsplash.com/photo-1591337676887-a217a6970a8a?w=800&auto=format&fit=crop',
                        ],
                        [
                            'name' => ['en' => 'Black Titanium', 'ar' => 'تيتانيوم أسود'],
                            'value' => 'black',
                            'hex' => '#18181b',
                            'image' => 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800&auto=format&fit=crop',
                        ],
                        [
                            'name' => ['en' => 'White Titanium', 'ar' => 'تيتانيوم أبيض'],
                            'value' => 'white',
                            'hex' => '#f4f4f5',
                            'image' => 'https://images.unsplash.com/photo-1575695342320-d2d2d2f9b73f?w=800&auto=format&fit=crop',
                        ],
                    ],
                    'sizes' => [
                        ['name' => ['en' => 'Pro (6.3")', 'ar' => 'برو (6.3 بوصة)'], 'value' => 'pro', 'price_diff' => 0],
                        ['name' => ['en' => 'Pro Max (6.9")', 'ar' => 'برو ماكس (6.9 بوصة)'], 'value' => 'pro_max', 'price_diff' => 100],
                    ],
                    'configurations' => [
                        ['name' => ['en' => '256 GB', 'ar' => '256 جيجابايت'], 'value' => '256gb', 'price_diff' => 0],
                        ['name' => ['en' => '512 GB', 'ar' => '512 جيجابايت'], 'value' => '512gb', 'price_diff' => 200],
                        ['name' => ['en' => '1 TB', 'ar' => '1 تيرابايت'], 'value' => '1tb', 'price_diff' => 400],
                    ],
                ],
            ]
        );

        $p2 = Product::firstOrCreate(
            ['slug' => 'galaxy-s25-ultra'],
            [
                'store_id' => $primaryStore->id,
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
                'status' => 'published',
                'is_featured' => true,
                'rating_cache' => 4.85,
                'reviews_count' => 94,
                'variants' => [
                    'colors' => [
                        [
                            'name' => ['en' => 'Titanium Gray', 'ar' => 'رمادي تيتانيوم'],
                            'value' => 'gray',
                            'hex' => '#6b7280',
                            'image' => 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=800&auto=format&fit=crop',
                        ],
                        [
                            'name' => ['en' => 'Titanium Black', 'ar' => 'أسود تيتانيوم'],
                            'value' => 'black',
                            'hex' => '#111827',
                            'image' => 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=800&auto=format&fit=crop',
                        ],
                        [
                            'name' => ['en' => 'Titanium Violet', 'ar' => 'بنفسجي تيتانيوم'],
                            'value' => 'violet',
                            'hex' => '#7c3aed',
                            'image' => 'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=800&auto=format&fit=crop',
                        ],
                    ],
                    'sizes' => [
                        ['name' => ['en' => 'Standard Edition', 'ar' => 'الإصدار القياسي'], 'value' => 'standard', 'price_diff' => 0],
                    ],
                    'configurations' => [
                        ['name' => ['en' => '256 GB', 'ar' => '256 جيجابايت'], 'value' => '256gb', 'price_diff' => 0],
                        ['name' => ['en' => '512 GB', 'ar' => '512 جيجابايت'], 'value' => '512gb', 'price_diff' => 150],
                        ['name' => ['en' => '1 TB', 'ar' => '1 تيرابايت'], 'value' => '1tb', 'price_diff' => 350],
                    ],
                ],
            ]
        );

        // =========================================================================
        // 2. Factory Generated Multi-Vendor Data
        // =========================================================================

        // A. Generate additional bilingual Categories & Subcategories using CategoryFactory
        $additionalCategories = Category::factory()->count(4)->create();
        foreach ($additionalCategories as $parentCat) {
            Category::factory()->count(2)->subcategory($parentCat)->create();
        }

        // B. Generate additional bilingual Brands using BrandFactory
        $additionalBrands = Brand::factory()->count(6)->create();
        $allBrands = Brand::all();
        $allCategories = Category::all();

        // C. Generate additional Stores with Vendors using StoreFactory
        // 3 Approved stores
        $approvedStores = Store::factory()->count(3)->approved()->create();
        // 2 Pending stores (for admin review demo)
        $pendingStores = Store::factory()->count(2)->pending()->create();
        // 1 Blocked store (for admin block/unblock demo)
        $blockedStore = Store::factory()->blocked()->create();

        $activeStores = Store::where('status', 'approved')->get();

        // D. Generate Products using ProductFactory across stores, categories, and brands
        $createdProducts = collect([$p1, $p2]);

        foreach ($activeStores as $store) {
            // Published products
            $published = Product::factory()->count(3)->published()->create([
                'store_id' => $store->id,
                'category_id' => $allCategories->random()->id,
                'brand_id' => $allBrands->random()->id,
            ]);

            // Draft product (for vendor publishing demo)
            $draft = Product::factory()->draft()->create([
                'store_id' => $store->id,
                'category_id' => $allCategories->random()->id,
                'brand_id' => $allBrands->random()->id,
            ]);

            // Declined product (for admin decline demo)
            $declined = Product::factory()->declined()->create([
                'store_id' => $store->id,
                'category_id' => $allCategories->random()->id,
                'brand_id' => $allBrands->random()->id,
            ]);

            $createdProducts = $createdProducts->concat($published)->concat([$draft, $declined]);
        }

        // E. Generate Product Images using ProductImageFactory
        foreach ($createdProducts as $prod) {
            ProductImage::factory()->primary()->create([
                'product_id' => $prod->id,
            ]);
            ProductImage::factory()->count(2)->create([
                'product_id' => $prod->id,
            ]);
        }

        // F. Generate Customer Users using UserFactory
        $customers = User::factory()->count(8)->create([
            'role' => User::ROLE_USER,
        ]);
        $allCustomers = User::where('role', User::ROLE_USER)->get();

        // G. Generate Addresses & Social Accounts for Customers
        foreach ($allCustomers as $cust) {
            UserAddress::factory()->shipping()->default()->create([
                'user_id' => $cust->id,
            ]);

            // 50% chance of social account
            if (fake()->boolean(50)) {
                SocialAccount::factory()->create([
                    'user_id' => $cust->id,
                ]);
            }
        }

        // H. Generate Orders & Order Items using OrderFactory and OrderItemFactory
        foreach ($allCustomers as $cust) {
            $orderCount = fake()->numberBetween(1, 2);
            for ($i = 0; $i < $orderCount; $i++) {
                $order = Order::factory()->create([
                    'user_id' => $cust->id,
                ]);

                // Create 1-3 items for each order
                $selectedProducts = $createdProducts->where('status', 'published')->random(min(3, $createdProducts->where('status', 'published')->count()));
                foreach ($selectedProducts as $prod) {
                    $itemPrice = $prod->price;
                    $itemQty = fake()->numberBetween(1, 3);
                    $commission = $prod->store->commission_rate ?? 10.00;
                    $totalPrice = $itemPrice * $itemQty;
                    $earning = round($totalPrice * (1 - ($commission / 100)), 2);

                    $orderItem = OrderItem::factory()->create([
                        'order_id' => $order->id,
                        'store_id' => $prod->store_id,
                        'product_id' => $prod->id,
                        'product_name' => $prod->name,
                        'price' => $itemPrice,
                        'quantity' => $itemQty,
                        'vendor_commission_rate' => $commission,
                        'vendor_earning' => $earning,
                        'fulfillment_status' => fake()->randomElement(['pending', 'processing', 'shipped', 'delivered']),
                    ]);

                    // I. Generate Reviews using ReviewFactory for some ordered products
                    if (fake()->boolean(50)) {
                        Review::factory()->create([
                            'user_id' => $cust->id,
                            'product_id' => $prod->id,
                            'order_item_id' => $orderItem->id,
                            'is_approved' => fake()->boolean(60), // 60% approved, 40% pending admin moderation
                        ]);
                    }
                }
            }
        }

        // J. Generate Cart Items using CartItemFactory for some users
        foreach ($allCustomers->take(5) as $cust) {
            $cartProduct = $createdProducts->where('status', 'published')->random();
            CartItem::factory()->create([
                'user_id' => $cust->id,
                'product_id' => $cartProduct->id,
            ]);
        }

        // K. Generate Vendor Payouts using VendorPayoutFactory
        foreach ($activeStores as $st) {
            VendorPayout::factory()->count(2)->create([
                'store_id' => $st->id,
            ]);
        }

        // L. Seed Enterprise Coupons
        Coupon::firstOrCreate(
            ['code' => 'WELCOME20'],
            [
                'name' => [
                    'en' => 'Welcome Customer 20% Off',
                    'ar' => 'خصم الترحيب 20% للعملاء الجدد',
                ],
                'description' => [
                    'en' => 'Get 20% discount on your first order over $100 across all stores.',
                    'ar' => 'احصل على خصم 20% على طلبك الأول بقيمة تتجاوز 100 دولار لجميع المتاجر.',
                ],
                'discount_type' => 'percentage',
                'discount_value' => 20.00,
                'max_discount_amount' => 50.00,
                'min_order_amount' => 100.00,
                'usage_limit_total' => 1000,
                'usage_limit_per_user' => 1,
                'times_used' => 42,
                'store_id' => null, // Platform-wide
                'start_date' => now()->subDays(10),
                'end_date' => now()->addMonths(6),
                'is_active' => true,
                'created_by' => $admin->id,
            ]
        );

        Coupon::firstOrCreate(
            ['code' => 'SUMMER50'],
            [
                'name' => [
                    'en' => 'Mega Summer $50 Off',
                    'ar' => 'خصم الصيف الكبير 50 دولار',
                ],
                'description' => [
                    'en' => 'Fixed $50 savings on any purchase of $250 or more.',
                    'ar' => 'وفر 50 دولار فورياً عند الشراء بقيمة 250 دولار أو أكثر.',
                ],
                'discount_type' => 'fixed_amount',
                'discount_value' => 50.00,
                'max_discount_amount' => null,
                'min_order_amount' => 250.00,
                'usage_limit_total' => 500,
                'usage_limit_per_user' => 2,
                'times_used' => 18,
                'store_id' => null,
                'start_date' => now()->subDays(5),
                'end_date' => now()->addMonths(3),
                'is_active' => true,
                'created_by' => $admin->id,
            ]
        );

        if ($activeStores->isNotEmpty()) {
            Coupon::firstOrCreate(
                ['code' => 'VENDOR15'],
                [
                    'name' => [
                        'en' => 'Store Exclusive 15% Off',
                        'ar' => 'خصم المتجر الحصري 15%',
                    ],
                    'description' => [
                        'en' => 'Special promotion for verified vendor products.',
                        'ar' => 'عرض خاص على منتجات التاجر المعتمد.',
                    ],
                    'discount_type' => 'percentage',
                    'discount_value' => 15.00,
                    'max_discount_amount' => 30.00,
                    'min_order_amount' => 75.00,
                    'usage_limit_total' => 200,
                    'usage_limit_per_user' => 1,
                    'times_used' => 9,
                    'store_id' => $activeStores->first()->id,
                    'start_date' => now()->subDays(2),
                    'end_date' => now()->addMonths(2),
                    'is_active' => true,
                    'created_by' => $admin->id,
                ]
            );
        }

        Coupon::firstOrCreate(
            ['code' => 'EXPIRED10'],
            [
                'name' => [
                    'en' => 'Old Flash Deal 10%',
                    'ar' => 'عرض منتهي 10%',
                ],
                'description' => [
                    'en' => 'Expired flash promo code.',
                    'ar' => 'كوبون عرض خاطف منتهي الصلاحية.',
                ],
                'discount_type' => 'percentage',
                'discount_value' => 10.00,
                'max_discount_amount' => 20.00,
                'min_order_amount' => 50.00,
                'usage_limit_total' => 100,
                'usage_limit_per_user' => 1,
                'times_used' => 100,
                'store_id' => null,
                'start_date' => now()->subMonths(2),
                'end_date' => now()->subDays(5),
                'is_active' => false,
                'created_by' => $admin->id,
            ]
        );

        // M. Seed Payment Methods for Customers using PaymentMethodFactory
        PaymentMethod::firstOrCreate(
            ['user_id' => $customer->id, 'last_four' => '4242'],
            [
                'type' => 'credit_card',
                'card_brand' => 'Visa',
                'holder_name' => $customer->name,
                'expiry_month' => 12,
                'expiry_year' => (int) date('Y') + 3,
                'is_default' => true,
            ]
        );

        PaymentMethod::firstOrCreate(
            ['user_id' => $customer->id, 'type' => 'paypal'],
            [
                'holder_name' => $customer->name,
                'paypal_email' => $customer->email,
                'is_default' => false,
            ]
        );

        foreach ($allCustomers->slice(1) as $c) {
            PaymentMethod::factory()->create([
                'user_id' => $c->id,
            ]);
        }

        // N. Seed Wishlists using WishlistFactory
        $publishedProducts = $createdProducts->where('status', 'published');
        if ($publishedProducts->isNotEmpty()) {
            Wishlist::firstOrCreate([
                'user_id' => $customer->id,
                'product_id' => $publishedProducts->first()->id,
            ]);

            foreach ($allCustomers as $c) {
                Wishlist::factory()->create([
                    'user_id' => $c->id,
                    'product_id' => $publishedProducts->random()->id,
                ]);
            }
        }

        // O. Seed Coupon Usages using CouponUsageFactory
        $welcomeCoupon = Coupon::where('code', 'WELCOME20')->first();
        if ($welcomeCoupon) {
            $sampleOrders = Order::take(3)->get();
            foreach ($sampleOrders as $ord) {
                CouponUsage::firstOrCreate(
                    ['order_id' => $ord->id],
                    [
                        'coupon_id' => $welcomeCoupon->id,
                        'user_id' => $ord->user_id,
                        'discount_amount' => 20.00,
                        'created_at' => now(),
                    ]
                );
            }
        }
    }
}
