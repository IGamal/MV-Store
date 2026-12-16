<?php

namespace Database\Seeders;

use App\Models\AdCampaign;
use App\Models\AdClick;
use App\Models\OrderShipment;
use App\Models\VendorTier;
use App\Models\VendorTierSubscription;
use App\Models\AbandonedCart;
use App\Models\AuditLog;
use App\Models\Banner;
use App\Models\FlashDeal;
use App\Models\GiftCard;
use App\Models\GoodwillCreditRequest;
use App\Models\LoyaltyTransaction;
use App\Models\Order;
use App\Models\OrderDispute;
use App\Models\Product;
use App\Models\ProductAnswer;
use App\Models\ProductQuestion;
use App\Models\StockAlert;
use App\Models\Store;
use App\Models\StoreReview;
use App\Models\SupportChat;
use App\Models\User;
use Illuminate\Database\Seeder;

class BatchFeaturesSeeder extends Seeder
{
    /**
     * Run the database seeds for all new features.
     */
    public function run(): void
    {
        $admin = User::where('role', User::ROLE_ADMIN)->first() ?? User::factory()->admin()->create();
        $customers = User::where('role', User::ROLE_USER)->get();
        if ($customers->isEmpty()) {
            $customers = User::factory()->count(5)->create();
        }
        $primaryCustomer = $customers->first();

        $stores = Store::where('status', 'approved')->get();
        if ($stores->isEmpty()) {
            $stores = Store::factory()->count(2)->create();
        }
        $primaryStore = $stores->first();

        $products = Product::where('status', 'published')->get();
        if ($products->isEmpty()) {
            $products = Product::factory()->count(10)->create(['store_id' => $primaryStore->id]);
        }

        $orders = Order::all();
        if ($orders->isEmpty()) {
            $orders = Order::factory()->count(5)->create([
                'user_id' => $primaryCustomer->id,
                'store_id' => $primaryStore->id,
            ]);
        }

        $customerServiceAgent = User::where('role', User::ROLE_CUSTOMER_SERVICE)->first()
            ?? User::factory()->customerService()->create();

        // 1. Abandoned Carts
        foreach ($customers->take(3) as $c) {
            AbandonedCart::factory()->create([
                'user_id' => $c->id,
                'email' => $c->email,
            ]);
        }
        AbandonedCart::factory()->reminderSent()->create([
            'user_id' => $primaryCustomer->id,
            'email' => $primaryCustomer->email,
        ]);
        AbandonedCart::factory()->recovered()->create([
            'user_id' => $primaryCustomer->id,
            'email' => $primaryCustomer->email,
        ]);
        AbandonedCart::factory()->guest()->count(2)->create();

        // 2. Audit Logs
        AuditLog::factory()->count(6)->create([
            'user_id' => $admin->id,
            'user_name' => $admin->name,
            'user_role' => $admin->role,
        ]);

        // 3. Homepage Banners
        Banner::factory()->hero()->create([
            'order' => 1,
            'title' => [
                'en' => 'Summer Electronics Mega Festival',
                'ar' => 'مهرجان الصيف للإلكترونيات الذكية',
            ],
            'subtitle' => [
                'en' => 'Save up to 40% on top rated phones, laptops and audio gear.',
                'ar' => 'خصومات حصرية تصل إلى 40% على أفضل الهواتف الذكية وأجهزة الصوت.',
            ],
            'link' => '/flash-deals',
            'is_active' => true,
        ]);

        Banner::factory()->hero()->create([
            'order' => 2,
            'title' => [
                'en' => 'Premium Multi-Vendor Storefronts',
                'ar' => 'أفضل المتاجر المعتمدة والماركات العالمية',
            ],
            'subtitle' => [
                'en' => 'Direct warranty, instant support and tracked express shipping.',
                'ar' => 'ضمان مباشر ودعم فني متواصل وشحن سريع وموثوق.',
            ],
            'link' => '/stores',
            'is_active' => true,
        ]);

        Banner::factory()->count(2)->create([
            'position' => 'middle',
            'order' => 3,
        ]);

        // 4. Flash Deals
        $activeDeal = FlashDeal::factory()->create([
            'title' => [
                'en' => 'Weekend Super Tech Blast',
                'ar' => 'تخفيضات نهاية الأسبوع التقنية الكبرى',
            ],
            'discount_percentage' => 30.00,
            'starts_at' => now()->subDay(),
            'ends_at' => now()->addDays(3),
            'is_active' => true,
        ]);

        foreach ($products->take(4) as $prod) {
            $activeDeal->products()->syncWithoutDetaching([
                $prod->id => ['quantity' => 15, 'created_at' => now(), 'updated_at' => now()],
            ]);
        }

        $upcomingDeal = FlashDeal::factory()->upcoming()->create([
            'title' => [
                'en' => 'Next Week Lifestyle Clearance',
                'ar' => 'تصفية الأسبوع القادم لمستلزمات الحياة العصرية',
            ],
            'discount_percentage' => 20.00,
        ]);

        foreach ($products->slice(2, 3) as $prod) {
            $upcomingDeal->products()->syncWithoutDetaching([
                $prod->id => ['quantity' => 25, 'created_at' => now(), 'updated_at' => now()],
            ]);
        }

        // 5. Gift Cards
        GiftCard::factory()->count(3)->create();
        GiftCard::factory()->partiallyUsed(35.50)->create([
            'initial_balance' => 100.00,
        ]);
        GiftCard::factory()->redeemed()->create([
            'initial_balance' => 50.00,
        ]);

        // 6. Goodwill Credit Requests
        $supportChat = SupportChat::first() ?? SupportChat::factory()->create([
            'user_id' => $primaryCustomer->id,
            'assigned_to' => $customerServiceAgent->id,
        ]);

        GoodwillCreditRequest::factory()->create([
            'support_chat_id' => $supportChat->id,
            'user_id' => $primaryCustomer->id,
            'agent_id' => $customerServiceAgent->id,
            'order_id' => $orders->first()?->id,
            'status' => 'pending',
            'amount' => 15.00,
        ]);

        GoodwillCreditRequest::factory()->approved()->create([
            'support_chat_id' => $supportChat->id,
            'user_id' => $primaryCustomer->id,
            'agent_id' => $customerServiceAgent->id,
            'admin_id' => $admin->id,
            'order_id' => $orders->skip(1)->first()?->id,
            'amount' => 25.00,
        ]);

        // 7. Loyalty Transactions
        foreach ($customers->take(3) as $c) {
            LoyaltyTransaction::factory()->earned()->create(['user_id' => $c->id]);
            LoyaltyTransaction::factory()->bonus()->create(['user_id' => $c->id]);
            $c->increment('loyalty_points', 150);
        }
        LoyaltyTransaction::factory()->redeemed()->create(['user_id' => $primaryCustomer->id]);

        // 8. Order Disputes
        if ($orders->isNotEmpty()) {
            OrderDispute::factory()->create([
                'order_id' => $orders->first()->id,
                'store_id' => $orders->first()->store_id ?? $primaryStore->id,
                'user_id' => $orders->first()->user_id,
                'status' => 'open',
            ]);

            if ($orders->count() > 1) {
                OrderDispute::factory()->vendorReplied()->create([
                    'order_id' => $orders->skip(1)->first()->id,
                    'store_id' => $orders->skip(1)->first()->store_id ?? $primaryStore->id,
                    'user_id' => $orders->skip(1)->first()->user_id,
                ]);
            }

            if ($orders->count() > 2) {
                OrderDispute::factory()->resolvedRefund(45.00)->create([
                    'order_id' => $orders->skip(2)->first()->id,
                    'store_id' => $orders->skip(2)->first()->store_id ?? $primaryStore->id,
                    'user_id' => $orders->skip(2)->first()->user_id,
                ]);
            }
        }

        // 9. Product Questions & Answers
        foreach ($products->take(5) as $prod) {
            $question1 = ProductQuestion::factory()->create([
                'product_id' => $prod->id,
                'user_id' => $customers->random()->id,
            ]);

            ProductAnswer::factory()->vendor()->create([
                'product_question_id' => $question1->id,
                'user_id' => $prod->store?->user_id ?? $admin->id,
            ]);

            $question2 = ProductQuestion::factory()->create([
                'product_id' => $prod->id,
                'user_id' => $customers->random()->id,
            ]);

            ProductAnswer::factory()->customer()->create([
                'product_question_id' => $question2->id,
                'user_id' => $customers->random()->id,
            ]);
        }

        // 10. Stock Alerts
        foreach ($products->take(4) as $prod) {
            StockAlert::factory()->create([
                'product_id' => $prod->id,
                'user_id' => $customers->random()->id,
            ]);
            StockAlert::factory()->notified()->create([
                'product_id' => $prod->id,
                'user_id' => $primaryCustomer->id,
            ]);
            StockAlert::factory()->guest()->create([
                'product_id' => $prod->id,
            ]);
        }

        // 11. Store Reviews
        foreach ($stores as $st) {
            foreach ($customers->take(3) as $c) {
                StoreReview::factory()->create([
                    'store_id' => $st->id,
                    'user_id' => $c->id,
                ]);
            }

            StoreReview::factory()->withReply()->create([
                'store_id' => $st->id,
                'user_id' => $primaryCustomer->id,
            ]);
        }

        // 12. Vendor Subscription Tiers (Memberships)
        $basicTier = VendorTier::firstOrCreate(
            ['slug' => 'basic'],
            [
                'name' => ['en' => 'Starter Merchant', 'ar' => 'تاجر مبتدئ'],
                'description' => ['en' => 'Standard seller tools with regular commissions', 'ar' => 'أدوات بيع قياسية بعمولة عادية'],
                'price_monthly' => 0.00,
                'price_yearly' => 0.00,
                'commission_rate' => 15.00,
                'max_products' => 50,
                'payout_frequency_days' => 14,
                'has_verified_badge' => false,
                'has_priority_placement' => false,
                'has_advanced_analytics' => false,
                'badge_color' => 'gray',
                'features_list' => ['15% marketplace commission', '14-day standard payout cycle', 'Up to 50 active listings'],
                'is_active' => true,
            ]
        );

        $proTier = VendorTier::firstOrCreate(
            ['slug' => 'pro'],
            [
                'name' => ['en' => 'Pro Merchant', 'ar' => 'تاجر محترف'],
                'description' => ['en' => 'Lower commissions, verified badge, and priority search ranking', 'ar' => 'عمولة مخفضة وشارة توثيق وأولوية ظهور'],
                'price_monthly' => 49.00,
                'price_yearly' => 490.00,
                'commission_rate' => 8.00,
                'max_products' => 300,
                'payout_frequency_days' => 7,
                'has_verified_badge' => true,
                'has_priority_placement' => true,
                'has_advanced_analytics' => true,
                'badge_color' => 'blue',
                'features_list' => ['Reduced 8% marketplace commission', '7-day accelerated payout cycle', 'Official Verified Merchant Blue Badge', 'Priority placement in search results'],
                'is_active' => true,
            ]
        );

        $eliteTier = VendorTier::firstOrCreate(
            ['slug' => 'elite'],
            [
                'name' => ['en' => 'Elite Partner', 'ar' => 'شريك نخبوي'],
                'description' => ['en' => 'Lowest commission, instant 3-day payouts, unlimited listings', 'ar' => 'أدنى عمولة وسحب فوري وقوائم غير محدودة'],
                'price_monthly' => 99.00,
                'price_yearly' => 990.00,
                'commission_rate' => 5.00,
                'max_products' => null,
                'payout_frequency_days' => 3,
                'has_verified_badge' => true,
                'has_priority_placement' => true,
                'has_advanced_analytics' => true,
                'badge_color' => 'amber',
                'features_list' => ['Ultra-low 5% marketplace commission', '3-day rapid payout cycle', 'Gold Verified Partner Badge', 'Top homepage & search placement', 'Unlimited product listings'],
                'is_active' => true,
            ]
        );

        // Assign Pro Tier to primaryStore
        $primaryStore->update([
            'vendor_tier_id' => $proTier->id,
            'is_verified' => true,
            'tier_subscribed_at' => now()->subMonth(),
            'tier_expires_at' => now()->addMonths(11),
        ]);

        VendorTierSubscription::firstOrCreate(
            ['store_id' => $primaryStore->id, 'vendor_tier_id' => $proTier->id],
            [
                'amount_paid' => 49.00,
                'billing_cycle' => 'monthly',
                'payment_method' => 'store_balance',
                'status' => 'active',
                'starts_at' => now()->subDays(10),
                'ends_at' => now()->addDays(20),
            ]
        );

        // 13. Promoted / Sponsored Product Ads
        foreach ($products->take(4) as $prod) {
            $campaign = AdCampaign::firstOrCreate(
                ['product_id' => $prod->id, 'store_id' => $prod->store_id],
                [
                    'campaign_name' => 'Promoted ' . (is_array($prod->name) ? ($prod->name['en'] ?? reset($prod->name)) : $prod->name),
                    'placement' => 'all',
                    'daily_budget' => 15.00,
                    'total_budget' => 75.00,
                    'spent_amount' => 18.50,
                    'cpc_bid' => 0.50,
                    'impressions' => 640,
                    'clicks' => 37,
                    'status' => 'active',
                    'starts_at' => now()->subDays(3),
                    'ends_at' => now()->addDays(12),
                ]
            );

            // Record sample clicks
            foreach ($customers->take(2) as $c) {
                AdClick::create([
                    'ad_campaign_id' => $campaign->id,
                    'product_id' => $prod->id,
                    'user_id' => $c->id,
                    'ip_address' => '192.168.1.' . rand(10, 99),
                    'cpc_cost' => 0.50,
                    'created_at' => now()->subHours(rand(1, 48)),
                ]);
            }
        }

        // 14. Automated Courier Shipments & Live Waybills (Only for already-shipped demo orders)
        $courierManager = app(\App\Services\Shipping\CourierManager::class);
        $carriers = ['aramex', 'dhl', 'fedex', 'smsa'];
        $i = 0;

        $shippedOrders = $orders->whereIn('status', ['shipped', 'delivered', 'completed']);

        foreach ($shippedOrders->take(4) as $ord) {
            $carrier = $carriers[$i % count($carriers)];
            $i++;

            if ($ord->shipments()->count() === 0) {
                $shipment = $courierManager->createShipment($ord, $primaryStore, [
                    'carrier' => $carrier,
                    'weight_kg' => 2.25,
                ]);

                // Add in_transit milestone for demo
                $courierManager->advanceStatus($shipment, 'picked_up');
                $courierManager->advanceStatus($shipment, 'in_transit');
            }
        }
    }
}
