<?php

namespace App\Http\Controllers\CustomerService;

use App\Events\ReturnRequestCreated;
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

class CSReturnController extends Controller
{
    /**
     * Search and view return requests across all orders and customers.
     */
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('q', ''));
        $cleanSearch = ltrim($search, '#');
        $status = $request->query('status', 'all');

        $query = ReturnRequest::with([
            'user:id,name,email,phone',
            'store:id,name,slug',
            'order:id,order_number,status,currency,total,created_at',
            'items.orderItem.product:id,name,slug,thumbnail',
        ]);

        if ($search !== '') {
            $query->where(function ($q) use ($search, $cleanSearch) {
                $q->where('return_number', 'like', "%{$search}%")
                    ->orWhere('return_number', 'like', "%{$cleanSearch}%")
                    ->orWhereHas('order', function ($oq) use ($search, $cleanSearch) {
                        $oq->where('order_number', 'like', "%{$search}%")
                            ->orWhere('order_number', 'like', "%{$cleanSearch}%");
                    })
                    ->orWhereHas('user', function ($uq) use ($search) {
                        $uq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%")
                            ->orWhere('phone', 'like', "%{$search}%");
                    })
                    ->orWhereHas('store', function ($sq) use ($search) {
                        $sq->where('name', 'like', "%{$search}%");
                    });
            });
        }

        if ($status !== 'all' && in_array($status, [
            ReturnRequest::STATUS_PENDING,
            ReturnRequest::STATUS_APPROVED,
            ReturnRequest::STATUS_REJECTED,
            ReturnRequest::STATUS_IN_TRANSIT,
            ReturnRequest::STATUS_RECEIVED,
            ReturnRequest::STATUS_COMPLETED,
            ReturnRequest::STATUS_CANCELLED,
        ])) {
            $query->where('status', $status);
        }

        $returns = $query->latest('requested_at')->paginate(15)->withQueryString();

        $stats = [
            'total' => ReturnRequest::count(),
            'pending' => ReturnRequest::where('status', ReturnRequest::STATUS_PENDING)->count(),
            'approved' => ReturnRequest::where('status', ReturnRequest::STATUS_APPROVED)->count(),
            'completed' => ReturnRequest::where('status', ReturnRequest::STATUS_COMPLETED)->count(),
            'rejected' => ReturnRequest::where('status', ReturnRequest::STATUS_REJECTED)->count(),
        ];

        return Inertia::render('cs/returns/index', [
            'returns' => $returns,
            'stats' => $stats,
            'filters' => [
                'q' => $search,
                'status' => $status,
            ],
        ]);
    }

    /**
     * Display detailed return request inspection.
     */
    public function show(string $returnNumber): Response
    {
        $returnRequest = ReturnRequest::with([
            'user:id,name,email,phone',
            'store:id,name,slug,email,phone',
            'order:id,order_number,status,currency,subtotal,shipping_fee,discount,total,created_at,shipping_address',
            'order.supportChats:id,order_id,status,subject,priority',
            'items.orderItem.product:id,name,slug,thumbnail,sku,price',
            'items.orderItem.store:id,name',
        ])
        ->where('return_number', $returnNumber)
        ->firstOrFail();

        return Inertia::render('cs/returns/show', [
            'returnRequest' => $returnRequest,
        ]);
    }

    /**
     * Show form for Customer Service agent to create a return request over an order.
     */
    public function create(string $orderNumber): Response|RedirectResponse
    {
        $order = Order::with([
            'user:id,name,email,phone',
            'items.product:id,name,slug,thumbnail,sku',
            'items.store:id,name,slug,logo',
            'items.returnItems.returnRequest',
        ])
        ->where('order_number', $orderNumber)
        ->firstOrFail();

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
            return redirect()->route('cs.orders.show', $orderNumber)
                ->with('error', 'All items in this order have already been returned or have active pending return requests.');
        }

        return Inertia::render('cs/returns/create', [
            'order' => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'status' => $order->status,
                'delivered_at' => $order->delivery_date?->toISOString(),
                'days_remaining' => $order->returnDaysRemaining(),
                'currency' => $order->currency,
                'shipping_address' => $order->shipping_address,
                'user' => $order->user,
                'items' => $itemsData,
            ],
        ]);
    }

    /**
     * Store return request created by Customer Service agent on behalf of the customer.
     */
    public function store(Request $request, string $orderNumber): RedirectResponse
    {
        $order = Order::with(['items.store', 'user'])
            ->where('order_number', $orderNumber)
            ->firstOrFail();

        $validated = $request->validate([
            'items' => 'required|array|min:1',
            'items.*.order_item_id' => 'required|integer|exists:order_items,id',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.condition' => 'required|string|in:unopened,opened_like_new,damaged',
            'items.*.reason_details' => 'nullable|string|max:255',
            'reason' => 'required|string|in:damaged_or_defective,wrong_item,not_as_described,changed_mind,missing_parts,quality_not_expected,other',
            'preferred_resolution' => 'required|string|in:refund,store_credit,exchange',
            'customer_notes' => 'nullable|string|max:1000',
            'images.*' => 'nullable|image|max:5120',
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
                return back()->with('error', "Requested return quantity exceeds remaining returnable quantity for item #{$orderItem->id}.");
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

        // If order was not delivered yet, mark as delivered since CS is accepting return
        if ($order->status !== 'delivered') {
            $order->update([
                'status' => 'delivered',
                'delivered_at' => $order->delivered_at ?? now(),
            ]);
        }

        // Handle proof images upload
        $uploadedImages = [];
        if ($request->hasFile('images')) {
            foreach ($request->file('images') as $file) {
                $path = $file->store('returns', 'public');
                $uploadedImages[] = '/storage/' . $path;
            }
        }

        $agent = $request->user();
        $notesPrefix = "[Created by CS Agent: {$agent->name}]\n";
        $combinedNotes = $notesPrefix . ($validated['customer_notes'] ?? 'Customer requested return via Customer Service.');

        $returnRequest = DB::transaction(function () use ($order, $primaryStoreId, $validated, $totalRefund, $uploadedImages, $combinedNotes, $returnItemsToCreate) {
            $returnNumber = 'RET-' . date('Ymd') . '-' . strtoupper(Str::random(6));

            $returnReq = ReturnRequest::create([
                'return_number' => $returnNumber,
                'user_id' => $order->user_id,
                'order_id' => $order->id,
                'store_id' => $primaryStoreId,
                'status' => ReturnRequest::STATUS_PENDING,
                'reason' => $validated['reason'],
                'customer_notes' => $combinedNotes,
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

        // Fire event
        ReturnRequestCreated::dispatch($returnRequest);

        return redirect()->route('cs.returns.show', $returnRequest->return_number)
            ->with('status', "Return request {$returnRequest->return_number} has been created successfully for customer {$order->user?->name}.");
    }
}
