<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations for Marketplace Monetization & Vendor Growth:
     * 1. Vendor Subscription Tiers (Memberships)
     * 2. Promoted / Sponsored Product Ads
     * 3. Automated Shipping Courier Integration
     */
    public function up(): void
    {
        // 1. Vendor Subscription Tiers
        if (!Schema::hasTable('vendor_tiers')) {
            Schema::create('vendor_tiers', function (Blueprint $table) {
                $table->id();
                $table->json('name'); // ['en' => '...', 'ar' => '...']
                $table->string('slug', 50)->unique();
                $table->json('description')->nullable();
                $table->decimal('price_monthly', 10, 2)->default(0.00);
                $table->decimal('price_yearly', 10, 2)->default(0.00);
                $table->decimal('commission_rate', 5, 2)->default(15.00); // 15%, 8%, 5%
                $table->unsignedInteger('max_products')->nullable(); // null = unlimited
                $table->unsignedInteger('payout_frequency_days')->default(14);
                $table->boolean('has_verified_badge')->default(false);
                $table->boolean('has_priority_placement')->default(false);
                $table->boolean('has_advanced_analytics')->default(false);
                $table->string('badge_color', 30)->default('blue');
                $table->json('features_list')->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        // Add tier columns to stores
        Schema::table('stores', function (Blueprint $table) {
            if (!Schema::hasColumn('stores', 'vendor_tier_id')) {
                $table->foreignId('vendor_tier_id')->nullable()->after('is_featured')->constrained('vendor_tiers')->nullOnDelete();
            }
            if (!Schema::hasColumn('stores', 'tier_subscribed_at')) {
                $table->timestamp('tier_subscribed_at')->nullable()->after('vendor_tier_id');
            }
            if (!Schema::hasColumn('stores', 'tier_expires_at')) {
                $table->timestamp('tier_expires_at')->nullable()->after('tier_subscribed_at');
            }
            if (!Schema::hasColumn('stores', 'is_verified')) {
                $table->boolean('is_verified')->default(false)->after('tier_expires_at');
            }
        });

        // Store subscription payment history
        if (!Schema::hasTable('vendor_tier_subscriptions')) {
            Schema::create('vendor_tier_subscriptions', function (Blueprint $table) {
                $table->id();
                $table->foreignId('store_id')->constrained('stores')->cascadeOnDelete();
                $table->foreignId('vendor_tier_id')->constrained('vendor_tiers')->cascadeOnDelete();
                $table->decimal('amount_paid', 10, 2)->default(0.00);
                $table->string('billing_cycle', 20)->default('monthly'); // monthly, yearly
                $table->string('payment_method', 50)->default('store_balance'); // store_balance, card, wallet
                $table->string('status', 30)->default('active'); // active, expired, cancelled
                $table->timestamp('starts_at')->nullable();
                $table->timestamp('ends_at')->nullable();
                $table->timestamps();
            });
        }

        // 2. Promoted / Sponsored Product Ads
        if (!Schema::hasTable('ad_campaigns')) {
            Schema::create('ad_campaigns', function (Blueprint $table) {
                $table->id();
                $table->foreignId('store_id')->constrained('stores')->cascadeOnDelete();
                $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
                $table->string('campaign_name', 150);
                $table->string('placement', 50)->default('all'); // all, search, category, home
                $table->decimal('daily_budget', 10, 2)->default(10.00);
                $table->decimal('total_budget', 10, 2)->default(50.00);
                $table->decimal('spent_amount', 10, 2)->default(0.00);
                $table->decimal('cpc_bid', 10, 2)->default(0.50); // Cost per click bid
                $table->unsignedBigInteger('impressions')->default(0);
                $table->unsignedBigInteger('clicks')->default(0);
                $table->string('status', 50)->default('active'); // active, paused, completed, depleted
                $table->timestamp('starts_at')->nullable();
                $table->timestamp('ends_at')->nullable();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('ad_clicks')) {
            Schema::create('ad_clicks', function (Blueprint $table) {
                $table->id();
                $table->foreignId('ad_campaign_id')->constrained('ad_campaigns')->cascadeOnDelete();
                $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('ip_address', 45)->nullable();
                $table->decimal('cpc_cost', 10, 2)->default(0.50);
                $table->timestamp('created_at')->useCurrent();
            });
        }

        // 3. Automated Shipping Courier Integration
        if (!Schema::hasTable('order_shipments')) {
            Schema::create('order_shipments', function (Blueprint $table) {
                $table->id();
                $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
                $table->foreignId('store_id')->constrained('stores')->cascadeOnDelete();
                $table->foreignId('order_item_id')->nullable()->constrained('order_items')->nullOnDelete();
                $table->string('carrier', 50); // dhl, aramex, fedex, smsa
                $table->string('carrier_service', 50)->default('standard'); // express, standard, priority
                $table->string('tracking_number', 100)->unique();
                $table->string('awb_number', 100)->unique();
                $table->string('barcode', 100)->nullable();
                $table->string('status', 50)->default('label_created'); // label_created, picked_up, in_transit, out_for_delivery, delivered, failed_attempt, cancelled
                $table->decimal('weight_kg', 8, 2)->default(1.00);
                $table->json('dimensions')->nullable();
                $table->json('sender_address')->nullable();
                $table->json('recipient_address')->nullable();
                $table->json('tracking_history')->nullable();
                $table->timestamp('estimated_delivery_at')->nullable();
                $table->timestamp('shipped_at')->nullable();
                $table->timestamp('delivered_at')->nullable();
                $table->timestamps();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('order_shipments');
        Schema::dropIfExists('ad_clicks');
        Schema::dropIfExists('ad_campaigns');
        Schema::dropIfExists('vendor_tier_subscriptions');

        Schema::table('stores', function (Blueprint $table) {
            if (Schema::hasColumn('stores', 'vendor_tier_id')) {
                $table->dropForeign(['vendor_tier_id']);
                $table->dropColumn(['vendor_tier_id', 'tier_subscribed_at', 'tier_expires_at', 'is_verified']);
            }
        });

        Schema::dropIfExists('vendor_tiers');
    }
};
