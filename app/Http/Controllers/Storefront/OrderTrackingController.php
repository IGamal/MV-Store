<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderShipment;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class OrderTrackingController extends Controller
{
    /**
     * Display live tracking details for a tracking number.
     */
    public function show(Request $request, ?string $trackingNumber = null): Response
    {
        $searchNumber = $trackingNumber ?? $request->query('number');

        $shipment = null;
        if ($searchNumber) {
            $shipment = OrderShipment::with(['order:id,order_number,status,total,created_at', 'store:id,name,slug,logo'])
                ->where('tracking_number', trim($searchNumber))
                ->orWhere('awb_number', trim($searchNumber))
                ->first();

            // If not found in shipments, check order directly
            if (! $shipment) {
                $order = Order::with(['items.product:id,name,slug,thumbnail', 'shipments'])
                    ->where('tracking_number', trim($searchNumber))
                    ->orWhere('order_number', trim($searchNumber))
                    ->first();

                if ($order) {
                    $shipment = $order->shipments()->latest()->first();
                }
            }
        }

        return Inertia::render('storefront/track', [
            'trackingNumber' => $searchNumber,
            'shipment' => $shipment,
        ]);
    }
}
