<?php

namespace App\Http\Controllers\Vendor;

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
            'status' => 'required|in:processing,shipped,delivered,cancelled',
        ]);

        $orderItem->update([
            'fulfillment_status' => $validated['status'],
        ]);

        $messages = [
            'processing' => 'Order item accepted and marked as processing.',
            'shipped' => 'Order item marked as shipped.',
            'delivered' => 'Order item marked as delivered.',
            'cancelled' => 'Order item declined / cancelled.',
        ];

        return redirect()->back()->with('status', $messages[$validated['status']]);
    }
}
