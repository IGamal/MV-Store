<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Goodwill wallet credit requests with Admin Approval workflow
        Schema::create('goodwill_credit_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('support_chat_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('agent_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('order_id')->nullable()->constrained()->nullOnDelete();
            $table->decimal('amount', 10, 2);
            $table->string('reason');
            $table->text('notes')->nullable();
            $table->string('status')->default('pending'); // pending, approved, rejected
            $table->foreignId('admin_id')->nullable()->constrained('users')->nullOnDelete();
            $table->text('admin_notes')->nullable();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
        });

        // 2. Add CSAT (Customer Satisfaction Rating) to support_chats
        Schema::table('support_chats', function (Blueprint $table) {
            $table->unsignedTinyInteger('rating')->nullable()->after('priority');
            $table->text('feedback')->nullable()->after('rating');
            $table->timestamp('rated_at')->nullable()->after('feedback');
        });

        // 3. Add CS Agent availability status to users
        Schema::table('users', function (Blueprint $table) {
            $table->string('cs_status')->default('online')->after('role'); // online, away
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('goodwill_credit_requests');

        Schema::table('support_chats', function (Blueprint $table) {
            $table->dropColumn(['rating', 'feedback', 'rated_at']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('cs_status');
        });
    }
};
