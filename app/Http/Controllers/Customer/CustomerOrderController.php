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
            ])
            ->latest()
            ->paginate(10)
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
            ])
            ->firstOrFail();

        return Inertia::render('customer/orders/show', [
            'order' => $order,
        ]);
    }
}
