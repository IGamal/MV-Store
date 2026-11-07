<?php

namespace App\Http\Controllers\Vendor;

use App\Events\OrderStatusUpdated;
use App\Http\Controllers\Controller;
use App\Models\OrderItem;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class VendorOrderController extends Controller
{
    public function index(Request $request): Response
    {
        $store = $request->user()->store;

        $orderItems = OrderItem::where('store_id', $store->id)
            ->with(['order.user:id,name,email,phone', 'product:id,name,price,sku'])
            ->latest()
            ->get();

        return Inertia::render('vendor/orders/index', [
            'orderItems' => $orderItems,
            'store' => $store,
        ]);
    }

    public function updateStatus(Request $request, OrderItem $orderItem): RedirectResponse
    {
        $store = $request->user()->store;

        if ($orderItem->store_id !== $store->id) {
            abort(403);
        }

        $validated = $request->validate([
            'status' => 'required|in:processing,shipped,delivered,cancelled,declined',
        ]);

        $status = $validated['status'];
        $fulfillmentStatus = ($status === 'declined') ? 'cancelled' : $status;

        $orderItem->update([
            'fulfillment_status' => $fulfillmentStatus,
        ]);

        $order = $orderItem->order;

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
