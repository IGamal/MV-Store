<?php

namespace App\Http\Controllers\Storefront;

use App\Events\OrderCreated;
use App\Http\Controllers\Controller;
use App\Models\AbandonedCart;
use App\Models\Coupon;
use App\Models\CouponUsage;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\UserAddress;
use App\Services\StripePaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class CheckoutController extends Controller
{
    public function __construct(
        protected StripePaymentService $stripeService
    ) {}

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

        $productStores = Product::with('store:id,name,slug,logo')
            ->select('id', 'store_id')
            ->get()
            ->keyBy('id');

        return Inertia::render('checkout', [
            'addresses' => $addresses,
            'paymentMethods' => $paymentMethods,
            'shippingOptions' => $shippingOptions,
            'productStores' => $productStores,
            'walletBalance' => (float) ($user?->wallet_balance ?? 0),
        ]);
    }

    /**
     * Real-time coupon code validation and discount calculation.
     */
    public function validateCoupon(Request $request): JsonResponse
    {
        $isAr = app()->getLocale() === 'ar';
        $request->validate([
            'code' => ['required', 'string'],
            'subtotal' => ['required', 'numeric', 'min:0'],
            'store_ids' => ['nullable', 'array'],
            'store_ids.*' => ['integer'],
            'store_subtotals' => ['nullable', 'array'],
        ]);

        $code = strtoupper(trim($request->input('code')));
        $subtotal = (float) $request->input('subtotal');
        $storeIds = array_map('intval', $request->input('store_ids', []));
        $storeSubtotals = $request->input('store_subtotals', []);
        $userId = $request->user()?->id;

        $coupon = Coupon::where('code', $code)->first();

        if (! $coupon) {
            return response()->json([
                'valid' => false,
                'message' => $isAr ? "كود الخصم \"{$code}\" غير موجود." : 'Coupon code "' . $code . '" does not exist.',
            ], 422);
        }

        // Handle store-scoped coupons safely
        $applicableSubtotal = $subtotal;
        $scopedStoreId = null;
        if ($coupon->store_id !== null) {
            $scopedStoreId = (int) $coupon->store_id;
            if (! empty($storeIds) && ! in_array($scopedStoreId, $storeIds, true)) {
                return response()->json([
                    'valid' => false,
                    'message' => $isAr
                        ? 'هذا الكوبون مخصص لمنتجات متجر محدد غير موجود في سلتك.'
                        : 'This coupon is valid only for products from its issuing store.',
                ], 422);
            }
            if (isset($storeSubtotals[$scopedStoreId]) || isset($storeSubtotals[(string) $scopedStoreId])) {
                $applicableSubtotal = (float) ($storeSubtotals[$scopedStoreId] ?? $storeSubtotals[(string) $scopedStoreId]);
            }
        }

        if (! $coupon->isValid($applicableSubtotal, $userId, $scopedStoreId)) {
            $reason = $isAr ? 'الكوبون غير مفعل أو منتهي الصلاحية.' : 'Coupon is inactive or expired.';
            if ($applicableSubtotal < (float) $coupon->min_order_amount) {
                $minFormatted = number_format($coupon->min_order_amount, 2);
                $reason = $isAr
                    ? "يتطلب الكوبون حداً أدنى للطلب بقيمة \${$minFormatted}."
                    : 'Requires a minimum cart subtotal of $' . $minFormatted;
            } elseif ($coupon->usage_limit_total !== null && $coupon->times_used >= $coupon->usage_limit_total) {
                $reason = $isAr ? 'وصل هذا الكوبون إلى الحد الأقصى للاستخدام.' : 'This coupon has reached its maximum total usage limit.';
            } elseif ($userId && $coupon->usage_limit_per_user > 0) {
                $userCount = $coupon->usages()->where('user_id', $userId)->count();
                if ($userCount >= $coupon->usage_limit_per_user) {
                    $reason = $isAr ? 'لقد استنفدت الحد الأقصى لاستخدام هذا الكوبون.' : 'You have already reached the maximum usage limit for this coupon.';
                }
            }

            return response()->json([
                'valid' => false,
                'message' => $reason,
            ], 422);
        }

        $discount = $coupon->calculateDiscount($applicableSubtotal);
        $savedFormatted = number_format($discount, 2);

        return response()->json([
            'valid' => true,
            'code' => $coupon->code,
            'name' => $coupon->name,
            'store_id' => $coupon->store_id ? (int) $coupon->store_id : null,
            'discount_type' => $coupon->discount_type,
            'discount_value' => (float) $coupon->discount_value,
            'discount_amount' => $discount,
            'max_discount_amount' => $coupon->max_discount_amount ? (float) $coupon->max_discount_amount : null,
            'min_order_amount' => (float) $coupon->min_order_amount,
            'message' => $isAr
                ? "تم تطبيق الكوبون {$coupon->code}! وفّرت \${$savedFormatted}"
                : 'Coupon ' . $coupon->code . ' applied! You saved $' . $savedFormatted,
        ]);
    }

    /**
     * Process checkout and create the order.
     */
    public function store(Request $request): RedirectResponse|\Symfony\Component\HttpFoundation\Response
    {
        $isAr = app()->getLocale() === 'ar';
        $user = $request->user();

        if (! $user) {
            return redirect()->route('login')->with('status', $isAr ? 'يرجى تسجيل الدخول لإتمام طلبك.' : 'Please sign in to complete your order.');
        }

        $validated = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.id' => ['required', 'exists:products,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
            'items.*.selected_options' => ['nullable', 'array'],
            'shipping_type' => ['nullable', 'in:regular,fast,next_day'],
            'store_shipping' => ['nullable', 'array'],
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

        $requestedPayment = $validated['payment_method'] ?? 'cash_on_delivery';
        if (in_array($requestedPayment, ['credit_card', 'apple_pay']) && ! $this->stripeService->isConfigured()) {
            return back()->with('error', $isAr
                ? 'بوابة الدفع Stripe غير مهيأة بعد. يرجى ضبط STRIPE_KEY و STRIPE_SECRET في ملف .env.'
                : 'Stripe payment gateway is not configured yet. Please configure your STRIPE_KEY and STRIPE_SECRET in your .env file.');
        }

        $orders = DB::transaction(function () use ($user, $validated, $isAr) {
            // 1. Group items by store & calculate line items
            $storeGroups = [];
            $totalSubtotal = 0.00;
            $now = now();

            foreach ($validated['items'] as $cartItem) {
                $product = Product::with(['store', 'category'])
                    ->lockForUpdate()
                    ->findOrFail($cartItem['id']);
                $qty = (int) $cartItem['quantity'];
                $productName = is_array($product->name)
                    ? ($isAr ? ($product->name['ar'] ?? $product->name['en'] ?? '') : ($product->name['en'] ?? $product->name['ar'] ?? ''))
                    : (string) $product->name;

                if (! $product->store || $product->store->status !== 'approved' || ! in_array($product->status, ['published', 'active'], true)) {
                    throw \Illuminate\Validation\ValidationException::withMessages([
                        'items' => $isAr
                            ? "المنتج \"{$productName}\" غير متاح للشراء حالياً."
                            : "Product \"{$productName}\" is currently unavailable for purchase.",
                    ]);
                }

                if ((int) $product->stock_quantity < $qty) {
                    throw \Illuminate\Validation\ValidationException::withMessages([
                        'items' => $isAr
                            ? "الكمية المطلوبة من \"{$productName}\" غير متوفرة في المخزون (المتاح: {$product->stock_quantity})."
                            : "Insufficient stock for \"{$productName}\" (available: {$product->stock_quantity}).",
                    ]);
                }

                $unitPrice = (float) $product->price;
                $selectedOptions = is_array($cartItem['selected_options'] ?? null) ? $cartItem['selected_options'] : [];
                $variants = is_array($product->variants) ? $product->variants : [];

                if (! empty($selectedOptions) && ! empty($variants)) {
                    $optionGroups = [
                        'Size' => $variants['sizes'] ?? [],
                        'المقاس' => $variants['sizes'] ?? [],
                        'size' => $variants['sizes'] ?? [],
                        'Configuration' => $variants['configurations'] ?? [],
                        'الإصدار' => $variants['configurations'] ?? [],
                        'configuration' => $variants['configurations'] ?? [],
                    ];

                    foreach ($selectedOptions as $optKey => $optValue) {
                        if (! is_string($optValue) || trim($optValue) === '') {
                            continue;
                        }
                        $needle = trim($optValue);
                        $candidates = $optionGroups[$optKey] ?? array_merge(
                            $variants['sizes'] ?? [],
                            $variants['configurations'] ?? []
                        );
                        foreach ($candidates as $opt) {
                            $enName = is_array($opt['name'] ?? null) ? ($opt['name']['en'] ?? '') : '';
                            $arName = is_array($opt['name'] ?? null) ? ($opt['name']['ar'] ?? '') : '';
                            $val = (string) ($opt['value'] ?? '');
                            if (
                                strcasecmp($needle, $enName) === 0 ||
                                strcasecmp($needle, $arName) === 0 ||
                                ($val !== '' && strcasecmp($needle, $val) === 0)
                            ) {
                                $unitPrice += (float) ($opt['price_diff'] ?? 0);
                                break;
                            }
                        }
                    }
                }

                $activeDeal = $product->flashDeals()
                    ->where('is_active', true)
                    ->where(function ($q) use ($now) {
                        $q->whereNull('starts_at')->orWhere('starts_at', '<=', $now);
                    })
                    ->where('ends_at', '>', $now)
                    ->orderByDesc('discount_percentage')
                    ->first();

                if ($activeDeal && (float) $activeDeal->discount_percentage > 0) {
                    $unitPrice = round($unitPrice * (1 - ((float) $activeDeal->discount_percentage / 100)), 2);
                }

                $lineTotal = $unitPrice * $qty;
                $totalSubtotal += $lineTotal;

                $storeId = (int) $product->store_id;

                if (! isset($storeGroups[$storeId])) {
                    $storeGroups[$storeId] = [
                        'store' => $product->store,
                        'subtotal' => 0.00,
                        'items' => [],
                    ];
                }

                $categoryCommission = $product->category?->commission_rate;
                $commissionRate = $categoryCommission !== null ? (float) $categoryCommission : $product->store->effectiveCommissionRate();
                $vendorEarning = round($lineTotal * (1 - ($commissionRate / 100)), 2);

                $storeGroups[$storeId]['subtotal'] += $lineTotal;
                $storeGroups[$storeId]['items'][] = [
                    'product' => $product,
                    'price' => $unitPrice,
                    'quantity' => $qty,
                    'commission_rate' => $commissionRate,
                    'vendor_earning' => $vendorEarning,
                ];

                // Decrement stock
                $product->decrement('stock_quantity', $qty);
            }

            // 2. Shipping calculation per store
            $country = mb_strtolower(trim($validated['shipping_address']['country']));
            $isDomestic = in_array($country, [
                'united states', 'usa', 'us', 'uae', 'egypt', 'saudi arabia', 'sa',
                'الولايات المتحدة', 'الولايات المتحدة الأمريكية', 'أمريكا',
                'الإمارات', 'الإمارات العربية المتحدة',
                'مصر', 'جمهورية مصر العربية',
                'السعودية', 'المملكة العربية السعودية',
            ], true);
            $baseRate = $isDomestic ? 10.00 : 20.00;

            $storeShippingMap = $validated['store_shipping'] ?? [];
            $defaultShippingType = $validated['shipping_type'] ?? 'regular';

            foreach ($storeGroups as $storeId => &$group) {
                $shipType = $storeShippingMap[$storeId] ?? $defaultShippingType;
                switch ($shipType) {
                    case 'fast':
                        $shippingFee = $baseRate + 15.00;
                        break;
                    case 'next_day':
                        $shippingFee = $baseRate + 35.00;
                        break;
                    case 'regular':
                    default:
                        $shippingFee = ($group['subtotal'] >= 150.00) ? 0.00 : $baseRate;
                        break;
                }
                $group['shipping_fee'] = $shippingFee;
                $group['shipping_type'] = $shipType;
            }
            unset($group);

            // 3. Coupon validation & discount
            $totalDiscount = 0.00;
            $appliedCoupon = null;
            $scopedStoreId = null;

            if (! empty($validated['coupon_code'])) {
                $coupon = Coupon::where('code', strtoupper(trim($validated['coupon_code'])))->lockForUpdate()->first();
                if ($coupon) {
                    if ($coupon->store_id !== null) {
                        $targetStoreId = (int) $coupon->store_id;
                        if (isset($storeGroups[$targetStoreId])) {
                            $storeSub = $storeGroups[$targetStoreId]['subtotal'];
                            if ($coupon->isValid($storeSub, $user->id, $targetStoreId)) {
                                $totalDiscount = $coupon->calculateDiscount($storeSub);
                                $appliedCoupon = $coupon;
                                $scopedStoreId = $targetStoreId;
                            }
                        }
                    } elseif ($coupon->isValid($totalSubtotal, $user->id)) {
                        $totalDiscount = $coupon->calculateDiscount($totalSubtotal);
                        $appliedCoupon = $coupon;
                    }
                }
            }

            // 4. Wallet balance handling across stores
            $totalWalletAvailable = (! empty($validated['use_wallet_balance']) && $user->wallet_balance > 0)
                ? (float) $user->wallet_balance
                : 0.00;
            $remainingWallet = $totalWalletAvailable;
            $totalWalletDeducted = 0.00;

            // 5. Create distinct Order for each store
            $createdOrders = [];
            $storeIndex = 0;
            $storeCount = count($storeGroups);
            $cumulativeDiscount = 0.00;

            foreach ($storeGroups as $storeId => $group) {
                $storeIndex++;
                $storeSubtotal = $group['subtotal'];

                if ($scopedStoreId !== null) {
                    $storeDiscount = ($storeId === $scopedStoreId) ? $totalDiscount : 0.00;
                } elseif ($storeIndex === $storeCount) {
                    $storeDiscount = round($totalDiscount - $cumulativeDiscount, 2);
                } else {
                    $storeDiscount = ($totalSubtotal > 0) ? round(($storeSubtotal / $totalSubtotal) * $totalDiscount, 2) : 0.00;
                    $cumulativeDiscount += $storeDiscount;
                }

                $taxableAmount = max(0, $storeSubtotal - $storeDiscount);
                $storeTax = round($taxableAmount * 0.05, 2);

                $storeTotalBeforeWallet = round($taxableAmount + $group['shipping_fee'] + $storeTax, 2);

                $storeWalletApplied = 0.00;
                if ($remainingWallet > 0) {
                    $storeWalletApplied = min($remainingWallet, $storeTotalBeforeWallet);
                    $remainingWallet -= $storeWalletApplied;
                    $totalWalletDeducted += $storeWalletApplied;
                }

                $storeTotal = round(max(0, $storeTotalBeforeWallet - $storeWalletApplied), 2);

                $paymentMethod = $validated['payment_method'] ?? 'cash_on_delivery';
                $paymentStatus = 'unpaid';

                if ($storeTotal <= 0.00 && $storeWalletApplied > 0) {
                    $paymentMethod = 'wallet';
                    $paymentStatus = 'paid';
                }

                $orderNumber = 'ORD-' . date('Ymd') . '-' . strtoupper(Str::random(5));

                $order = Order::create([
                    'user_id' => $user->id,
                    'order_number' => $orderNumber,
                    'status' => 'pending',
                    'currency' => session('currency', 'USD'),
                    'subtotal' => $storeSubtotal,
                    'tax' => $storeTax,
                    'shipping_fee' => $group['shipping_fee'],
                    'discount' => $storeDiscount,
                    'wallet_balance_applied' => $storeWalletApplied,
                    'total' => $storeTotal,
                    'payment_method' => $paymentMethod,
                    'payment_status' => $paymentStatus,
                    'shipping_address' => $validated['shipping_address'],
                    'notes' => $validated['notes'] ?? null,
                ]);

                foreach ($group['items'] as $itemData) {
                    OrderItem::create([
                        'order_id' => $order->id,
                        'store_id' => $storeId,
                        'product_id' => $itemData['product']->id,
                        'product_name' => $itemData['product']->name,
                        'price' => $itemData['price'],
                        'quantity' => $itemData['quantity'],
                        'vendor_commission_rate' => $itemData['commission_rate'],
                        'vendor_earning' => $itemData['vendor_earning'],
                        'fulfillment_status' => 'pending',
                    ]);
                }

                if ($appliedCoupon) {
                    CouponUsage::create([
                        'coupon_id' => $appliedCoupon->id,
                        'user_id' => $user->id,
                        'order_id' => $order->id,
                        'discount_amount' => $storeDiscount,
                    ]);
                }

                $createdOrders[] = $order;
            }

            // Decrement total wallet balance used
            if ($totalWalletDeducted > 0) {
                $user->decrement('wallet_balance', $totalWalletDeducted);
            }

            if ($appliedCoupon) {
                $appliedCoupon->increment('times_used');
            }

            return $createdOrders;
        });

        // Fire OrderCreated events for all created orders
        foreach ($orders as $order) {
            OrderCreated::dispatch($order);
        }

        // Mark active abandoned carts as recovered
        AbandonedCart::whereNull('recovered_at')
            ->where(function ($query) use ($user) {
                $query->where('user_id', $user->id)
                      ->orWhere('email', $user->email);
            })
            ->update(['recovered_at' => now()]);

        // If paying with Card / Apple Pay online via Stripe
        $isAr = app()->getLocale() === 'ar';
        $totalToPay = (float) collect($orders)->sum('total');
        if (in_array($requestedPayment, ['credit_card', 'apple_pay']) && $totalToPay > 0) {
            try {
                $session = $this->stripeService->createOrderCheckoutSession($user, $orders, session('currency', 'USD'));
                return Inertia::location($session->url);
            } catch (\Exception $e) {
                \Illuminate\Support\Facades\Log::error('Stripe Checkout Error: ' . $e->getMessage());
                return redirect()->route('orders.show', $orders[0]->order_number)
                    ->with('error', $isAr
                        ? 'تم إنشاء الطلب، لكن تعذّر الاتصال بـ Stripe: ' . $e->getMessage() . '. يمكنك إعادة محاولة الدفع في أي وقت.'
                        : 'Order created, but could not connect to Stripe: ' . $e->getMessage() . '. You can retry payment anytime.');
            }
        }

        if (count($orders) === 1) {
            return redirect()->route('orders.show', $orders[0]->order_number)
                ->with('success', $isAr ? 'تم تقديم طلبك بنجاح! شكراً لتسوقك في MV-Store.' : 'Order placed successfully! Thank you for shopping with MV-Store.');
        }

        $orderNumbers = collect($orders)->pluck('order_number')->join(', ');

        return redirect()->route('orders.index')
            ->with('success', $isAr
                ? 'تم تقديم الطلب بنجاح! تم تقسيم مشترياتك إلى ' . count($orders) . " طلبات متاجر مستقلة ({$orderNumbers}) للشحن المباشر من كل تاجر."
                : "Order placed successfully! Your items were split into " . count($orders) . " independent store orders ({$orderNumbers}) for direct merchant shipping.");
    }

    /**
     * Handle return from Stripe Hosted Checkout upon successful payment.
     */
    public function stripeSuccess(Request $request): RedirectResponse
    {
        $isAr = app()->getLocale() === 'ar';
        $sessionId = $request->query('session_id');

        if (empty($sessionId)) {
            return redirect()->route('orders.index');
        }

        try {
            $orders = $this->stripeService->handleOrderPaymentSuccess($sessionId);

            if (!empty($orders)) {
                $firstOrder = $orders[0];
                return redirect()->route('orders.show', $firstOrder->order_number)
                    ->with('success', $isAr
                        ? 'تم الدفع بنجاح عبر Stripe! طلبك الآن مؤكد وجارٍ تجهيزه.'
                        : 'Payment successful via Stripe! Your order is now confirmed and being processed.')
                    ->with('payment_success', true);
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Stripe Order Success Error: ' . $e->getMessage());
        }

        return redirect()->route('orders.index')
            ->with('success', $isAr ? 'تمت معالجة الدفع بنجاح! طلباتك مؤكدة.' : 'Payment processed successfully! Your orders are confirmed.')
            ->with('payment_success', true);
    }

    /**
     * Handle return from Stripe Hosted Checkout when cancelled by user.
     */
    public function stripeCancel(Request $request): RedirectResponse
    {
        $isAr = app()->getLocale() === 'ar';

        return redirect()->route('orders.index')
            ->with('warning', $isAr
                ? 'تم إلغاء الدفع بالبطاقة على Stripe. تظل طلباتك قيد الانتظار محفوظة ويمكنك دفعها في أي وقت.'
                : 'Card payment on Stripe was cancelled. Your pending orders remain saved and can be paid anytime.');
    }
}
