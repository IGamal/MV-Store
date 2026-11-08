<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ReturnRequest;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminReturnController extends Controller
{
    /**
     * Display a listing of all customer return requests across all stores.
     */
    public function index(Request $request): Response
    {
        $status = $request->query('status', 'all');

        $query = ReturnRequest::with([
            'user:id,name,email,phone',
            'store:id,name,slug',
            'order:id,order_number,status,currency,total,created_at',
            'items.orderItem.product:id,name,slug,thumbnail,sku',
        ]);

        if ($status !== 'all' && in_array($status, [
            ReturnRequest::STATUS_PENDING,
            ReturnRequest::STATUS_APPROVED,
            ReturnRequest::STATUS_REJECTED,
            ReturnRequest::STATUS_IN_TRANSIT,
            ReturnRequest::STATUS_RECEIVED,
            ReturnRequest::STATUS_COMPLETED,
            ReturnRequest::STATUS_CANCELLED,
        ])) {
            $query->where('status', $status);
        }

        $returns = $query->latest('requested_at')->get();

        return Inertia::render('admin/returns/index', [
            'returns' => $returns,
            'filters' => [
                'status' => $status,
            ],
        ]);
    }

    /**
     * Display full details of a specific return request.
     */
    public function show(string $returnNumber): Response
    {
        $returnRequest = ReturnRequest::with([
            'user:id,name,email,phone',
            'store:id,name,slug,email,phone',
            'order:id,order_number,status,currency,subtotal,shipping_fee,discount,total,created_at,shipping_address',
            'items.orderItem.product:id,name,slug,thumbnail,sku,price',
        ])
        ->where('return_number', $returnNumber)
        ->firstOrFail();

        return Inertia::render('admin/returns/show', [
            'returnRequest' => $returnRequest,
        ]);
    }
}
