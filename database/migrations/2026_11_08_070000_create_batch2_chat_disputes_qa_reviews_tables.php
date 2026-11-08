<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations for Batch 2: Chat, Disputes, Q&A, and Store Reviews.
     */
    public function up(): void
    {
        // 1. Add store_id to support_chats for direct Customer <-> Vendor chat
        if (!Schema::hasColumn('support_chats', 'store_id')) {
            Schema::table('support_chats', function (Blueprint $table) {
                $table->foreignId('store_id')->nullable()->after('order_id')->constrained('stores')->cascadeOnDelete();
            });
        }

        // 2. Customer Dispute & Escalation System
        if (!Schema::hasTable('order_disputes')) {
            Schema::create('order_disputes', function (Blueprint $table) {
                $table->id();
                $table->string('dispute_number', 50)->unique();
                $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
                $table->foreignId('store_id')->constrained('stores')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('reason', 100);
                $table->text('description');
                $table->json('evidence_images')->nullable();
                $table->string('status', 50)->default('open'); // open, vendor_replied, escalated, resolved_refund, resolved_rejected, closed
                $table->text('vendor_reply')->nullable();
                $table->timestamp('vendor_replied_at')->nullable();
                $table->text('admin_resolution')->nullable();
                $table->decimal('refund_amount', 10, 2)->nullable();
                $table->timestamp('resolved_at')->nullable();
                $table->timestamps();
            });
        }

        // 3. Public Product Q&A
        if (!Schema::hasTable('product_questions')) {
            Schema::create('product_questions', function (Blueprint $table) {
                $table->id();
                $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->text('question');
                $table->boolean('is_approved')->default(true);
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('product_answers')) {
            Schema::create('product_answers', function (Blueprint $table) {
                $table->id();
                $table->foreignId('product_question_id')->constrained('product_questions')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->text('answer');
                $table->boolean('is_vendor_answer')->default(false);
                $table->boolean('is_approved')->default(true);
                $table->timestamps();
            });
        }

        // 4. Store Reviews & Seller Ratings
        if (!Schema::hasTable('store_reviews')) {
            Schema::create('store_reviews', function (Blueprint $table) {
                $table->id();
                $table->foreignId('store_id')->constrained('stores')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
                $table->unsignedTinyInteger('rating'); // 1 - 5
                $table->text('comment')->nullable();
                $table->text('vendor_reply')->nullable();
                $table->timestamp('vendor_replied_at')->nullable();
                $table->boolean('is_approved')->default(true);
                $table->timestamps();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('store_reviews');
        Schema::dropIfExists('product_answers');
        Schema::dropIfExists('product_questions');
        Schema::dropIfExists('order_disputes');

        if (Schema::hasColumn('support_chats', 'store_id')) {
            Schema::table('support_chats', function (Blueprint $table) {
                $table->dropForeign(['store_id']);
                $table->dropColumn('store_id');
            });
        }
    }
};
