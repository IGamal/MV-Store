<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Inertia\Inertia;
use Inertia\Response;

class AdminOrderController extends Controller
{
    /**
     * Display a listing of all customer orders.
     */
    public function index(): Response
    {
        $orders = Order::with([
            'user:id,name,email,phone',
            'items.store:id,user_id,name,slug',
            'items.store.user:id,name,email,phone',
            'items.product:id,name,slug',
        ])
        ->latest()
        ->get();

        return Inertia::render('admin/orders/index', [
            'orders' => $orders,
        ]);
    }

    /**
     * Display full details of a specific order.
     */
    public function show(string $orderNumber): Response
    {
        $order = Order::with([
            'user:id,name,email,phone',
            'items.store:id,user_id,name,slug',
            'items.store.user:id,name,email,phone',
            'items.product:id,name,slug,sku,price,thumbnail',
            'returnRequests.items.orderItem.product:id,name,slug',
            'disputes.store:id,name,slug',
        ])
        ->where('order_number', $orderNumber)
        ->firstOrFail();

        return Inertia::render('admin/orders/show', [
            'order' => $order,
        ]);
    }
}
