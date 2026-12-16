<?php

use App\Http\Controllers\Admin\AdminAuditLogController;
use App\Http\Controllers\Admin\AdminAdCampaignController;
use App\Http\Controllers\Admin\AdminBannerController;
use App\Http\Controllers\Admin\AdminBrandController;
use App\Http\Controllers\Admin\AdminCategoryController;
use App\Http\Controllers\Admin\AdminCouponController;
use App\Http\Controllers\Admin\AdminDashboardController;
use App\Http\Controllers\Admin\AdminDisputeController;
use App\Http\Controllers\Admin\AdminFlashDealController;
use App\Http\Controllers\Admin\AdminGoodwillCreditController;
use App\Http\Controllers\Admin\AdminOrderController;
use App\Http\Controllers\Admin\AdminPayoutController;
use App\Http\Controllers\Admin\AdminProductController;
use App\Http\Controllers\Admin\AdminReturnController;
use App\Http\Controllers\Admin\AdminReviewController;
use App\Http\Controllers\Admin\AdminShipmentController;
use App\Http\Controllers\Admin\AdminStoreController;
use App\Http\Controllers\Admin\AdminVendorController;
use App\Http\Controllers\Admin\AdminVendorTierController;
use App\Http\Controllers\Api\ShippingWebhookController;
use App\Http\Controllers\Auth\SocialAuthController;
use App\Http\Controllers\ChatRealtimeController;
use App\Http\Controllers\Customer\AddressController;
use App\Http\Controllers\Customer\CustomerDisputeController;
use App\Http\Controllers\Customer\CustomerOrderController;
use App\Http\Controllers\Customer\CustomerReturnController;
use App\Http\Controllers\Customer\LoyaltyController;
use App\Http\Controllers\Customer\PaymentMethodController;
use App\Http\Controllers\Customer\WalletController;
use App\Http\Controllers\CustomerService\CSAnalyticsController;
use App\Http\Controllers\CustomerService\CSChatController;
use App\Http\Controllers\CustomerService\CSDashboardController;
use App\Http\Controllers\CustomerService\CSDisputeController;
use App\Http\Controllers\CustomerService\CSOrderController;
use App\Http\Controllers\CustomerService\CSReturnController;
use App\Http\Controllers\MediaUploadController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\Payment\StripeWebhookController;
use App\Http\Controllers\Storefront\AdTrackingController;
use App\Http\Controllers\Storefront\CartTrackingController;
use App\Http\Controllers\Storefront\CheckoutController;
use App\Http\Controllers\Storefront\CurrencyController;
use App\Http\Controllers\Storefront\CustomerVendorChatController;
use App\Http\Controllers\Storefront\FlashDealController;
use App\Http\Controllers\Storefront\HelpCenterController;
use App\Http\Controllers\Storefront\InvoiceController;
use App\Http\Controllers\Storefront\OrderTrackingController;
use App\Http\Controllers\Storefront\ProductController;
use App\Http\Controllers\Storefront\ProductQaController;
use App\Http\Controllers\Storefront\ReviewController;
use App\Http\Controllers\Storefront\SearchController;
use App\Http\Controllers\Storefront\StockAlertController;
use App\Http\Controllers\Storefront\StoreController;
use App\Http\Controllers\Storefront\StoreReviewController;
use App\Http\Controllers\Storefront\WishlistController;
use App\Http\Controllers\Vendor\VendorAdCampaignController;
use App\Http\Controllers\Vendor\VendorAnalyticsController;
use App\Http\Controllers\Vendor\VendorDashboardController;
use App\Http\Controllers\Vendor\VendorDisputeController;
use App\Http\Controllers\Vendor\VendorMessagesController;
use App\Http\Controllers\Vendor\VendorOrderController;
use App\Http\Controllers\Vendor\VendorPayoutController;
use App\Http\Controllers\Vendor\VendorProductController;
use App\Http\Controllers\Vendor\VendorProfileController;
use App\Http\Controllers\Vendor\VendorReturnController;
use App\Http\Controllers\Vendor\VendorStoreController;
use App\Http\Controllers\Vendor\VendorSubscriptionController;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\Store;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

