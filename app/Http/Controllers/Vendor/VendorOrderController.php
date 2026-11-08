<?php

namespace App\Http\Controllers\Vendor;

use App\Events\OrderStatusUpdated;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class VendorOrderController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id');

        $orderItems = OrderItem::whereIn('store_id', $storeIds)
            ->with(['order.user:id,name,email,phone', 'product:id,name,slug,price,sku', 'store:id,name,slug'])
            ->latest()
            ->get();

        return Inertia::render('vendor/orders/index', [
            'orderItems' => $orderItems,
            'stores' => $user->stores()->get(['id', 'name', 'slug']),
            'store' => $user->store,
        ]);
    }

    public function show(Request $request, string $orderNumber): Response
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        $order = Order::with([
            'user:id,name,email,phone',
            'items' => fn ($q) => $q->whereIn('store_id', $storeIds)->with(['product:id,name,slug,sku,price,thumbnail', 'store:id,name,slug']),
            'returnRequests' => fn ($q) => $q->whereIn('store_id', $storeIds)->with('items.orderItem.product:id,name,slug'),
        ])
        ->where('order_number', $orderNumber)
        ->whereHas('items', fn ($q) => $q->whereIn('store_id', $storeIds))
        ->firstOrFail();

        return Inertia::render('vendor/orders/show', [
            'order' => $order,
        ]);
    }

    public function updateStatus(Request $request, OrderItem $orderItem): RedirectResponse
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        if (! in_array((int) $orderItem->store_id, $storeIds, true)) {
            abort(403);
        }

        $validated = $request->validate([
            'status' => 'required|in:processing,shipped,delivered,cancelled,declined',
        ]);

        $status = $validated['status'];
        $fulfillmentStatus = ($status === 'declined') ? 'cancelled' : $status;

        // Idempotency guard: prevent duplicate processing and duplicate email notifications
        if ($orderItem->fulfillment_status === $fulfillmentStatus) {
            return redirect()->back();
        }

        $orderItem->update([
            'fulfillment_status' => $fulfillmentStatus,
        ]);

        $order = $orderItem->order;
        $store = $orderItem->store;

        // Sync parent order status
        if ($status === 'shipped') {
            $order->update(['status' => 'shipped']);
        } elseif ($status === 'delivered') {
            $nonDelivered = $order->items()
                ->whereNotIn('fulfillment_status', ['delivered', 'cancelled', 'refunded'])
                ->count();
            if ($nonDelivered === 0) {
                $order->update([
                    'status' => 'delivered',
                    'delivered_at' => now(),
                ]);
            }
        } elseif ($status === 'processing' && $order->status === 'pending') {
            $order->update(['status' => 'processing']);
        } elseif (in_array($status, ['cancelled', 'declined'])) {
            $allCancelled = $order->items()->whereNotIn('fulfillment_status', ['cancelled', 'refunded'])->count() === 0;
            if ($allCancelled) {
                $order->update(['status' => 'declined']);
            }
        }

        // Fire event to notify user via email of the order status
        OrderStatusUpdated::dispatch($order, $status, $orderItem, $store);

        $messages = [
            'processing' => 'Order item accepted and marked as processing.',
            'shipped' => 'Order item marked as shipped. Customer notified via email.',
            'delivered' => 'Order item marked as delivered.',
            'cancelled' => 'Order item declined / cancelled. Customer notified via email.',
            'declined' => 'Order item declined. Customer notified via email.',
        ];

        return redirect()->back()->with('status', $messages[$status] ?? 'Order status updated.');
    }

    public function accept(Request $request, OrderItem $orderItem): RedirectResponse
    {
        $request->merge(['status' => 'processing']);

        return $this->updateStatus($request, $orderItem);
    }

    public function decline(Request $request, OrderItem $orderItem): RedirectResponse
    {
        $request->merge(['status' => 'declined']);

        return $this->updateStatus($request, $orderItem);
    }

    public function ship(Request $request, OrderItem $orderItem): RedirectResponse
    {
        $request->merge(['status' => 'shipped']);

        return $this->updateStatus($request, $orderItem);
    }

    public function deliver(Request $request, OrderItem $orderItem): RedirectResponse
    {
        $request->merge(['status' => 'delivered']);

        return $this->updateStatus($request, $orderItem);
    }
}
