<?php

namespace App\Http\Controllers\Customer;

use App\Events\ReturnRequestCreated;
use App\Events\ReturnRequestStatusUpdated;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ReturnItem;
use App\Models\ReturnRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class CustomerReturnController extends Controller
{
    /**
     * Display listing of all returns for authenticated customer.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();

        $returns = ReturnRequest::where('user_id', $user->id)
            ->with([
                'order:id,order_number,status,currency,total,created_at,delivered_at',
                'store:id,name,slug,logo',
                'items' => fn ($q) => $q->with([
                    'orderItem.product:id,name,slug,thumbnail',
                ]),
            ])
            ->latest('requested_at')
            ->paginate(10)
            ->withQueryString();

        // Summary metrics
        $allUserReturns = ReturnRequest::where('user_id', $user->id)->get(['status', 'refund_amount']);
        $stats = [
            'total' => $allUserReturns->count(),
            'pending' => $allUserReturns->where('status', ReturnRequest::STATUS_PENDING)->count(),
            'approved' => $allUserReturns->whereIn('status', [
                ReturnRequest::STATUS_APPROVED,
                ReturnRequest::STATUS_IN_TRANSIT,
                ReturnRequest::STATUS_RECEIVED,
            ])->count(),
            'completed' => $allUserReturns->where('status', ReturnRequest::STATUS_COMPLETED)->count(),
            'refunded_amount' => (float) $allUserReturns->where('status', ReturnRequest::STATUS_COMPLETED)->sum('refund_amount'),
        ];

        // Eligible delivered orders within 30 days for easy return initiation
        $eligibleOrders = Order::where('user_id', $user->id)
            ->where('status', 'delivered')
            ->with(['items.product:id,name,thumbnail', 'items.store:id,name'])
            ->get()
            ->filter(fn (Order $order) => $order->isEligibleForReturn())
            ->map(fn (Order $order) => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'delivered_at' => $order->delivery_date?->toISOString(),
                'days_remaining' => $order->returnDaysRemaining(),
                'total' => (float) $order->total,
                'currency' => $order->currency,
                'items_count' => $order->items->count(),
            ])
            ->values();

        return Inertia::render('customer/returns/index', [
            'returns' => $returns,
            'stats' => $stats,
            'eligibleOrders' => $eligibleOrders,
        ]);
    }

    /**
     * Show the return creation form for an eligible delivered order.
     */
    public function create(Request $request, string $orderNumber): Response|RedirectResponse
    {
        $user = $request->user();

        $order = Order::where('user_id', $user->id)
            ->where('order_number', $orderNumber)
            ->with([
                'items' => fn ($q) => $q->with([
                    'product:id,name,slug,thumbnail,sku',
                    'store:id,name,slug,logo',
                ]),
            ])
            ->firstOrFail();

        // 1. Order must be delivered
        if ($order->status !== 'delivered') {
            return redirect()->route('orders.show', $orderNumber)
                ->with('error', 'Returns can only be requested for delivered orders. This order status is currently: ' . ucfirst($order->status));
        }

        // 2. 30-day window check
        if (!$order->isEligibleForReturn()) {
            return redirect()->route('orders.show', $orderNumber)
                ->with('error', 'The 30-day return window for this order has expired. Items can only be returned within 30 days of delivery.');
        }

        // 3. Check returnable quantities for each item
        $itemsData = $order->items->map(function (OrderItem $item) {
            return [
                'id' => $item->id,
                'product_id' => $item->product_id,
                'product_name' => $item->product_name,
                'price' => (float) $item->price,
                'quantity' => $item->quantity,
                'returnable_quantity' => $item->returnable_quantity,
                'product' => $item->product,
                'store' => $item->store,
            ];
        })->filter(fn ($item) => $item['returnable_quantity'] > 0)->values();

        if ($itemsData->isEmpty()) {
            return redirect()->route('orders.show', $orderNumber)
                ->with('error', 'All items in this order have already been returned or are currently pending return review.');
        }

        return Inertia::render('customer/returns/create', [
            'order' => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'delivered_at' => $order->delivery_date?->toISOString(),
                'days_remaining' => $order->returnDaysRemaining(),
                'currency' => $order->currency,
                'shipping_address' => $order->shipping_address,
                'items' => $itemsData,
            ],
        ]);
    }

    /**
     * Store a newly created return request in database.
     */
    public function store(Request $request, string $orderNumber): RedirectResponse
    {
        $user = $request->user();

        $order = Order::where('user_id', $user->id)
            ->where('order_number', $orderNumber)
            ->with(['items.store'])
            ->firstOrFail();

        // 1. Validate delivered status and 30-day window
        if ($order->status !== 'delivered') {
            return back()->with('error', 'Returns can only be requested for delivered orders.');
        }

        if (!$order->isEligibleForReturn()) {
            return back()->with('error', 'The 30-day return window for this order has expired.');
        }

        // 2. Validate input
        $validated = $request->validate([
            'items' => 'required|array|min:1',
            'items.*.order_item_id' => 'required|integer|exists:order_items,id',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.condition' => 'required|string|in:unopened,opened_like_new,damaged',
            'items.*.reason_details' => 'nullable|string|max:255',
            'reason' => 'required|string|in:damaged_or_defective,wrong_item,not_as_described,changed_mind,missing_parts,quality_not_expected,other',
            'preferred_resolution' => 'required|string|in:refund,store_credit,exchange',
            'customer_notes' => 'nullable|string|max:1000',
            'images.*' => 'nullable|image|max:5120', // 5MB max per image
        ]);

        $orderItemsById = $order->items->keyBy('id');
        $returnItemsToCreate = [];
        $totalRefund = 0.00;
        $primaryStoreId = null;

        foreach ($validated['items'] as $itemInput) {
            $orderItemId = $itemInput['order_item_id'];
            if (!$orderItemsById->has($orderItemId)) {
                return back()->with('error', 'Invalid order item specified for this order.');
            }

            /** @var OrderItem $orderItem */
            $orderItem = $orderItemsById->get($orderItemId);

            if ($itemInput['quantity'] > $orderItem->returnable_quantity) {
                return back()->with('error', "Requested return quantity exceeds remaining returnable quantity for product.");
            }

            $itemSubtotal = round($itemInput['quantity'] * (float) $orderItem->price, 2);
            $totalRefund += $itemSubtotal;

            if (!$primaryStoreId) {
                $primaryStoreId = $orderItem->store_id;
            }

            $returnItemsToCreate[] = [
                'order_item_id' => $orderItem->id,
                'quantity' => $itemInput['quantity'],
                'price' => $orderItem->price,
                'subtotal' => $itemSubtotal,
                'condition' => $itemInput['condition'],
                'reason_details' => $itemInput['reason_details'] ?? null,
            ];
        }

        // Handle proof images upload
        $uploadedImages = [];
        if ($request->hasFile('images')) {
            foreach ($request->file('images') as $file) {
                $path = $file->store('returns', 'public');
                $uploadedImages[] = '/storage/' . $path;
            }
        }

        // Create return request record in transaction
        $returnRequest = DB::transaction(function () use ($user, $order, $primaryStoreId, $validated, $totalRefund, $uploadedImages, $returnItemsToCreate) {
            $returnNumber = 'RET-' . date('Ymd') . '-' . strtoupper(Str::random(6));

            $returnReq = ReturnRequest::create([
                'return_number' => $returnNumber,
                'user_id' => $user->id,
                'order_id' => $order->id,
                'store_id' => $primaryStoreId,
                'status' => ReturnRequest::STATUS_PENDING,
                'reason' => $validated['reason'],
                'customer_notes' => $validated['customer_notes'] ?? null,
                'preferred_resolution' => $validated['preferred_resolution'],
                'refund_amount' => $totalRefund,
                'proof_images' => $uploadedImages,
                'requested_at' => now(),
            ]);

            foreach ($returnItemsToCreate as $itemData) {
                $itemData['return_request_id'] = $returnReq->id;
                ReturnItem::create($itemData);
            }

            return $returnReq;
        });

        // Fire event: notify vendor and send confirmation email to customer
        ReturnRequestCreated::dispatch($returnRequest);

        return redirect()->route('returns.show', $returnRequest->return_number)
            ->with('status', 'Your return request has been submitted successfully! The merchant has been notified.');
    }

    /**
     * Display details of a specific return request.
     */
    public function show(Request $request, string $returnNumber): Response
    {
        $user = $request->user();

        $returnRequest = ReturnRequest::where('user_id', $user->id)
            ->where('return_number', $returnNumber)
            ->with([
                'order:id,order_number,status,currency,total,created_at,delivered_at,shipping_address',
                'store:id,name,slug,logo,email,phone,address',
                'items' => fn ($q) => $q->with([
                    'orderItem.product:id,name,slug,thumbnail,sku',
                ]),
            ])
            ->firstOrFail();

        return Inertia::render('customer/returns/show', [
            'returnRequest' => $returnRequest,
        ]);
    }

    /**
     * Customer adds return parcel tracking info once approved.
     */
    public function updateTracking(Request $request, string $returnNumber): RedirectResponse
    {
        $user = $request->user();

        $returnRequest = ReturnRequest::where('user_id', $user->id)
            ->where('return_number', $returnNumber)
            ->firstOrFail();

        if ($returnRequest->status !== ReturnRequest::STATUS_APPROVED) {
            return back()->with('error', 'Tracking can only be added for approved return requests.');
        }

        $validated = $request->validate([
            'shipping_carrier' => 'required|string|max:100',
            'tracking_number' => 'required|string|max:100',
        ]);

        $returnRequest->update([
            'shipping_carrier' => $validated['shipping_carrier'],
            'tracking_number' => $validated['tracking_number'],
            'status' => ReturnRequest::STATUS_IN_TRANSIT,
            'shipped_at' => now(),
        ]);

        ReturnRequestStatusUpdated::dispatch($returnRequest, ReturnRequest::STATUS_IN_TRANSIT);

        return back()->with('status', 'Tracking information updated. Return is now marked as In Transit.');
    }

    /**
     * Customer cancels a pending return request.
     */
    public function cancel(Request $request, string $returnNumber): RedirectResponse
    {
        $user = $request->user();

        $returnRequest = ReturnRequest::where('user_id', $user->id)
            ->where('return_number', $returnNumber)
            ->firstOrFail();

        if ($returnRequest->status !== ReturnRequest::STATUS_PENDING) {
            return back()->with('error', 'Only pending return requests can be cancelled.');
        }

        $returnRequest->update([
            'status' => ReturnRequest::STATUS_CANCELLED,
        ]);

        ReturnRequestStatusUpdated::dispatch($returnRequest, ReturnRequest::STATUS_CANCELLED);

        return back()->with('status', 'Return request has been cancelled.');
    }
}