/*
|--------------------------------------------------------------------------
| Public Storefront & Social OAuth
|--------------------------------------------------------------------------
*/
Route::get('/', function () {
    $publishedProducts = Product::with([
        'store:id,name,slug,logo,status',
        'category:id,name,slug,icon',
        'brand:id,name,slug',
        'images:id,product_id,image_path,is_primary',
    ])
    ->where('status', 'published')
    ->latest()
    ->get();

    $categories = Category::where('is_active', true)
        ->withCount(['products' => function ($q) {
            $q->where('status', 'published');
        }])
        ->orderBy('order')
        ->take(12)
        ->get(['id', 'name', 'slug', 'icon', 'parent_id', 'order']);

    $featuredStores = Store::where('status', 'approved')
        ->withCount(['products' => function ($q) {
            $q->where('status', 'published');
        }])
        ->take(8)
        ->get(['id', 'user_id', 'name', 'slug', 'description', 'logo', 'banner', 'is_featured', 'balance']);

    $brands = App\Models\Brand::where('is_active', true)
        ->withCount(['products' => function ($q) {
            $q->where('status', 'published');
        }])
        ->take(8)
        ->get(['id', 'name', 'slug', 'website', 'is_featured']);

    $banners = \App\Models\Banner::where('is_active', true)->orderBy('order')->get();
    $flashDeals = \App\Models\FlashDeal::with([
        'products' => fn ($q) => $q->where('status', 'published')->take(6),
    ])->where('is_active', true)->where('ends_at', '>', now())->take(2)->get();

    return Inertia::render('welcome', [
        'products' => $publishedProducts,
        'categories' => $categories,
        'featuredStores' => $featuredStores,
        'brands' => $brands,
        'banners' => $banners,
        'flashDeals' => $flashDeals,
    ]);
})->name('home');

Route::prefix('auth')->group(function () {
    Route::get('{provider}/redirect', [SocialAuthController::class, 'redirect'])->name('social.redirect');
    Route::get('{provider}/callback', [SocialAuthController::class, 'callback'])->name('social.callback');
});

// Live Autocomplete Suggestions & Full Search Results
Route::get('search/suggestions', [SearchController::class, 'suggestions'])->name('search.suggestions');
Route::get('search', [SearchController::class, 'index'])->name('search');

// Category & Brand Product Listings (Search & Sort Enabled)
Route::get('categories/{slug}', [SearchController::class, 'category'])->name('categories.show');
Route::get('brands/{slug}', [SearchController::class, 'brand'])->name('brands.show');
Route::get('api/catalog/nav', [SearchController::class, 'navCatalog'])->name('catalog.nav');

// Storefront Checkout & Real-Time Calculations
Route::get('checkout', [CheckoutController::class, 'index'])->name('checkout.index');
Route::post('checkout/validate-coupon', [CheckoutController::class, 'validateCoupon'])->name('checkout.validate-coupon');
Route::post('checkout', [CheckoutController::class, 'store'])->name('checkout.store');
Route::get('checkout/stripe/success', [CheckoutController::class, 'stripeSuccess'])->name('checkout.stripe.success');
Route::get('checkout/stripe/cancel', [CheckoutController::class, 'stripeCancel'])->name('checkout.stripe.cancel');

// Public Product Details & Catalog
Route::get('products', fn () => redirect('/#all-products-section'))->name('products.index');
Route::get('products/{slug}', [ProductController::class, 'show'])->name('products.show');

// Public Storefront Merchant Pages
Route::get('stores', [StoreController::class, 'index'])->name('stores.index');
Route::get('stores/{slug}', [StoreController::class, 'show'])->name('stores.show');

// Multi-Currency Switcher (Feature 10)
Route::post('currency/switch', [CurrencyController::class, 'switch'])->name('currency.switch');

// Flash Deals (Feature 15)
Route::get('flash-deals', [FlashDealController::class, 'index'])->name('flash-deals.index');

// Bilingual Printable Invoices (Feature 6)
Route::get('orders/{orderNumber}/invoice', [InvoiceController::class, 'show'])->name('orders.invoice');

// Stock Alerts (Feature 7)
Route::post('products/{product}/stock-alert', [StockAlertController::class, 'store'])->name('products.stock-alert');

// Abandoned Cart Tracker (Feature 17)
Route::post('api/cart/track', [CartTrackingController::class, 'track'])->name('cart.track');

// Public & Customer Wishlist Routes
Route::get('wishlist', [WishlistController::class, 'index'])->name('wishlist.index');
Route::post('wishlist/toggle/{product}', [WishlistController::class, 'toggle'])->name('wishlist.toggle');
Route::delete('wishlist/{product}', [WishlistController::class, 'destroy'])->name('wishlist.destroy');

