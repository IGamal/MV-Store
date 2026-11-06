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
            $table->string('role')->default('user')->after('avatar'); // admin, vendor, user
            $table->string('phone', 30)->nullable()->after('email');
            $table->string('preferred_locale', 10)->default('en')->after('role'); // en, ar
            $table->string('preferred_theme', 15)->default('system')->after('preferred_locale'); // light, dark, system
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
