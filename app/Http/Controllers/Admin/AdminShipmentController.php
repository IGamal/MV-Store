<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\OrderShipment;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminShipmentController extends Controller
{
    public function index(Request $request): Response
    {
        $shipments = OrderShipment::with(['order:id,order_number,status', 'store:id,name,slug'])
            ->latest()
            ->paginate(20);

        $all = OrderShipment::all();

        return Inertia::render('admin/shipments/index', [
            'shipments' => $shipments,
            'metrics' => [
                'total_shipments' => $all->count(),
                'in_transit' => $all->where('status', 'in_transit')->count(),
                'delivered' => $all->where('status', 'delivered')->count(),
                'carrier_distribution' => $all->groupBy('carrier')->map->count(),
            ],
        ]);
    }
}
