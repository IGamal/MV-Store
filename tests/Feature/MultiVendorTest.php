<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MultiVendorTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_has_default_user_role_and_helpers_work(): void
    {
        $user = User::factory()->create();

        $this->assertEquals(User::ROLE_USER, $user->role);
        $this->assertTrue($user->isCustomer());
        $this->assertFalse($user->isVendor());
        $this->assertFalse($user->isAdmin());
    }

    public function test_vendor_user_can_own_a_store_with_bilingual_data(): void
    {
        $vendor = User::factory()->create([
            'role' => User::ROLE_VENDOR,
            'phone' => '+966512345678',
        ]);

        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => [
                'en' => 'Digital Oasis',
                'ar' => 'واحة التقنية',
            ],
            'slug' => 'digital-oasis',
            'description' => [
                'en' => 'Quality smart electronics',
                'ar' => 'إلكترونيات ذكية عالية الجودة',
            ],
            'status' => 'approved',
            'commission_rate' => 8.50,
        ]);

        $this->assertTrue($vendor->isVendor());
        $this->assertEquals('Digital Oasis', $vendor->store->name['en']);
        $this->assertEquals('واحة التقنية', $vendor->store->name['ar']);
        $this->assertEquals(8.50, $store->commission_rate);
    }

    public function test_product_belongs_to_store_category_and_brand(): void
    {
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Store A', 'ar' => 'متجر أ'],
            'slug' => 'store-a',
        ]);

        $category = Category::create([
            'name' => ['en' => 'Audio', 'ar' => 'صوتيات'],
            'slug' => 'audio',
        ]);

        $brand = Brand::create([
            'name' => ['en' => 'Sony', 'ar' => 'سوني'],
            'slug' => 'sony',
        ]);

        $product = Product::create([
            'store_id' => $store->id,
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'name' => ['en' => 'Sony WH-1000XM5', 'ar' => 'سوني WH-1000XM5'],
            'slug' => 'sony-wh-1000xm5',
            'description' => ['en' => 'Industry-leading noise cancellation', 'ar' => 'عزل ضوضاء رائد في الصناعة'],
            'sku' => 'SONY-WH5-BLK',
            'price' => 399.99,
            'stock_quantity' => 15,
            'status' => 'active',
        ]);

        $this->assertEquals($store->id, $product->store->id);
        $this->assertEquals($category->id, $product->category->id);
        $this->assertEquals($brand->id, $product->brand->id);
        $this->assertEquals('Sony WH-1000XM5', $product->name['en']);
        $this->assertEquals('سوني WH-1000XM5', $product->name['ar']);
    }

    public function test_order_items_track_vendor_store_and_earnings(): void
    {
        $customer = User::factory()->create();
        $vendor = User::factory()->create(['role' => User::ROLE_VENDOR]);
        $store = Store::create([
            'user_id' => $vendor->id,
            'name' => ['en' => 'Store B', 'ar' => 'متجر ب'],
            'slug' => 'store-b',
        ]);
        $category = Category::create(['name' => ['en' => 'Gear', 'ar' => 'معدات'], 'slug' => 'gear']);
        $product = Product::create([
            'store_id' => $store->id,
            'category_id' => $category->id,
            'name' => ['en' => 'Gaming Mouse', 'ar' => 'فأرة ألعاب'],
            'slug' => 'gaming-mouse',
            'description' => ['en' => 'High DPI mouse', 'ar' => 'فأرة عالية الدقة'],
            'sku' => 'GMOUSE-01',
            'price' => 50.00,
            'stock_quantity' => 20,
        ]);

        $order = Order::create([
            'user_id' => $customer->id,
            'order_number' => 'ORD-1001',
            'subtotal' => 50.00,
            'total' => 50.00,
            'shipping_address' => ['city' => 'Riyadh', 'street' => 'King Fahd Rd'],
        ]);

        $orderItem = OrderItem::create([
            'order_id' => $order->id,
            'store_id' => $store->id,
            'product_id' => $product->id,
            'product_name' => $product->name,
            'price' => 50.00,
            'quantity' => 1,
            'vendor_commission_rate' => 10.00,
            'vendor_earning' => 45.00,
            'fulfillment_status' => 'pending',
        ]);

        $this->assertEquals(1, $order->items()->count());
        $this->assertEquals($store->id, $orderItem->store->id);
        $this->assertEquals(45.00, $orderItem->vendor_earning);
    }
}