// Live Courier Package Tracking (Feature 3: Courier Logistics)
Route::get('track/{trackingNumber?}', [OrderTrackingController::class, 'show'])->name('orders.track');

// Ad Clicks Tracker & Redirect (Feature 1: Sponsored Products)
Route::get('ads/click/{adCampaign}', [AdTrackingController::class, 'trackClick'])->name('ads.click');

// Courier Live Webhook Receiver (Aramex, DHL, FedEx, SMSA)
Route::post('api/shipping/webhook/{carrier}', [ShippingWebhookController::class, 'handle'])->name('shipping.webhook');
Route::delete('wishlist-clear', [WishlistController::class, 'clear'])->name('wishlist.clear');

// Help Center (Customer Service Chat & Ticket History)
Route::get('help', [HelpCenterController::class, 'index'])->name('help.index');
Route::post('help/chats', [HelpCenterController::class, 'storeChat'])->name('help.chats.store');
Route::post('help/chats/{chat}/messages', [HelpCenterController::class, 'storeMessage'])->name('help.chats.messages.store');
Route::patch('help/chats/{chat}/resolve', [HelpCenterController::class, 'resolveChat'])->name('help.chats.resolve');
Route::post('help/chats/{chat}/rate', [HelpCenterController::class, 'rateChat'])->name('help.chats.rate');

// Realtime Chat API (polling sync & media attachments for all chats)
Route::prefix('api/chats')->middleware(['web'])->group(function () {
    Route::get('{chat}/messages', [ChatRealtimeController::class, 'getMessages'])->name('api.chats.messages.index');
    Route::post('{chat}/messages', [ChatRealtimeController::class, 'sendMessage'])->name('api.chats.messages.store');
});

// Customer Reviews, Orders, Addresses, Payment Methods
Route::middleware(['auth'])->group(function () {
    // In-app Notifications
    Route::get('notifications/unread', [NotificationController::class, 'realtimeUnread'])->name('notifications.unread');
    Route::get('notifications/{id}/go', [NotificationController::class, 'go'])->name('notifications.go');
    Route::patch('notifications/{id}/read', [NotificationController::class, 'markAsRead'])->name('notifications.read');
    Route::post('notifications/mark-all-read', [NotificationController::class, 'markAllAsRead'])->name('notifications.mark-all-read');

    Route::post('products/{product}/reviews', [ReviewController::class, 'store'])->name('reviews.store');
    Route::put('reviews/{review}', [ReviewController::class, 'update'])->name('reviews.update');
    Route::delete('reviews/{review}', [ReviewController::class, 'destroy'])->name('reviews.destroy');

    // Customer Orders
    Route::get('orders', [CustomerOrderController::class, 'index'])->name('orders.index');
    Route::get('orders/{orderNumber}', [CustomerOrderController::class, 'show'])->name('orders.show');

    // Customer Returns (30-Day Policy on Delivered Orders)
    Route::get('returns', [CustomerReturnController::class, 'index'])->name('returns.index');
    Route::get('orders/{orderNumber}/return', [CustomerReturnController::class, 'create'])->name('returns.create');
    Route::post('orders/{orderNumber}/return', [CustomerReturnController::class, 'store'])->name('returns.store');
    Route::get('returns/{returnNumber}', [CustomerReturnController::class, 'show'])->name('returns.show');
    Route::post('returns/{returnNumber}/track', [CustomerReturnController::class, 'updateTracking'])->name('returns.track');
    Route::post('returns/{returnNumber}/cancel', [CustomerReturnController::class, 'cancel'])->name('returns.cancel');

    // Customer Addresses CRUD
    Route::get('addresses', [AddressController::class, 'index'])->name('addresses.index');
    Route::post('addresses', [AddressController::class, 'store'])->name('addresses.store');
    Route::put('addresses/{address}', [AddressController::class, 'update'])->name('addresses.update');
    Route::patch('addresses/{address}/default', [AddressController::class, 'setDefault'])->name('addresses.default');
    Route::delete('addresses/{address}', [AddressController::class, 'destroy'])->name('addresses.destroy');

    // Customer Payment Methods CRUD
    Route::get('payment-methods', [PaymentMethodController::class, 'index'])->name('payment-methods.index');
    Route::post('payment-methods', [PaymentMethodController::class, 'store'])->name('payment-methods.store');
    Route::put('payment-methods/{paymentMethod}', [PaymentMethodController::class, 'update'])->name('payment-methods.update');
    Route::patch('payment-methods/{paymentMethod}/default', [PaymentMethodController::class, 'setDefault'])->name('payment-methods.default');
    Route::delete('payment-methods/{paymentMethod}', [PaymentMethodController::class, 'destroy'])->name('payment-methods.destroy');

    // Customer <-> Vendor Chat (Feature 11)
    Route::post('stores/{store}/chat', [CustomerVendorChatController::class, 'store'])->name('stores.chat.store');

    // Customer Order Disputes (Feature 12)
    Route::post('orders/{order}/disputes', [CustomerDisputeController::class, 'store'])->name('orders.disputes.store');
    Route::post('disputes/{dispute}/escalate', [CustomerDisputeController::class, 'escalate'])->name('disputes.escalate');

    // Product Q&A (Feature 13)
    Route::post('products/{product}/questions', [ProductQaController::class, 'ask'])->name('products.questions.ask');
    Route::post('questions/{question}/answers', [ProductQaController::class, 'answer'])->name('questions.answers.store');

    // Store Reviews & Vendor Reply (Feature 14)
    Route::post('stores/{store}/reviews', [StoreReviewController::class, 'store'])->name('stores.reviews.store');
    Route::post('store-reviews/{review}/reply', [StoreReviewController::class, 'reply'])->name('store-reviews.reply');

    // Customer Wallet & Gift Cards (Feature 9)
    Route::get('wallet', [WalletController::class, 'index'])->name('wallet.index');
    Route::post('wallet/topup', [WalletController::class, 'topup'])->name('wallet.topup');
    Route::get('wallet/stripe/success', [WalletController::class, 'stripeSuccess'])->name('wallet.stripe.success');
    Route::post('wallet/redeem-gift-card', [WalletController::class, 'redeemGiftCard'])->name('wallet.redeem-gift-card');

    // Customer Retry Online Order Payment via Stripe
    Route::post('orders/{orderNumber}/pay', [CustomerOrderController::class, 'pay'])->name('orders.pay');

    // Customer Loyalty Points (Feature 16)
    Route::get('loyalty', [LoyaltyController::class, 'index'])->name('loyalty.index');
    Route::post('loyalty/redeem', [LoyaltyController::class, 'redeem'])->name('loyalty.redeem');
});

