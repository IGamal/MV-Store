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
        if (!Schema::hasTable('payment_transactions')) {
            Schema::create('payment_transactions', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->enum('transaction_type', ['order_payment', 'wallet_topup']);
                $table->foreignId('order_id')->nullable()->constrained('orders')->cascadeOnDelete();
                $table->string('stripe_session_id')->nullable()->unique();
                $table->string('stripe_payment_intent_id')->nullable();
                $table->decimal('amount', 10, 2);
                $table->string('currency', 10)->default('usd');
                $table->enum('status', ['pending', 'paid', 'failed', 'cancelled'])->default('pending');
                $table->json('metadata')->nullable();
                $table->timestamps();

                $table->index(['user_id', 'transaction_type']);
                $table->index('status');
            });
        }

        if (!Schema::hasColumn('orders', 'stripe_session_id')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->string('stripe_session_id')->nullable()->after('payment_status');
                $table->string('stripe_payment_intent_id')->nullable()->after('stripe_session_id');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasColumn('orders', 'stripe_payment_intent_id')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->dropColumn(['stripe_session_id', 'stripe_payment_intent_id']);
            });
        }

        Schema::dropIfExists('payment_transactions');
    }
};
