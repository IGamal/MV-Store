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
        Schema::create('payment_methods', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->enum('type', ['credit_card', 'paypal', 'apple_pay', 'bank_transfer', 'cash_on_delivery'])->default('credit_card');
            $table->string('card_brand', 30)->nullable(); // Visa, Mastercard, American Express, etc.
            $table->string('last_four', 4)->nullable();
            $table->string('holder_name', 150);
            $table->unsignedTinyInteger('expiry_month')->nullable(); // 1 - 12
            $table->unsignedSmallInteger('expiry_year')->nullable(); // e.g. 2028
            $table->string('paypal_email')->nullable();
            $table->boolean('is_default')->default(false);
            $table->timestamps();

            $table->index(['user_id', 'is_default']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('payment_methods');
    }
};