// Stripe Webhook (CSRF-exempt endpoint for background event fulfillment)
Route::post('stripe/webhook', [StripeWebhookController::class, 'handle'])->name('stripe.webhook');
Route::post('api/stripe/webhook', [StripeWebhookController::class, 'handle']);

// Customer URL Aliases (prevents 404 when navigating using /customer/* paths)
Route::redirect('customer/wallet', '/wallet');
Route::redirect('customer/loyalty', '/loyalty');
Route::redirect('customer/orders', '/orders');
Route::redirect('customer/returns', '/returns');
Route::redirect('customer/addresses', '/addresses');
Route::redirect('customer/payment-methods', '/payment-methods');

/*
|--------------------------------------------------------------------------
| Authenticated Shared Dashboard (Dispatches to role dashboard)
|--------------------------------------------------------------------------
*/
Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', function () {
        /** @var \App\Models\User $user */
        $user = auth()->user();

        if ($user->isAdmin()) {
            return redirect()->route('admin.dashboard');
        }

        if ($user->isVendor()) {
            return redirect()->route('vendor.dashboard');
        }

        if ($user->isCustomerService()) {
            return redirect()->route('cs.dashboard');
        }

        return redirect()->route('home');
    })->name('dashboard');
});

/*
|--------------------------------------------------------------------------
| Admin Panel Routes
|--------------------------------------------------------------------------
*/
Route::middleware(['auth', 'verified', 'admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('dashboard', [AdminDashboardController::class, 'index'])->name('dashboard');

    // 1. Categories (CRUD & switch draft/publish)
    Route::get('categories', [AdminCategoryController::class, 'index'])->name('categories.index');
    Route::get('categories/{category}', [AdminCategoryController::class, 'show'])->name('categories.show');
    Route::post('categories', [AdminCategoryController::class, 'store'])->name('categories.store');
    Route::put('categories/{category}', [AdminCategoryController::class, 'update'])->name('categories.update');
    Route::patch('categories/{category}/toggle-status', [AdminCategoryController::class, 'toggleStatus'])->name('categories.toggle-status');
    Route::delete('categories/{category}', [AdminCategoryController::class, 'destroy'])->name('categories.destroy');

    // 2. Brands (CRUD & switch draft/publish)
    Route::get('brands', [AdminBrandController::class, 'index'])->name('brands.index');
    Route::get('brands/{brand}', [AdminBrandController::class, 'show'])->name('brands.show');
    Route::post('brands', [AdminBrandController::class, 'store'])->name('brands.store');
    Route::put('brands/{brand}', [AdminBrandController::class, 'update'])->name('brands.update');
    Route::patch('brands/{brand}/toggle-status', [AdminBrandController::class, 'toggleStatus'])->name('brands.toggle-status');
    Route::delete('brands/{brand}', [AdminBrandController::class, 'destroy'])->name('brands.destroy');

    // 3. Vendors (Add vendor account)
    Route::get('vendors', [AdminVendorController::class, 'index'])->name('vendors.index');
    Route::post('vendors', [AdminVendorController::class, 'store'])->name('vendors.store');

    // 4. Stores (Approve, block, or restore stores, update commission)
    Route::get('stores', [AdminStoreController::class, 'index'])->name('stores.index');
    Route::get('stores/{store}', [AdminStoreController::class, 'show'])->withTrashed()->name('stores.show');
    Route::patch('stores/{store}/status', [AdminStoreController::class, 'updateStatus'])->withTrashed()->name('stores.status');
    Route::patch('stores/{store}/commission', [AdminStoreController::class, 'updateCommission'])->withTrashed()->name('stores.commission');
    Route::post('stores/{store}/restore', [AdminStoreController::class, 'restore'])->withTrashed()->name('stores.restore');

    // 5. Products (Accept or delete/decline)
    Route::get('products', [AdminProductController::class, 'index'])->name('products.index');
    Route::get('products/{product}', [AdminProductController::class, 'show'])->withTrashed()->name('products.show');
    Route::patch('products/{product}/accept', [AdminProductController::class, 'accept'])->name('products.accept');
    Route::patch('products/{product}/decline', [AdminProductController::class, 'decline'])->name('products.decline');
    Route::patch('products/{product}/toggle-featured', [AdminProductController::class, 'toggleFeatured'])->name('products.toggle-featured');
    Route::delete('products/{product}', [AdminProductController::class, 'destroy'])->name('products.destroy');

    // 6. Orders (See orders created by users - Admin has read-only visibility)
    Route::get('orders', [AdminOrderController::class, 'index'])->name('orders.index');
    Route::get('orders/{orderNumber}', [AdminOrderController::class, 'show'])->name('orders.show');

    // 7. Returns (Customer return requests - Admin has read-only inspection)
    Route::get('returns', [AdminReturnController::class, 'index'])->name('returns.index');
    Route::get('returns/{returnNumber}', [AdminReturnController::class, 'show'])->name('returns.show');

    // 8. Reviews (Customer reviews moderation CRUD)
    Route::get('reviews', [AdminReviewController::class, 'index'])->name('reviews.index');
    Route::patch('reviews/{review}/toggle-approval', [AdminReviewController::class, 'toggleApproval'])->name('reviews.toggle-approval');
    Route::put('reviews/{review}', [AdminReviewController::class, 'update'])->name('reviews.update');
    Route::delete('reviews/{review}', [AdminReviewController::class, 'destroy'])->name('reviews.destroy');

    // 9. Coupons (Admin Coupon CRUD)
    Route::get('coupons', [AdminCouponController::class, 'index'])->name('coupons.index');
    Route::post('coupons', [AdminCouponController::class, 'store'])->name('coupons.store');
    Route::put('coupons/{coupon}', [AdminCouponController::class, 'update'])->name('coupons.update');
    Route::patch('coupons/{coupon}/toggle-status', [AdminCouponController::class, 'toggleStatus'])->name('coupons.toggle-status');
    Route::delete('coupons/{coupon}', [AdminCouponController::class, 'destroy'])->name('coupons.destroy');

    // 10. Vendor Payouts Moderation (Feature 1)
    Route::get('payouts', [AdminPayoutController::class, 'index'])->name('payouts.index');
    Route::patch('payouts/{payout}/status', [AdminPayoutController::class, 'updateStatus'])->name('payouts.status');

    // 11. Disputes Mediation (Feature 12)
    Route::get('disputes', [AdminDisputeController::class, 'index'])->name('disputes.index');
    Route::get('disputes/{dispute}', [AdminDisputeController::class, 'show'])->name('disputes.show');
    Route::patch('disputes/{dispute}/resolve', [AdminDisputeController::class, 'resolve'])->name('disputes.resolve');

    // 12. Flash Deals Management (Feature 15)
    Route::get('flash-deals', [AdminFlashDealController::class, 'index'])->name('flash-deals.index');
    Route::post('flash-deals', [AdminFlashDealController::class, 'store'])->name('flash-deals.store');
    Route::get('flash-deals/{flashDeal}', [AdminFlashDealController::class, 'show'])->name('flash-deals.show');
    Route::put('flash-deals/{flashDeal}', [AdminFlashDealController::class, 'update'])->name('flash-deals.update');
    Route::patch('flash-deals/{flashDeal}/toggle-status', [AdminFlashDealController::class, 'toggleStatus'])->name('flash-deals.toggle-status');
    Route::delete('flash-deals/{flashDeal}', [AdminFlashDealController::class, 'destroy'])->name('flash-deals.destroy');
    Route::post('flash-deals/{flashDeal}/products', [AdminFlashDealController::class, 'addProduct'])->name('flash-deals.products.add');
    Route::patch('flash-deals/{flashDeal}/products/{product}', [AdminFlashDealController::class, 'updateProductQuantity'])->name('flash-deals.products.update-quantity');
    Route::delete('flash-deals/{flashDeal}/products/{product}', [AdminFlashDealController::class, 'removeProduct'])->name('flash-deals.products.remove');

    // 13. Homepage Banners CMS (Feature 18)
    Route::get('banners', [AdminBannerController::class, 'index'])->name('banners.index');
    Route::post('banners', [AdminBannerController::class, 'store'])->name('banners.store');
    Route::patch('banners/{banner}/toggle-status', [AdminBannerController::class, 'toggleStatus'])->name('banners.toggle-status');
    Route::delete('banners/{banner}', [AdminBannerController::class, 'destroy'])->name('banners.destroy');

    // 14. Customer Goodwill Credits Moderation & Approval
    Route::get('goodwill-credits', [AdminGoodwillCreditController::class, 'index'])->name('goodwill-credits.index');
    Route::post('goodwill-credits/{creditRequest}/approve', [AdminGoodwillCreditController::class, 'approve'])->name('goodwill-credits.approve');
    Route::post('goodwill-credits/{creditRequest}/reject', [AdminGoodwillCreditController::class, 'reject'])->name('goodwill-credits.reject');

    // 14. Admin Audit Logs (Feature 20)
    Route::get('audit-logs', [AdminAuditLogController::class, 'index'])->name('audit-logs.index');

    // 15. Promoted / Sponsored Ad Campaigns
    Route::get('ads', [AdminAdCampaignController::class, 'index'])->name('ads.index');
    Route::patch('ads/{adCampaign}/toggle-status', [AdminAdCampaignController::class, 'toggleStatus'])->name('ads.toggle-status');
    Route::delete('ads/{adCampaign}', [AdminAdCampaignController::class, 'destroy'])->name('ads.destroy');

    // 16. Vendor Subscription Tiers (Memberships)
    Route::get('tiers', [AdminVendorTierController::class, 'index'])->name('tiers.index');
    Route::post('tiers', [AdminVendorTierController::class, 'store'])->name('tiers.store');
    Route::get('tiers/{vendorTier}', [AdminVendorTierController::class, 'show'])->name('tiers.show');
    Route::put('tiers/{vendorTier}', [AdminVendorTierController::class, 'update'])->name('tiers.update');
    Route::patch('tiers/{vendorTier}/toggle-status', [AdminVendorTierController::class, 'toggleStatus'])->name('tiers.toggle-status');

    // 17. Courier Logistics & Shipments
    Route::get('shipments', [AdminShipmentController::class, 'index'])->name('shipments.index');

    // Async Image Upload for Banners & Admin CMS
    Route::post('upload-image', [MediaUploadController::class, 'upload'])->name('upload-image');
});

