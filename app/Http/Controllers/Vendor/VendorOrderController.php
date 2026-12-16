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
            'shipments' => fn ($q) => $q->whereIn('store_id', $storeIds)->latest(),
        ])
        ->where('order_number', $orderNumber)
        ->whereHas('items', fn ($q) => $q->whereIn('store_id', $storeIds))
        ->firstOrFail();

        return Inertia::render('vendor/orders/show', [
            'order' => $order,
            'shipments' => $order->shipments,
            'carriers' => \App\Services\Shipping\CourierManager::CARRIERS,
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
            $nonShipped = $order->items()
                ->whereNotIn('fulfillment_status', ['shipped', 'delivered', 'cancelled', 'refunded'])
                ->count();
            if ($nonShipped === 0) {
                $order->update(['status' => 'shipped']);
            } elseif ($order->status === 'pending') {
                $order->update(['status' => 'processing']);
            }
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

    /**
     * Mark all items in an order belonging to the vendor as delivered.
     */
    public function deliverAll(Request $request, Order $order): RedirectResponse
    {
        $isAr = app()->getLocale() === 'ar';
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        $ownsItems = $order->items()->whereIn('store_id', $storeIds)->exists();
        if (! $ownsItems) {
            abort(403, 'Unauthorized order action.');
        }

        $items = $order->items()
            ->whereIn('store_id', $storeIds)
            ->whereNotIn('fulfillment_status', ['delivered', 'cancelled', 'refunded'])
            ->get();

        foreach ($items as $item) {
            $item->update(['fulfillment_status' => 'delivered']);
            OrderStatusUpdated::dispatch($order, 'delivered', $item, $item->store);
        }

        $nonDelivered = $order->items()
            ->whereNotIn('fulfillment_status', ['delivered', 'cancelled', 'refunded'])
            ->count();

        if ($nonDelivered === 0) {
            $order->update([
                'status' => 'delivered',
                'delivered_at' => now(),
            ]);
        }

        return redirect()->back()->with('status', $isAr
            ? 'تم تحديد جميع منتجات متجرك في هذا الطلب كمُسلّمة.'
            : 'All store order items have been marked as delivered.');
    }

    /**
     * Accept all pending items in an order belonging to the vendor.
     */
    public function acceptAll(Request $request, Order $order): RedirectResponse
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        $items = $order->items()
            ->whereIn('store_id', $storeIds)
            ->where('fulfillment_status', 'pending')
            ->get();

        if ($items->isEmpty()) {
            return redirect()->back();
        }

        foreach ($items as $item) {
            $item->update(['fulfillment_status' => 'processing']);
            OrderStatusUpdated::dispatch($order, 'processing', $item, $item->store);
        }

        if ($order->status === 'pending') {
            $order->update(['status' => 'processing']);
        }

        return redirect()->back()->with('status', 'All store order items have been accepted and marked as processing.');
    }

    /**
     * Automatically generate an AWB and courier shipping label.
     */
    public function generateShippingLabel(Request $request, string $orderNumber): RedirectResponse
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        $order = Order::where('order_number', $orderNumber)
            ->whereHas('items', fn ($q) => $q->whereIn('store_id', $storeIds))
            ->firstOrFail();

        // Guard: Order items must be accepted before generating shipping waybill
        $hasAcceptedItems = $order->items()
            ->whereIn('store_id', $storeIds)
            ->whereIn('fulfillment_status', ['processing', 'shipped', 'delivered'])
            ->exists();

        if (! $hasAcceptedItems) {
            return redirect()->back()->withErrors([
                'carrier' => 'You must accept the order items before generating courier waybills and shipping labels.',
            ]);
        }

        if (in_array($order->status, ['cancelled', 'declined'], true)) {
            return redirect()->back()->withErrors([
                'carrier' => 'Cannot generate courier waybill for a cancelled or declined order.',
            ]);
        }

        $validated = $request->validate([
            'carrier' => ['required', 'string', 'in:aramex,dhl,fedex,smsa'],
            'weight_kg' => ['nullable', 'numeric', 'min:0.1', 'max:100'],
            'carrier_service' => ['nullable', 'string', 'max:100'],
            'store_id' => ['nullable', 'integer', 'in:' . implode(',', $storeIds)],
        ]);

        $storeId = $validated['store_id'] ?? $order->items()->whereIn('store_id', $storeIds)->first()?->store_id;
        $store = \App\Models\Store::findOrFail($storeId);

        // Guard: Prevent duplicate shipping waybills for the same store on this order
        $existingShipment = \App\Models\OrderShipment::where('order_id', $order->id)
            ->where('store_id', $store->id)
            ->where('status', '!=', 'cancelled')
            ->first();

        if ($existingShipment) {
            return redirect()->back()->withErrors([
                'carrier' => "A courier waybill (#{$existingShipment->tracking_number}) has already been generated for this store on this order.",
            ]);
        }

        $courierManager = app(\App\Services\Shipping\CourierManager::class);
        $shipment = $courierManager->createShipment($order, $store, $validated);

        return redirect()->back()->with('status', "Shipping Waybill generated successfully! Tracking #{$shipment->tracking_number} with {$shipment->carrier}.");
    }

    /**
     * Show printable shipping label HTML.
     */
    public function showShippingLabel(Request $request, string $orderNumber, \App\Models\OrderShipment $shipment)
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        if (! in_array((int) $shipment->store_id, $storeIds, true)) {
            abort(403);
        }

        $order = $shipment->order;
        if (! $order || $order->order_number !== $orderNumber) {
            abort(404);
        }

        return view('shipping.label', [
            'shipment' => $shipment,
            'order' => $order,
            'store' => $shipment->store,
        ]);
    }

    /**
     * Simulate live carrier tracking progression (Webhook / Courier simulator).
     */
    public function simulateShippingProgress(Request $request, \App\Models\OrderShipment $shipment): RedirectResponse
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        if (! in_array((int) $shipment->store_id, $storeIds, true)) {
            abort(403);
        }

        $validated = $request->validate([
            'status' => ['required', 'string', 'in:picked_up,in_transit,out_for_delivery,delivered'],
        ]);

        $courierManager = app(\App\Services\Shipping\CourierManager::class);
        $courierManager->advanceStatus($shipment, $validated['status']);

        return redirect()->back()->with('status', "Shipment status updated to {$validated['status']}.");
    }
}
