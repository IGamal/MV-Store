<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Inertia\Inertia;
use Inertia\Response;

class AdminOrderController extends Controller
{
    public function index(): Response
    {
        $orders = Order::with(['user:id,name,email,phone', 'items.store:id,name', 'items.product:id,name'])
            ->latest()
            ->get();

        return Inertia::render('admin/orders/index', [
            'orders' => $orders,
        ]);
    }
}