/*
|--------------------------------------------------------------------------
| Vendor Panel Routes
|--------------------------------------------------------------------------
*/
Route::middleware(['auth', 'verified', 'vendor'])->prefix('vendor')->name('vendor.')->group(function () {
    Route::get('dashboard', [VendorDashboardController::class, 'index'])->name('dashboard');

    // 1. Products (CRUD & switch draft/publish)
    Route::get('products', [VendorProductController::class, 'index'])->name('products.index');
    Route::post('products', [VendorProductController::class, 'store'])->name('products.store');
    Route::put('products/{product}', [VendorProductController::class, 'update'])->name('products.update');
    Route::patch('products/{product}/toggle-status', [VendorProductController::class, 'toggleStatus'])->name('products.toggle-status');
    Route::delete('products/{product}', [VendorProductController::class, 'destroy'])->name('products.destroy');

    // 2. Orders (See order details, accept or decline, ship)
    Route::get('orders', [VendorOrderController::class, 'index'])->name('orders.index');
    Route::get('orders/{orderNumber}', [VendorOrderController::class, 'show'])->name('orders.show');
    Route::get('orders/{orderNumber}/packing-slip', [InvoiceController::class, 'vendorPackingSlip'])->name('orders.packing-slip');
    Route::patch('orders/{orderItem}/status', [VendorOrderController::class, 'updateStatus'])->name('orders.status');
    Route::patch('orders/{orderItem}/accept', [VendorOrderController::class, 'accept'])->name('orders.accept');
    Route::patch('orders/{orderItem}/decline', [VendorOrderController::class, 'decline'])->name('orders.decline');
    Route::patch('orders/{orderItem}/ship', [VendorOrderController::class, 'ship'])->name('orders.ship');
    Route::patch('orders/{orderItem}/deliver', [VendorOrderController::class, 'deliver'])->name('orders.deliver');
    Route::patch('orders/{order}/accept-all', [VendorOrderController::class, 'acceptAll'])->name('orders.accept-all');
    Route::patch('orders/{order}/deliver-all', [VendorOrderController::class, 'deliverAll'])->name('orders.deliver-all');

    // 3. Store CRUD (Manage storefronts)
    Route::get('stores', [VendorStoreController::class, 'index'])->name('stores.index');
    Route::post('stores', [VendorStoreController::class, 'store'])->name('stores.store');
    Route::put('stores/{store}', [VendorStoreController::class, 'update'])->name('stores.update');
    Route::delete('stores/{store}', [VendorStoreController::class, 'destroy'])->name('stores.destroy');
    Route::get('store', [VendorStoreController::class, 'index'])->name('store.index');
    Route::put('store', [VendorStoreController::class, 'update'])->name('store.update');

    // 4. Returns (Review return requests, approve, reject, mark received, complete refund)
    Route::get('returns', [VendorReturnController::class, 'index'])->name('returns.index');
    Route::get('returns/{returnNumber}', [VendorReturnController::class, 'show'])->name('returns.show');
    Route::patch('returns/{returnRequest}/approve', [VendorReturnController::class, 'approve'])->name('returns.approve');
    Route::patch('returns/{returnRequest}/reject', [VendorReturnController::class, 'reject'])->name('returns.reject');
    Route::patch('returns/{returnRequest}/receive', [VendorReturnController::class, 'receive'])->name('returns.receive');
    Route::patch('returns/{returnRequest}/complete', [VendorReturnController::class, 'complete'])->name('returns.complete');

    // 5. Vendor Payouts & Withdrawals (Feature 1)
    Route::get('payouts', [VendorPayoutController::class, 'index'])->name('payouts.index');
    Route::post('payouts', [VendorPayoutController::class, 'store'])->name('payouts.store');

    // 6. Vendor Analytics & Performance (Feature 3)
    Route::get('analytics', [VendorAnalyticsController::class, 'index'])->name('analytics.index');

    // 7. Bulk Product Import & Export (Feature 4)
    Route::get('products-export-csv', [VendorProductController::class, 'exportCsv'])->name('products.export-csv');
    Route::post('products-import-csv', [VendorProductController::class, 'importCsv'])->name('products.import-csv');

    // 8. Vendor Messages (Feature 11)
    Route::get('messages', [VendorMessagesController::class, 'index'])->name('messages.index');
    Route::get('messages/{chat}', [VendorMessagesController::class, 'show'])->name('messages.show');
    Route::post('messages/{chat}/reply', [VendorMessagesController::class, 'reply'])->name('messages.reply');

    // 9. Vendor Disputes (Feature 12)
    Route::get('disputes', [VendorDisputeController::class, 'index'])->name('disputes.index');
    Route::get('disputes/{dispute}', [VendorDisputeController::class, 'show'])->name('disputes.show');
    Route::post('disputes/{dispute}/reply', [VendorDisputeController::class, 'reply'])->name('disputes.reply');

    // 10. Promoted / Sponsored Product Ads
    Route::get('ads', [VendorAdCampaignController::class, 'index'])->name('ads.index');
    Route::post('ads', [VendorAdCampaignController::class, 'store'])->name('ads.store');
    Route::patch('ads/{adCampaign}/toggle-status', [VendorAdCampaignController::class, 'toggleStatus'])->name('ads.toggle-status');
    Route::delete('ads/{adCampaign}', [VendorAdCampaignController::class, 'destroy'])->name('ads.destroy');

    // 11. Vendor Membership & Subscription Tiers
    Route::get('subscription', [VendorSubscriptionController::class, 'index'])->name('subscription.index');
    Route::post('subscription/subscribe', [VendorSubscriptionController::class, 'subscribe'])->name('subscription.subscribe');

    // 12. Automated Courier Shipping & Waybills
    Route::post('orders/{orderNumber}/shipment', [VendorOrderController::class, 'generateShippingLabel'])->name('orders.shipment.generate');
    Route::get('orders/{orderNumber}/shipping-label/{shipment}', [VendorOrderController::class, 'showShippingLabel'])->name('orders.shipping-label');
    Route::patch('orders/shipments/{shipment}/simulate', [VendorOrderController::class, 'simulateShippingProgress'])->name('orders.shipments.simulate');

    // Top Corner: Edit Profile
    Route::get('profile', [VendorProfileController::class, 'edit'])->name('profile.edit');
    Route::put('profile', [VendorProfileController::class, 'update'])->name('profile.update');

    // Async Image Upload for Stores & Products
    Route::post('upload-image', [MediaUploadController::class, 'upload'])->name('upload-image');
});

