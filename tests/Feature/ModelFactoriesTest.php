<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\CartItem;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\CouponUsage;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\Review;
use App\Models\SocialAccount;
use App\Models\Store;
use App\Models\User;
use App\Models\UserAddress;
use App\Models\VendorPayout;
use App\Models\Wishlist;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ModelFactoriesTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_factory_creates_and_supports_states(): void
    {
        $admin = User::factory()->admin()->create();
        $this->assertEquals(User::ROLE_ADMIN, $admin->role);

        $vendor = User::factory()->vendor()->create();
        $this->assertEquals(User::ROLE_VENDOR, $vendor->role);

        $customer = User::factory()->arabic()->create();
        $this->assertEquals(User::ROLE_USER, $customer->role);
        $this->assertEquals('ar', $customer->preferred_locale);
    }

    public function test_social_account_factory_creates_record(): void
    {
        $social = SocialAccount::factory()->google()->create();
        $this->assertDatabaseHas('social_accounts', ['id' => $social->id, 'provider' => 'google']);
    }

    public function test_store_factory_creates_and_supports_states(): void
    {
        $store = Store::factory()->approved()->featured()->create();
        $this->assertEquals('approved', $store->status);
        $this->assertTrue($store->is_featured);
        $this->assertArrayHasKey('en', $store->name);
        $this->assertArrayHasKey('ar', $store->name);

        $pendingStore = Store::factory()->pending()->create();
        $this->assertEquals('pending', $pendingStore->status);

        $blockedStore = Store::factory()->blocked()->create();
        $this->assertEquals('blocked', $blockedStore->status);
    }

    public function test_category_factory_creates_and_supports_subcategories(): void
    {
        $parent = Category::factory()->active()->create();
        $child = Category::factory()->subcategory($parent)->create();

        $this->assertNull($parent->parent_id);
        $this->assertEquals($parent->id, $child->parent_id);
        $this->assertArrayHasKey('en', $parent->name);
        $this->assertArrayHasKey('ar', $parent->name);
    }

    public function test_brand_factory_creates_record(): void
    {
        $brand = Brand::factory()->featured()->create();
        $this->assertTrue($brand->is_featured);
        $this->assertArrayHasKey('en', $brand->name);
        $this->assertArrayHasKey('ar', $brand->name);
    }

    public function test_product_factory_creates_and_supports_states(): void
    {
        $published = Product::factory()->published()->create();
        $this->assertEquals('published', $published->status);
        $this->assertArrayHasKey('en', $published->name);
        $this->assertArrayHasKey('ar', $published->name);

        $draft = Product::factory()->draft()->create();
        $this->assertEquals('draft', $draft->status);

        $declined = Product::factory()->declined()->create();
        $this->assertEquals('declined', $declined->status);
    }

    public function test_product_image_factory_creates_record(): void
    {
        $img = ProductImage::factory()->primary()->create();
        $this->assertTrue($img->is_primary);
        $this->assertEquals(0, $img->order);
    }

    public function test_user_address_factory_creates_record(): void
    {
        $address = UserAddress::factory()->shipping()->default()->create();
        $this->assertEquals('shipping', $address->type);
        $this->assertTrue($address->is_default);
    }

    public function test_order_and_order_item_factories_create_records(): void
    {
        $order = Order::factory()->completed()->create();
        $this->assertEquals('completed', $order->status);
        $this->assertEquals('paid', $order->payment_status);

        $item = OrderItem::factory()->shipped()->create(['order_id' => $order->id]);
        $this->assertEquals('shipped', $item->fulfillment_status);
        $this->assertEquals($order->id, $item->order_id);
    }

    public function test_cart_item_factory_creates_record(): void
    {
        $cart = CartItem::factory()->create();
        $this->assertNotNull($cart->user_id);
        $this->assertGreaterThan(0, $cart->quantity);
    }

    public function test_review_factory_creates_record(): void
    {
        $review = Review::factory()->create();
        $this->assertGreaterThanOrEqual(1, $review->rating);
        $this->assertLessThanOrEqual(5, $review->rating);
        $this->assertTrue($review->is_approved);
    }

    public function test_vendor_payout_factory_creates_record(): void
    {
        $payout = VendorPayout::factory()->completed()->create();
        $this->assertEquals('completed', $payout->status);
        $this->assertGreaterThan(0, $payout->amount);
    }

    public function test_coupon_and_usage_factories_create_records(): void
    {
        $coupon = Coupon::factory()->active()->create();
        $this->assertTrue($coupon->is_active);
        $this->assertNotNull($coupon->code);

        $usage = CouponUsage::factory()->create(['coupon_id' => $coupon->id]);
        $this->assertEquals($coupon->id, $usage->coupon_id);
        $this->assertGreaterThan(0, $usage->discount_amount);
    }

    public function test_payment_method_factory_creates_record(): void
    {
        $pm = PaymentMethod::factory()->default()->create();
        $this->assertTrue($pm->is_default);
        $this->assertNotNull($pm->holder_name);
    }

    public function test_wishlist_factory_creates_record(): void
    {
        $wishlist = Wishlist::factory()->create();
        $this->assertNotNull($wishlist->user_id);
        $this->assertNotNull($wishlist->product_id);
    }
}
