<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Banner;
use App\Models\FlashDeal;
use App\Models\GiftCard;
use App\Models\LoyaltyTransaction;
use App\Models\Order;
use App\Models\OrderDispute;
use App\Models\Product;
use App\Models\ProductAnswer;
use App\Models\ProductQuestion;
use App\Models\StockAlert;
use App\Models\Store;
use App\Models\StoreReview;
use App\Models\SupportChat;
use App\Models\SupportMessage;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class Batch2To4MarketplaceFeaturesTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_can_message_vendor_and_vendor_can_reply(): void
    {
        $customer = User::factory()->create(['role' => 'user']);
        $vendor = User::factory()->create(['role' => 'vendor']);
        $store = Store::factory()->create(['user_id' => $vendor->id, 'status' => 'approved']);

        // Customer initiates chat
        $response = $this->actingAs($customer)->post("/stores/{$store->id}/chat", [
            'message' => 'Do you ship to Riyadh within 24 hours?',
        ]);

        $response->assertSessionHasNoErrors();
        $this->assertDatabaseHas('support_chats', [
            'user_id' => $customer->id,
            'store_id' => $store->id,
            'status' => 'open',
        ]);

        $chat = SupportChat::where('store_id', $store->id)->first();
        $this->assertDatabaseHas('support_messages', [
            'support_chat_id' => $chat->id,
            'sender_id' => $customer->id,
            'message' => 'Do you ship to Riyadh within 24 hours?',
        ]);

        // Vendor replies to message
        $replyResponse = $this->actingAs($vendor)->post("/vendor/messages/{$chat->id}/reply", [
            'message' => 'Yes, express next-day courier is supported!',
        ]);

        $replyResponse->assertSessionHasNoErrors();
        $this->assertDatabaseHas('support_messages', [
            'support_chat_id' => $chat->id,
            'sender_id' => $vendor->id,
            'sender_type' => 'customer_service',
            'message' => 'Yes, express next-day courier is supported!',
        ]);
    }

    public function test_customer_dispute_vendor_reply_and_admin_refund(): void
    {
        $customer = User::factory()->create(['role' => 'user', 'wallet_balance' => 0.00]);
        $vendor = User::factory()->create(['role' => 'vendor']);
        $store = Store::factory()->create(['user_id' => $vendor->id, 'balance' => 200.00]);

        $order = Order::factory()->create([
            'user_id' => $customer->id,
            'total' => 120.00,
            'status' => 'processing',
        ]);

        // Customer opens dispute
        $disputeResponse = $this->actingAs($customer)->post("/orders/{$order->id}/disputes", [
            'store_id' => $store->id,
            'reason' => 'item_damaged',
            'description' => 'Product arrived with broken casing.',
        ]);

        $disputeResponse->assertSessionHasNoErrors();
        $dispute = OrderDispute::first();
        $this->assertNotNull($dispute);
        $this->assertEquals('open', $dispute->status);

        // Vendor replies
        $vendorResponse = $this->actingAs($vendor)->post("/vendor/disputes/{$dispute->id}/reply", [
            'vendor_reply' => 'We are reviewing warehouse dispatch footage.',
        ]);
        $vendorResponse->assertSessionHasNoErrors();
        $this->assertEquals('vendor_replied', $dispute->fresh()->status);

        // Customer escalates
        $escalateResponse = $this->actingAs($customer)->post("/disputes/{$dispute->id}/escalate");
        $escalateResponse->assertSessionHasNoErrors();
        $this->assertEquals('escalated', $dispute->fresh()->status);

        // Admin resolves with refund
        $admin = User::factory()->create(['role' => 'admin']);
        $adminResponse = $this->actingAs($admin)->patch("/admin/disputes/{$dispute->id}/resolve", [
            'resolution' => 'refund_customer',
            'admin_resolution' => 'Claim verified. Partial escrow refund issued.',
            'refund_amount' => 50.00,
        ]);

        $adminResponse->assertSessionHasNoErrors();
        $this->assertEquals('resolved_refund', $dispute->fresh()->status);
        $this->assertEquals(50.00, (float) $customer->fresh()->wallet_balance);
        $this->assertEquals(150.00, (float) $store->fresh()->balance);
    }

    public function test_customer_can_ask_question_and_vendor_answers(): void
    {
        $customer = User::factory()->create(['role' => 'user']);
        $vendor = User::factory()->create(['role' => 'vendor']);
        $store = Store::factory()->create(['user_id' => $vendor->id]);
        $product = Product::factory()->create(['store_id' => $store->id]);

        $qResponse = $this->actingAs($customer)->post("/products/{$product->id}/questions", [
            'question' => 'Does this come with a 2-year warranty?',
        ]);

        $qResponse->assertSessionHasNoErrors();
        $question = ProductQuestion::first();
        $this->assertNotNull($question);

        $aResponse = $this->actingAs($vendor)->post("/questions/{$question->id}/answers", [
            'answer' => 'Yes, official 2-year manufacturer warranty is included.',
        ]);

        $aResponse->assertSessionHasNoErrors();
        $answer = ProductAnswer::first();
        $this->assertNotNull($answer);
        $this->assertTrue((bool) $answer->is_vendor_answer);
    }

    public function test_customer_can_rate_store_and_vendor_replies(): void
    {
        $customer = User::factory()->create(['role' => 'user']);
        $vendor = User::factory()->create(['role' => 'vendor']);
        $store = Store::factory()->create(['user_id' => $vendor->id, 'status' => 'approved']);

        $reviewResponse = $this->actingAs($customer)->post("/stores/{$store->id}/reviews", [
            'rating' => 5,
            'comment' => 'Outstanding seller, dispatched in under 2 hours!',
        ]);

        $reviewResponse->assertSessionHasNoErrors();
        $storeReview = StoreReview::first();
        $this->assertNotNull($storeReview);
        $this->assertEquals(5, $storeReview->rating);

        $replyResponse = $this->actingAs($vendor)->post("/store-reviews/{$storeReview->id}/reply", [
            'vendor_reply' => 'Thank you for your business!',
        ]);

        $replyResponse->assertSessionHasNoErrors();
        $this->assertEquals('Thank you for your business!', $storeReview->fresh()->vendor_reply);
    }

    public function test_customer_can_subscribe_to_stock_alerts(): void
    {
        $customer = User::factory()->create(['role' => 'user', 'email' => 'subscriber@test.com']);
        $product = Product::factory()->create(['stock_quantity' => 0]);

        $response = $this->actingAs($customer)->post("/products/{$product->id}/stock-alert", [
            'email' => 'subscriber@test.com',
        ]);

        $response->assertSessionHasNoErrors();
        $this->assertDatabaseHas('stock_alerts', [
            'product_id' => $product->id,
            'user_id' => $customer->id,
            'email' => 'subscriber@test.com',
            'is_notified' => false,
        ]);
    }

    public function test_currency_switch_persists_in_session(): void
    {
        $response = $this->post('/currency/switch', [
            'currency' => 'SAR',
        ]);

        $response->assertSessionHas('currency', 'SAR');
    }

    public function test_wallet_top_up_and_gift_card_redemption(): void
    {
        $customer = User::factory()->create(['role' => 'user', 'wallet_balance' => 20.00]);

        // Top up
        $topupResponse = $this->actingAs($customer)->post('/wallet/topup', [
            'amount' => 50.00,
            'payment_method' => 'card',
        ]);
        $topupResponse->assertSessionHasNoErrors();
        $this->assertEquals(70.00, (float) $customer->fresh()->wallet_balance);

        // Gift Card Redemption
        $giftCard = GiftCard::create([
            'code' => 'GIFT-2026-VAL',
            'initial_balance' => 30.00,
            'current_balance' => 30.00,
            'is_active' => true,
        ]);

        $redeemResponse = $this->actingAs($customer)->post('/wallet/redeem-gift-card', [
            'code' => 'GIFT-2026-VAL',
        ]);
        $redeemResponse->assertSessionHasNoErrors();
        $this->assertEquals(100.00, (float) $customer->fresh()->wallet_balance);
        $this->assertEquals(0.00, (float) $giftCard->fresh()->current_balance);
        $this->assertFalse((bool) $giftCard->fresh()->is_active);
    }

    public function test_loyalty_points_conversion_to_wallet_balance(): void
    {
        $customer = User::factory()->create([
            'role' => 'user',
            'wallet_balance' => 10.00,
            'loyalty_points' => 300,
        ]);

        $response = $this->actingAs($customer)->post('/loyalty/redeem', [
            'points' => 200,
        ]);

        $response->assertSessionHasNoErrors();
        $this->assertEquals(100, $customer->fresh()->loyalty_points);
        // 200 points / 100 = $2.00 added -> 10 + 2 = 12.00
        $this->assertEquals(12.00, (float) $customer->fresh()->wallet_balance);
        $this->assertDatabaseHas('loyalty_transactions', [
            'user_id' => $customer->id,
            'type' => 'redeemed_wallet',
            'points' => -200,
        ]);
    }

    public function test_flash_deals_and_banner_cms(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $product = Product::factory()->create(['price' => 100.00]);

        // Admin creates Flash Deal
        $flashDealResponse = $this->actingAs($admin)->post('/admin/flash-deals', [
            'title_en' => 'Mega Midnight Sale',
            'title_ar' => 'تخفيضات منتصف الليل',
            'discount_percentage' => 30,
            'product_ids' => [$product->id],
            'starts_at' => now()->toDateTimeString(),
            'ends_at' => now()->addDays(2)->toDateTimeString(),
            'is_active' => true,
        ]);
        $flashDealResponse->assertSessionHasNoErrors();
        $this->assertDatabaseHas('flash_deals', ['discount_percentage' => 30]);

        // Admin creates Banner
        $bannerResponse = $this->actingAs($admin)->post('/admin/banners', [
            'title_en' => 'Summer Cyber Wave',
            'title_ar' => 'موجة الصيف',
            'subtitle_en' => 'Up to 50% off select tech',
            'subtitle_ar' => 'خصومات حتى 50%',
            'image' => '/images/banners/summer.jpg',
            'link' => '/products',
            'position' => 'hero',
            'order' => 1,
            'is_active' => true,
        ]);
        $bannerResponse->assertSessionHasNoErrors();
        $this->assertDatabaseHas('banners', ['position' => 'hero']);

        // Check Audit Log was recorded
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'Created Banner',
        ]);
    }
}
