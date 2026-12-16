<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\OrderShipment;
use App\Services\Shipping\CourierManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ShippingWebhookController extends Controller
{
    /**
     * Handle incoming courier tracking webhooks (Aramex, DHL, FedEx, SMSA).
     */
    public function handle(Request $request, string $carrier): JsonResponse
    {
        $validated = $request->validate([
            'tracking_number' => ['required', 'string'],
            'status' => ['required', 'string', 'in:label_created,picked_up,in_transit,out_for_delivery,delivered,failed_attempt,cancelled'],
            'description' => ['nullable', 'string'],
            'location' => ['nullable', 'string'],
        ]);

        $shipment = OrderShipment::where('tracking_number', $validated['tracking_number'])
            ->orWhere('awb_number', $validated['tracking_number'])
            ->first();

        if (! $shipment) {
            return response()->json(['error' => 'Shipment not found'], 404);
        }

        $courierManager = app(CourierManager::class);
        $courierManager->advanceStatus($shipment, $validated['status'], $validated['description'] ?? null);

        return response()->json([
            'success' => true,
            'message' => "Shipment {$shipment->tracking_number} updated to {$validated['status']}",
            'current_status' => $shipment->status,
        ]);
    }
}
