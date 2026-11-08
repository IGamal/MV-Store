<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CustomerOrderController extends Controller
{
    /**
     * Display a listing of customer's orders.
     */
    public function index(Request $request): Response
    {
        $orders = Order::where('user_id', $request->user()->id)
            ->with([
                'items' => fn ($q) => $q->with([
                    'product:id,name,slug,thumbnail',
                    'store:id,name,slug,logo',
                ]),
                'returnRequests:id,order_id,return_number,status,refund_amount',
            ])
            ->latest()
            ->paginate(10)
            ->through(function (Order $order) {
                $order->is_eligible_for_return = $order->isEligibleForReturn();
                $order->has_return_request = $order->hasReturnRequest();
                $order->return_days_remaining = $order->returnDaysRemaining();
                $order->delivery_date_formatted = $order->delivery_date?->toISOString();
                return $order;
            })
            ->withQueryString();

        return Inertia::render('customer/orders/index', [
            'orders' => $orders,
        ]);
    }

    /**
     * Display details for a specific order.
     */
    public function show(Request $request, string $orderNumber): Response
    {
        $order = Order::where('user_id', $request->user()->id)
            ->where('order_number', $orderNumber)
            ->with([
                'items' => fn ($q) => $q->with([
                    'product:id,name,slug,thumbnail',
                    'store:id,name,slug,logo',
                ]),
                'returnRequests' => fn ($q) => $q->with([
                    'items.orderItem.product:id,name,slug,thumbnail',
                ]),
                'disputes' => fn ($q) => $q->with('store:id,name,slug')->latest(),
            ])
            ->firstOrFail();

        $order->is_eligible_for_return = $order->isEligibleForReturn();
        $order->has_return_request = $order->hasReturnRequest();
        $order->return_days_remaining = $order->returnDaysRemaining();
        $order->delivery_date_formatted = $order->delivery_date?->toISOString();

        return Inertia::render('customer/orders/show', [
            'order' => $order,
        ]);
    }
}