/*
|--------------------------------------------------------------------------
| Customer Service Panel Routes
|--------------------------------------------------------------------------
*/
Route::middleware(['auth', 'verified', 'customer_service'])->prefix('cs')->name('cs.')->group(function () {
    Route::get('dashboard', [CSDashboardController::class, 'index'])->name('dashboard');
    Route::patch('agent-status', [CSDashboardController::class, 'updateAgentStatus'])->name('agent-status');

    // Live Support Chats Management
    Route::get('chats', [CSChatController::class, 'index'])->name('chats.index');
    Route::post('chats/auto-assign', [CSChatController::class, 'autoAssignQueue'])->name('chats.auto-assign');
    Route::get('chats/{chat}', [CSChatController::class, 'show'])->name('chats.show');
    Route::post('chats/{chat}/reply', [CSChatController::class, 'reply'])->name('chats.reply');
    Route::patch('chats/{chat}/status', [CSChatController::class, 'updateStatus'])->name('chats.status');
    Route::patch('chats/{chat}/assign', [CSChatController::class, 'assign'])->name('chats.assign');
    Route::post('chats/{chat}/goodwill-credit', [CSChatController::class, 'requestGoodwillCredit'])->name('chats.goodwill.request');
    Route::post('chats/{chat}/goodwill-credits', [CSChatController::class, 'requestGoodwillCredit'])->name('chats.goodwill-credits.store');

    // Customer Orders Lookup & Status Inspector
    Route::get('orders', [CSOrderController::class, 'index'])->name('orders.index');
    Route::get('orders/{orderNumber}', [CSOrderController::class, 'show'])->name('orders.show');
    Route::patch('orders/{orderNumber}/address', [CSOrderController::class, 'updateAddress'])->name('orders.address.update');
    Route::patch('orders/{orderNumber}/address-update', [CSOrderController::class, 'updateAddress'])->name('orders.update-address');
    Route::post('orders/{orderNumber}/stores/{store}/chat', [CSOrderController::class, 'chatWithVendor'])->name('orders.vendor-chat');
    Route::get('orders/{orderNumber}/returns/create', [CSReturnController::class, 'create'])->name('orders.returns.create');
    Route::post('orders/{orderNumber}/returns', [CSReturnController::class, 'store'])->name('orders.returns.store');

    // Customer Return Requests Lookup & Inspector
    Route::get('returns', [CSReturnController::class, 'index'])->name('returns.index');
    Route::get('returns/{returnNumber}', [CSReturnController::class, 'show'])->name('returns.show');

    // Customer Disputes Mediation
    Route::get('disputes', [CSDisputeController::class, 'index'])->name('disputes.index');
    Route::get('disputes/{dispute}', [CSDisputeController::class, 'show'])->name('disputes.show');
    Route::post('disputes/{dispute}/resolve', [CSDisputeController::class, 'resolve'])->name('disputes.resolve');

    // Customer Service Analytics & CSAT Performance
    Route::get('analytics', [CSAnalyticsController::class, 'index'])->name('analytics');
    Route::get('analytics-details', [CSAnalyticsController::class, 'index'])->name('analytics.index');
});

require __DIR__.'/settings.php';
