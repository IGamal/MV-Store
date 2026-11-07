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
        Schema::table('users', function (Blueprint $table) {
            $table->enum('role', ['admin', 'vendor', 'user', 'customer_service'])->default('user')->after('avatar');
            $table->string('phone', 30)->nullable()->after('email');
            $table->enum('preferred_locale', ['en', 'ar'])->default('en')->after('role');
            $table->enum('preferred_theme', ['light', 'dark', 'system'])->default('system')->after('preferred_locale');
            $table->boolean('is_active')->default(true)->after('preferred_theme');
            $table->index('role');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['role']);
            $table->dropColumn(['role', 'phone', 'preferred_locale', 'preferred_theme', 'is_active']);
        });
    }
};
