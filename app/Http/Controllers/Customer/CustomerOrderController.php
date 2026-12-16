<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\StripePaymentService;
use Illuminate\Http\RedirectResponse;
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
        $status = $request->query('status');
        $allowedStatuses = ['pending', 'processing', 'shipped', 'delivered', 'completed', 'cancelled', 'declined'];

        $query = Order::where('user_id', $request->user()->id)
            ->with([
                'items' => fn ($q) => $q->with([
                    'product' => fn ($pq) => $pq->with('images:id,product_id,image_path,is_primary'),
                    'store:id,name,slug,logo',
                ]),
                'returnRequests:id,order_id,return_number,status,refund_amount',
            ])
            ->latest();

        if ($status && in_array($status, $allowedStatuses, true)) {
            $query->where('status', $status);
        }

        $orders = $query->paginate(10)
            ->through(function (Order $order) {
                $order->is_eligible_for_return = $order->isEligibleForReturn();
                $order->has_return_request = $order->hasReturnRequest();
                $order->return_days_remaining = $order->returnDaysRemaining();
                $order->delivery_date_formatted = $order->delivery_date?->toISOString();
                $order->tracking_number = $order->tracking_number;
                $order->shipping_carrier = $order->shipping_carrier;
                return $order;
            })
            ->withQueryString();

        return Inertia::render('customer/orders/index', [
            'orders' => $orders,
            'activeStatus' => in_array($status, $allowedStatuses, true) ? $status : 'all',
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
                    'product' => fn ($pq) => $pq->with('images:id,product_id,image_path,is_primary'),
                    'store:id,name,slug,logo',
                ]),
                'returnRequests' => fn ($q) => $q->with([
                    'items.orderItem.product' => fn ($pq) => $pq->with('images:id,product_id,image_path,is_primary'),
                ]),
                'disputes' => fn ($q) => $q->with('store:id,name,slug')->latest(),
                'shipments' => fn ($q) => $q->latest(),
            ])
            ->firstOrFail();

        $order->is_eligible_for_return = $order->isEligibleForReturn();
        $order->has_return_request = $order->hasReturnRequest();
        $order->return_days_remaining = $order->returnDaysRemaining();
        $order->delivery_date_formatted = $order->delivery_date?->toISOString();
        $order->tracking_number = $order->tracking_number;
        $order->shipping_carrier = $order->shipping_carrier;
        $order->tracking_milestones = $order->tracking_milestones;

        return Inertia::render('customer/orders/show', [
            'order' => $order,
        ]);
    }

    /**
     * Retry or complete online payment for an unpaid order via Stripe.
     */
    public function pay(Request $request, string $orderNumber, StripePaymentService $stripeService)
    {
        $order = Order::where('user_id', $request->user()->id)
            ->where('order_number', $orderNumber)
            ->firstOrFail();

        if ($order->payment_status === 'paid') {
            return back()->with('info', 'This order is already paid.');
        }

        if (!$stripeService->isConfigured()) {
            return back()->with('error', 'Stripe payment is not yet configured. Please set your STRIPE_KEY and STRIPE_SECRET in .env.');
        }

        try {
            $session = $stripeService->createOrderCheckoutSession($request->user(), [$order], $order->currency ?: 'USD');
            return Inertia::location($session->url);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Stripe Order Pay Error: ' . $e->getMessage());
            return back()->with('error', 'Failed to connect to Stripe: ' . $e->getMessage());
        }
    }
}
