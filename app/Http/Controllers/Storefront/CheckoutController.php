<?php

namespace App\Http\Controllers\Storefront;

use App\Events\OrderCreated;
use App\Http\Controllers\Controller;
use App\Models\Coupon;
use App\Models\CouponUsage;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\UserAddress;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class CheckoutController extends Controller
{
    /**
     * Display the checkout page with saved addresses and shipping options.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();

        if (! $user) {
            $request->session()->put('url.intended', route('checkout.index'));
        }

        $addresses = [];
        $paymentMethods = [];

        if ($user) {
            $addresses = UserAddress::where('user_id', $user->id)
                ->orderByDesc('is_default')
                ->latest()
                ->get();

            $paymentMethods = PaymentMethod::where('user_id', $user->id)
                ->orderByDesc('is_default')
                ->latest()
                ->get();
        }

        $shippingOptions = [
            [
                'id' => 'regular',
                'name' => [
                    'en' => 'Regular Shipping',
                    'ar' => 'شحن عادي',
                ],
                'description' => [
                    'en' => 'Standard ground delivery (3 - 5 Business Days)',
                    'ar' => 'توصيل أرضي قياسي (3 - 5 أيام عمل)',
                ],
                'base_rate' => 10.00,
                'free_threshold' => 150.00,
            ],
            [
                'id' => 'fast',
                'name' => [
                    'en' => 'Fast Express Shipping',
                    'ar' => 'شحن سريع ممتاز',
                ],
                'description' => [
                    'en' => 'Priority expedited courier (1 - 2 Business Days)',
                    'ar' => 'شحن ذو أولوية فائقة (1 - 2 يوم عمل)',
                ],
                'base_rate' => 25.00,
                'free_threshold' => null,
            ],
            [
                'id' => 'next_day',
                'name' => [
                    'en' => 'Next Day Priority',
                    'ar' => 'توصيل في اليوم التالي',
                ],
                'description' => [
                    'en' => 'Guaranteed delivery by tomorrow',
                    'ar' => 'توصيل مضمون في اليوم التالي',
                ],
                'base_rate' => 45.00,
                'free_threshold' => null,
            ],
        ];

        return Inertia::render('checkout', [
            'addresses' => $addresses,
            'paymentMethods' => $paymentMethods,
            'shippingOptions' => $shippingOptions,
            'walletBalance' => (float) ($user?->wallet_balance ?? 0),
        ]);
    }

    /**
     * Real-time coupon code validation and discount calculation.
     */
    public function validateCoupon(Request $request): JsonResponse
    {
        $request->validate([
            'code' => ['required', 'string'],
            'subtotal' => ['required', 'numeric', 'min:0'],
        ]);

        $code = strtoupper(trim($request->input('code')));
        $subtotal = (float) $request->input('subtotal');
        $userId = $request->user()?->id;

        $coupon = Coupon::where('code', $code)->first();

        if (! $coupon) {
            return response()->json([
                'valid' => false,
                'message' => 'Coupon code "' . $code . '" does not exist.',
            ], 422);
        }

        if (! $coupon->isValid($subtotal, $userId)) {
            $reason = 'Coupon is inactive or expired.';
            if ($subtotal < (float) $coupon->min_order_amount) {
                $reason = 'Requires a minimum cart subtotal of $' . number_format($coupon->min_order_amount, 2);
            } elseif ($coupon->usage_limit_total !== null && $coupon->times_used >= $coupon->usage_limit_total) {
                $reason = 'This coupon has reached its maximum total usage limit.';
            } elseif ($userId && $coupon->usage_limit_per_user > 0) {
                $userCount = $coupon->usages()->where('user_id', $userId)->count();
                if ($userCount >= $coupon->usage_limit_per_user) {
                    $reason = 'You have already reached the maximum usage limit for this coupon.';
                }
            }

            return response()->json([
                'valid' => false,
                'message' => $reason,
            ], 422);
        }

        $discount = $coupon->calculateDiscount($subtotal);

        return response()->json([
            'valid' => true,
            'code' => $coupon->code,
            'name' => $coupon->name,
            'discount_type' => $coupon->discount_type,
            'discount_value' => (float) $coupon->discount_value,
            'discount_amount' => $discount,
            'max_discount_amount' => $coupon->max_discount_amount ? (float) $coupon->max_discount_amount : null,
            'min_order_amount' => (float) $coupon->min_order_amount,
            'message' => 'Coupon ' . $coupon->code . ' applied! You saved $' . number_format($discount, 2),
        ]);
    }

    /**
     * Process checkout and create the order.
     */
    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();

        if (! $user) {
            return redirect()->route('login')->with('status', 'Please sign in to complete your order.');
        }

        $validated = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.id' => ['required', 'exists:products,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
            'shipping_type' => ['required', 'in:regular,fast,next_day'],
            'shipping_address' => ['required', 'array'],
            'shipping_address.full_name' => ['required', 'string', 'max:150'],
            'shipping_address.phone' => ['required', 'string', 'max:30'],
            'shipping_address.country' => ['required', 'string', 'max:100'],
            'shipping_address.city' => ['required', 'string', 'max:100'],
            'shipping_address.street_address' => ['required', 'string', 'max:500'],
            'shipping_address.district' => ['nullable', 'string', 'max:100'],
            'shipping_address.postal_code' => ['nullable', 'string', 'max:20'],
            'coupon_code' => ['nullable', 'string'],
            'use_wallet_balance' => ['nullable', 'boolean'],
            'payment_method' => ['nullable', 'string', 'max:50'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $order = DB::transaction(function () use ($user, $validated) {
            // 1. Calculate actual subtotal & verify products
            $subtotal = 0.00;
            $orderItemsData = [];

            foreach ($validated['items'] as $cartItem) {
                $product = Product::with(['store', 'category'])->findOrFail($cartItem['id']);
                $qty = (int) $cartItem['quantity'];
                $unitPrice = (float) $product->price;
                $lineTotal = $unitPrice * $qty;
                $subtotal += $lineTotal;

                // Feature 2: Custom Commission Rules (Category override -> Store rate -> 10% default)
                $categoryCommission = $product->category?->commission_rate;
                $commissionRate = $categoryCommission !== null ? (float) $categoryCommission : (float) ($product->store->commission_rate ?? 10.00);
                $vendorEarning = round($lineTotal * (1 - ($commissionRate / 100)), 2);

                $orderItemsData[] = [
                    'product' => $product,
                    'price' => $unitPrice,
                    'quantity' => $qty,
                    'commission_rate' => $commissionRate,
                    'vendor_earning' => $vendorEarning,
                ];

                // Decrement stock
                if ($product->stock_quantity >= $qty) {
                    $product->decrement('stock_quantity', $qty);
                }
            }

            // 2. Shipping calculation
            $country = strtolower(trim($validated['shipping_address']['country']));
            $isDomestic = in_array($country, ['united states', 'usa', 'us', 'uae', 'egypt', 'saudi arabia', 'sa']);
            $baseRate = $isDomestic ? 10.00 : 20.00;

            switch ($validated['shipping_type']) {
                case 'fast':
                    $shippingFee = $baseRate + 15.00; // e.g. 25.00
                    break;
                case 'next_day':
                    $shippingFee = $baseRate + 35.00; // e.g. 45.00
                    break;
                case 'regular':
                default:
                    $shippingFee = ($subtotal >= 150.00) ? 0.00 : $baseRate;
                    break;
            }

            // 3. Coupon validation & discount calculation
            $discount = 0.00;
            $appliedCoupon = null;

            if (! empty($validated['coupon_code'])) {
                $coupon = Coupon::where('code', strtoupper(trim($validated['coupon_code'])))->first();
                if ($coupon && $coupon->isValid($subtotal, $user->id)) {
                    $discount = $coupon->calculateDiscount($subtotal);
                    $appliedCoupon = $coupon;
                }
            }

            // 4. Estimated Tax (5%)
            $taxableAmount = max(0, $subtotal - $discount);
            $tax = round($taxableAmount * 0.05, 2);

            // 5. Grand total before wallet balance
            $totalBeforeWallet = round($taxableAmount + $shippingFee + $tax, 2);

            // 6. Apply wallet balance if chosen
            $walletApplied = 0.00;
            if (! empty($validated['use_wallet_balance']) && $user->wallet_balance > 0) {
                $walletApplied = min((float) $user->wallet_balance, $totalBeforeWallet);
                $user->decrement('wallet_balance', $walletApplied);
            }

            $total = round(max(0, $totalBeforeWallet - $walletApplied), 2);

            // 7. Create Order record
            $orderNumber = 'ORD-' . date('Ymd') . '-' . strtoupper(Str::random(5));

            $paymentMethod = $validated['payment_method'] ?? 'cash_on_delivery';
            $paymentStatus = 'unpaid';

            if ($total <= 0.00 && $walletApplied > 0) {
                $paymentMethod = 'wallet';
                $paymentStatus = 'paid';
            }

            $order = Order::create([
                'user_id' => $user->id,
                'order_number' => $orderNumber,
                'status' => 'pending',
                'currency' => 'USD',
                'subtotal' => $subtotal,
                'tax' => $tax,
                'shipping_fee' => $shippingFee,
                'discount' => $discount,
                'wallet_balance_applied' => $walletApplied,
                'total' => $total,
                'payment_method' => $paymentMethod,
                'payment_status' => $paymentStatus,
                'shipping_address' => $validated['shipping_address'],
                'notes' => $validated['notes'] ?? null,
            ]);

            // 7. Create OrderItems
            foreach ($orderItemsData as $itemData) {
                OrderItem::create([
                    'order_id' => $order->id,
                    'store_id' => $itemData['product']->store_id,
                    'product_id' => $itemData['product']->id,
                    'product_name' => $itemData['product']->name,
                    'price' => $itemData['price'],
                    'quantity' => $itemData['quantity'],
                    'vendor_commission_rate' => $itemData['commission_rate'],
                    'vendor_earning' => $itemData['vendor_earning'],
                    'fulfillment_status' => 'pending',
                ]);
            }

            // 8. Record coupon usage
            if ($appliedCoupon) {
                $appliedCoupon->increment('times_used');
                CouponUsage::create([
                    'coupon_id' => $appliedCoupon->id,
                    'user_id' => $user->id,
                    'order_id' => $order->id,
                    'discount_amount' => $discount,
                ]);
            }

            return $order;
        });

        // Fire OrderCreated event (notifies customer via email and vendors via notification)
        OrderCreated::dispatch($order);

        return redirect()->route('orders.show', $order->order_number)->with('success', 'Order placed successfully! Thank you for shopping with MV-Store.');
    }
}
