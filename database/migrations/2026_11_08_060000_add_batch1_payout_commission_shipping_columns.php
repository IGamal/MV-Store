<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Categories commission override
        if (! Schema::hasColumn('categories', 'commission_rate')) {
            Schema::table('categories', function (Blueprint $table) {
                $table->decimal('commission_rate', 5, 2)->nullable()->after('is_active');
            });
        }

        // 2. Stores custom shipping rules
        Schema::table('stores', function (Blueprint $table) {
            if (! Schema::hasColumn('stores', 'flat_shipping_rate')) {
                $table->decimal('flat_shipping_rate', 8, 2)->default(0.00)->after('balance');
            }
            if (! Schema::hasColumn('stores', 'free_shipping_threshold')) {
                $table->decimal('free_shipping_threshold', 8, 2)->nullable()->after('flat_shipping_rate');
            }
        });

        // 3. Vendor payouts transaction reference & notes
        Schema::table('vendor_payouts', function (Blueprint $table) {
            if (! Schema::hasColumn('vendor_payouts', 'transaction_reference')) {
                $table->string('transaction_reference', 100)->nullable()->after('notes');
            }
            if (! Schema::hasColumn('vendor_payouts', 'admin_notes')) {
                $table->text('admin_notes')->nullable()->after('transaction_reference');
            }
            if (! Schema::hasColumn('vendor_payouts', 'processed_at')) {
                $table->timestamp('processed_at')->nullable()->after('admin_notes');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            if (Schema::hasColumn('categories', 'commission_rate')) {
                $table->dropColumn('commission_rate');
            }
        });

        Schema::table('stores', function (Blueprint $table) {
            if (Schema::hasColumn('stores', 'flat_shipping_rate')) {
                $table->dropColumn('flat_shipping_rate');
            }
            if (Schema::hasColumn('stores', 'free_shipping_threshold')) {
                $table->dropColumn('free_shipping_threshold');
            }
        });

        Schema::table('vendor_payouts', function (Blueprint $table) {
            if (Schema::hasColumn('vendor_payouts', 'transaction_reference')) {
                $table->dropColumn('transaction_reference');
            }
            if (Schema::hasColumn('vendor_payouts', 'admin_notes')) {
                $table->dropColumn('admin_notes');
            }
            if (Schema::hasColumn('vendor_payouts', 'processed_at')) {
                $table->dropColumn('processed_at');
            }
        });
    }
};
