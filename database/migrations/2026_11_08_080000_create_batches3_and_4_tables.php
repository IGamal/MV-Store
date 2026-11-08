<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations for Batches 3 & 4 (Stock Alerts, Gift Cards, Flash Deals, Loyalty, Abandoned Carts, Banners, Audit Logs).
     */
    public function up(): void
    {
        // 1. Stock Alerts (Feature 7)
        if (!Schema::hasTable('stock_alerts')) {
            Schema::create('stock_alerts', function (Blueprint $table) {
                $table->id();
                $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('email');
                $table->boolean('is_notified')->default(false);
                $table->timestamp('notified_at')->nullable();
                $table->timestamps();
            });
        }

        // 2. Gift Cards (Feature 9)
        if (!Schema::hasTable('gift_cards')) {
            Schema::create('gift_cards', function (Blueprint $table) {
                $table->id();
                $table->string('code', 50)->unique();
                $table->decimal('initial_balance', 10, 2);
                $table->decimal('current_balance', 10, 2);
                $table->string('currency', 10)->default('USD');
                $table->timestamp('expires_at')->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        // 3. Flash Deals & Countdown Timers (Feature 15)
        if (!Schema::hasTable('flash_deals')) {
            Schema::create('flash_deals', function (Blueprint $table) {
                $table->id();
                $table->json('title');
                $table->string('slug')->unique();
                $table->string('banner')->nullable();
                $table->decimal('discount_percentage', 5, 2);
                $table->timestamp('starts_at')->nullable();
                $table->timestamp('ends_at')->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('flash_deal_products')) {
            Schema::create('flash_deal_products', function (Blueprint $table) {
                $table->id();
                $table->foreignId('flash_deal_id')->constrained('flash_deals')->cascadeOnDelete();
                $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
                $table->timestamps();
            });
        }

        // 4. Loyalty Points (Feature 16)
        if (!Schema::hasColumn('users', 'loyalty_points')) {
            Schema::table('users', function (Blueprint $table) {
                $table->integer('loyalty_points')->default(0)->after('wallet_balance');
            });
        }

        if (!Schema::hasTable('loyalty_transactions')) {
            Schema::create('loyalty_transactions', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->integer('points');
                $table->string('type', 50); // earned_order, redeemed_checkout, bonus, adjusted
                $table->string('description');
                $table->timestamp('created_at')->useCurrent();
            });
        }

        // 5. Abandoned Carts (Feature 17)
        if (!Schema::hasTable('abandoned_carts')) {
            Schema::create('abandoned_carts', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('email')->nullable();
                $table->json('cart_items');
                $table->decimal('subtotal', 10, 2)->default(0);
                $table->timestamp('reminder_sent_at')->nullable();
                $table->timestamp('recovered_at')->nullable();
                $table->timestamps();
            });
        }

        // 6. Homepage Banners CMS (Feature 18)
        if (!Schema::hasTable('banners')) {
            Schema::create('banners', function (Blueprint $table) {
                $table->id();
                $table->json('title');
                $table->json('subtitle')->nullable();
                $table->string('image');
                $table->string('link')->nullable();
                $table->string('position', 50)->default('hero');
                $table->integer('order')->default(0);
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        // 7. Admin Audit Logs (Feature 20)
        if (!Schema::hasTable('audit_logs')) {
            Schema::create('audit_logs', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('user_name')->nullable();
                $table->string('user_role')->nullable();
                $table->string('action', 100);
                $table->string('entity_type', 100)->nullable();
                $table->unsignedBigInteger('entity_id')->nullable();
                $table->json('details')->nullable();
                $table->string('ip_address', 45)->nullable();
                $table->timestamp('created_at')->useCurrent();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('banners');
        Schema::dropIfExists('abandoned_carts');
        Schema::dropIfExists('loyalty_transactions');
        if (Schema::hasColumn('users', 'loyalty_points')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('loyalty_points');
            });
        }
        Schema::dropIfExists('flash_deal_products');
        Schema::dropIfExists('flash_deals');
        Schema::dropIfExists('gift_cards');
        Schema::dropIfExists('stock_alerts');
    }
};
