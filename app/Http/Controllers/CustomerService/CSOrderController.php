<?php

namespace App\Http\Controllers\CustomerService;

use App\Http\Controllers\Controller;
use App\Models\Order;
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
        $search = $request->query('q');
        $status = $request->query('status', 'all');

        $query = Order::with([
            'user:id,name,email,phone',
            'items.product:id,name,price,slug',
            'items.vendor:id,name',
            'supportChats:id,order_id,status,subject,priority',
        ]);

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('order_number', 'like', "%{$search}%")
                    ->orWhereHas('user', function ($uq) use ($search) {
                        $uq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%")
                            ->orWhere('phone', 'like', "%{$search}%");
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
            'items.vendor:id,name,email',
            'supportChats.messages' => fn ($q) => $q->latest()->take(3),
            'returnRequests.items.orderItem.product:id,name,price,slug',
        ])
        ->where('order_number', $orderNumber)
        ->firstOrFail();

        return Inertia::render('cs/orders/show', [
            'order' => $order,
        ]);
    }
}
