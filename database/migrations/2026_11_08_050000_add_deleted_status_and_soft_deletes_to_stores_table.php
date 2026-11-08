<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE `stores` MODIFY COLUMN `status` ENUM('pending', 'approved', 'suspended', 'blocked', 'rejected', 'deleted') NOT NULL DEFAULT 'pending'");
        }

        Schema::table('stores', function (Blueprint $table) {
            if (! Schema::hasColumn('stores', 'deleted_at')) {
                $table->softDeletes();
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('stores', function (Blueprint $table) {
            if (Schema::hasColumn('stores', 'deleted_at')) {
                $table->dropSoftDeletes();
            }
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE `stores` MODIFY COLUMN `status` ENUM('pending', 'approved', 'suspended', 'blocked', 'rejected') NOT NULL DEFAULT 'pending'");
        }
    }
};
