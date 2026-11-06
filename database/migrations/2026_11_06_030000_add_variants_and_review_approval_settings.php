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
        Schema::table('products', function (Blueprint $table) {
            $table->json('variants')->nullable()->after('reviews_count');
        });

        Schema::table('product_images', function (Blueprint $table) {
            $table->string('variant_color', 50)->nullable()->after('image_path');
        });

        Schema::table('reviews', function (Blueprint $table) {
            $table->boolean('is_approved')->default(false)->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('reviews', function (Blueprint $table) {
            $table->boolean('is_approved')->default(true)->change();
        });

        Schema::table('product_images', function (Blueprint $table) {
            $table->dropColumn('variant_color');
        });

        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn('variants');
        });
    }
};
