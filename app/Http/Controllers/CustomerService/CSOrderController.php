<?php

namespace App\Http\Controllers\CustomerService;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Store;
use App\Models\SupportChat;
use App\Notifications\VendorAlertNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CSOrderController extends Controller
{
    /**
     * Search and view customer orders by order number, customer name, or email.
     */
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('q', ''));
        $cleanSearch = ltrim($search, '#');
        $status = $request->query('status', 'all');

        $query = Order::with([
            'user:id,name,email,phone',
            'items.product:id,name,price,slug',
            'items.store:id,name,slug,email',
            'items.vendor:id,name,slug,email',
            'supportChats:id,order_id,status,subject,priority',
            'returnRequests:id,order_id,return_number,status,refund_amount,requested_at',
        ]);

        if ($search !== '') {
            $query->where(function ($q) use ($search, $cleanSearch) {
                $q->where('order_number', 'like', "%{$search}%")
                    ->orWhere('order_number', 'like', "%{$cleanSearch}%")
                    ->orWhereHas('user', function ($uq) use ($search) {
                        $uq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%")
                            ->orWhere('phone', 'like', "%{$search}%");
                    })
                    ->orWhereHas('returnRequests', function ($rq) use ($search) {
                        $rq->where('return_number', 'like', "%{$search}%");
                    });
            });
        }

        if ($status !== 'all' && in_array($status, ['pending', 'processing', 'shipped', 'delivered', 'declined', 'cancelled'])) {
            $query->where('status', $status);
        }

        $orders = $query->latest()->paginate(15)->withQueryString();

        return Inertia::render('cs/orders/index', [
            'orders' => $orders,
            'filters' => [
                'q' => $search,
                'status' => $status,
            ],
        ]);
    }

    /**
     * Show detailed order status, items, shipping address and support chats.
     */
    public function show(string $orderNumber): Response
    {
        $order = Order::with([
            'user:id,name,email,phone',
            'items.product:id,name,price,slug,sku',
            'items.store:id,name,slug,email',
            'items.vendor:id,name,slug,email',
            'supportChats.messages' => fn ($q) => $q->latest()->take(3),
            'returnRequests.items.orderItem.product:id,name,price,slug',
            'returnRequests.store:id,name,slug',
        ])
        ->where('order_number', $orderNumber)
        ->firstOrFail();

        $canCreateReturn = $order->items->contains(fn ($item) => $item->returnable_quantity > 0);

        return Inertia::render('cs/orders/show', [
            'order' => $order,
            'can_create_return' => $canCreateReturn,
        ]);
    }

    /**
     * Start or open a live support chat with a vendor store regarding an order.
     */
    public function chatWithVendor(Request $request, string $orderNumber, Store $store): RedirectResponse
    {
        $order = Order::where('order_number', $orderNumber)->firstOrFail();

        $storeName = is_array($store->name) ? ($store->name['en'] ?? 'Store') : $store->name;

        $chat = SupportChat::firstOrCreate(
            [
                'order_id' => $order->id,
                'store_id' => $store->id,
            ],
            [
                'user_id' => $order->user_id,
                'subject' => "Inquiry on Order #{$order->order_number} ({$storeName})",
                'category' => 'order_inquiry',
                'status' => 'open',
                'priority' => 'high',
                'assigned_to' => auth()->id(),
                'last_message_at' => now(),
            ]
        );

        if ($chat->wasRecentlyCreated) {
            $agentName = auth()->user()->name;
            $chat->messages()->create([
                'sender_id' => auth()->id(),
                'sender_type' => 'customer_service',
                'message' => "Customer Service agent {$agentName} initiated an inquiry with merchant store regarding Order #{$order->order_number}.",
                'is_internal_note' => false,
            ]);

            $vendor = $store->user;
            if ($vendor) {
                $vendor->notify(new VendorAlertNotification(
                    type: 'new_customer_message',
                    title: "CS Inquiry on Order #{$order->order_number}",
                    message: "Customer Service agent {$agentName} opened a ticket regarding your store items.",
                    url: "/vendor/messages/{$chat->id}",
                    meta: ['chat_id' => $chat->id, 'store_id' => $store->id]
                ));
            }
        }

        return redirect()->route('cs.chats.show', $chat->id);
    }

    /**
     * Update the customer's shipping address on pending or processing orders.
     */
    public function updateAddress(Request $request, string $orderNumber): RedirectResponse
    {
        $order = Order::where('order_number', $orderNumber)->firstOrFail();

        if (! in_array($order->status, ['pending', 'processing'])) {
            return back()->with('error', 'Shipping address can only be modified for pending or processing orders.');
        }

        $validated = $request->validate([
            'recipient_name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:50'],
            'address_line1' => ['required', 'string', 'max:255'],
            'address_line2' => ['nullable', 'string', 'max:255'],
            'city' => ['required', 'string', 'max:100'],
            'state' => ['nullable', 'string', 'max:100'],
            'postal_code' => ['nullable', 'string', 'max:20'],
            'country' => ['nullable', 'string', 'max:100'],
        ]);

        $isAr = app()->getLocale() === 'ar';
        $currentAddress = $order->shipping_address ?? [];
        $updatedAddress = array_merge(is_array($currentAddress) ? $currentAddress : [], $validated, [
            'full_name' => $validated['recipient_name'],
            'street_address' => $validated['address_line1'],
            'district' => $validated['address_line2'] ?? ($currentAddress['district'] ?? ''),
        ]);

        $order->update([
            'shipping_address' => $updatedAddress,
        ]);

        return back()->with('success', $isAr
            ? 'تم تحديث عنوان الشحن للطلب بنجاح.'
            : 'Order shipping address has been updated successfully.');
    }
}
