<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class InvoiceController extends Controller
{
    /**
     * Render a clean, printable bilingual invoice with QR verification.
     */
    public function show(Request $request, string $orderNumber): Response
    {
        $user = $request->user();
        abort_unless($user, 403);

        $query = Order::with([
            'user:id,name,email,phone',
            'items.store:id,name,slug,email,phone,address',
            'items.product:id,name,slug,sku',
        ])->where('order_number', $orderNumber);

        if (! $user->isAdmin() && ! $user->isCustomerService()) {
            $query->where('user_id', $user->id);
        }

        $order = $query->firstOrFail();

        // Verification token / URL for the invoice
        $verificationUrl = url("/orders/{$order->order_number}/invoice");

        return Inertia::render('storefront/invoice', [
            'order' => $order,
            'verificationUrl' => $verificationUrl,
        ]);
    }

    /**
     * Render a vendor packing slip for physical shipment preparation.
     */
    public function vendorPackingSlip(Request $request, string $orderNumber): Response
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        $order = Order::with([
            'user:id,name,email,phone',
            'items' => fn ($q) => $q->whereIn('store_id', $storeIds)->with('product:id,name,slug,sku', 'store:id,name,address,phone'),
        ])
        ->where('order_number', $orderNumber)
        ->whereHas('items', fn ($q) => $q->whereIn('store_id', $storeIds))
        ->firstOrFail();

        return Inertia::render('vendor/orders/packing-slip', [
            'order' => $order,
        ]);
    }
}
