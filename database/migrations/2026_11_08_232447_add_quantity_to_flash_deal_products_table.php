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
        if (!Schema::hasColumn('flash_deal_products', 'quantity')) {
            Schema::table('flash_deal_products', function (Blueprint $table) {
                $table->unsignedInteger('quantity')->default(10)->after('product_id');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasColumn('flash_deal_products', 'quantity')) {
            Schema::table('flash_deal_products', function (Blueprint $table) {
                $table->dropColumn('quantity');
            });
        }
    }
};
