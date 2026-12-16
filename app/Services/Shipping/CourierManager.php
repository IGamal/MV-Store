<?php

namespace App\Services\Shipping;

use App\Events\OrderStatusUpdated;
use App\Models\Order;
use App\Models\OrderShipment;
use App\Models\Store;
use Illuminate\Support\Str;

class CourierManager
{
    /**
     * Supported logistics carriers.
     */
    public const CARRIERS = [
        'aramex' => [
            'name' => 'Aramex Express',
            'prefix' => 'ARMX',
            'default_service' => 'Express Priority',
            'color' => '#E31B23',
        ],
        'dhl' => [
            'name' => 'DHL Express',
            'prefix' => 'DHL',
            'default_service' => 'Worldwide Express',
            'color' => '#FFCC00',
        ],
        'fedex' => [
            'name' => 'FedEx Express',
            'prefix' => 'FDX',
            'default_service' => 'International Priority',
            'color' => '#4D148C',
        ],
        'smsa' => [
            'name' => 'SMSA Express',
            'prefix' => 'SMSA',
            'default_service' => 'Domestic First',
            'color' => '#F47920',
        ],
    ];

    /**
     * Create a new shipment and generate an AWB with the carrier.
     */
    public function createShipment(Order $order, Store $store, array $data = []): OrderShipment
    {
        $carrierKey = strtolower($data['carrier'] ?? 'aramex');
        if (! isset(self::CARRIERS[$carrierKey])) {
            $carrierKey = 'aramex';
        }

        $carrierInfo = self::CARRIERS[$carrierKey];
        $trackingNumber = $carrierInfo['prefix'] . '-' . strtoupper(Str::random(4)) . rand(100000, 999999);
        $awbNumber = 'AWB-' . strtoupper(Str::random(10));
        $barcode = 'BC' . rand(100000000000, 999999999999);

        $weightKg = (float) ($data['weight_kg'] ?? 1.50);
        $carrierService = $data['carrier_service'] ?? $carrierInfo['default_service'];

        $senderAddress = [
            'name' => $store->name['en'] ?? (is_array($store->name) ? ($store->name['ar'] ?? 'Store Vendor') : (string) $store->name),
            'name_ar' => is_array($store->name) ? ($store->name['ar'] ?? $store->name['en'] ?? 'المتجر') : (string) $store->name,
            'address' => $store->address ?? 'King Fahd Road, Commercial District',
            'city' => 'Riyadh',
            'country' => 'Saudi Arabia',
            'phone' => $store->phone ?? '+966500000001',
            'email' => $store->email ?? 'shipping@mv-store.com',
        ];

        $rawRecipient = is_array($order->shipping_address) ? $order->shipping_address : [];
        $recipientAddress = array_merge([
            'name' => $rawRecipient['name'] ?? $rawRecipient['full_name'] ?? $rawRecipient['recipient_name'] ?? $order->user?->name ?? 'Valued Customer',
            'full_name' => $rawRecipient['full_name'] ?? $rawRecipient['name'] ?? $rawRecipient['recipient_name'] ?? $order->user?->name ?? 'Valued Customer',
            'address' => $rawRecipient['address'] ?? $rawRecipient['street_address'] ?? $rawRecipient['address_line1'] ?? 'Customer Address',
            'street_address' => $rawRecipient['street_address'] ?? $rawRecipient['address'] ?? $rawRecipient['address_line1'] ?? 'Customer Address',
            'city' => $rawRecipient['city'] ?? 'Jeddah',
            'postal_code' => $rawRecipient['postal_code'] ?? '',
            'country' => $rawRecipient['country'] ?? 'Saudi Arabia',
            'phone' => $rawRecipient['phone'] ?? $order->user?->phone ?? '+966500000003',
        ], $rawRecipient);
        // Ensure canonical display keys exist even if raw array had only full_name / street_address
        $recipientAddress['name'] = $recipientAddress['name'] ?: $recipientAddress['full_name'];
        $recipientAddress['address'] = $recipientAddress['address'] ?: $recipientAddress['street_address'];

        $shipment = OrderShipment::create([
            'order_id' => $order->id,
            'store_id' => $store->id,
            'order_item_id' => $data['order_item_id'] ?? null,
            'carrier' => $carrierKey,
            'carrier_service' => $carrierService,
            'tracking_number' => $trackingNumber,
            'awb_number' => $awbNumber,
            'barcode' => $barcode,
            'status' => 'label_created',
            'weight_kg' => $weightKg,
            'dimensions' => $data['dimensions'] ?? ['length' => 25, 'width' => 15, 'height' => 10],
            'sender_address' => $senderAddress,
            'recipient_address' => $recipientAddress,
            'tracking_history' => [
                [
                    'status' => 'label_created',
                    'description' => "Shipping label and electronic AWB created with {$carrierInfo['name']}",
                    'location' => 'Origin Hub',
                    'timestamp' => now()->toIso8601String(),
                ],
            ],
            'estimated_delivery_at' => now()->addDays(3),
            'shipped_at' => now(),
        ]);

        // Sync order items belonging to this store to 'shipped'
        $items = $order->items()->where('store_id', $store->id)->get();
        foreach ($items as $item) {
            $item->update(['fulfillment_status' => 'shipped']);
            OrderStatusUpdated::dispatch($order, 'shipped', $item, $store);
        }

        // Check if ALL active items in the order across all vendors are now shipped (or delivered)
        $nonShippedCount = $order->items()
            ->whereNotIn('fulfillment_status', ['shipped', 'delivered', 'cancelled', 'refunded'])
            ->count();

        // Sync to parent order: mark 'shipped' only if ALL active items are shipped, otherwise remain 'processing'
        $order->update([
            'shipping_carrier' => $carrierInfo['name'],
            'tracking_number' => $trackingNumber,
            'status' => ($nonShippedCount === 0) ? 'shipped' : 'processing',
        ]);

        return $shipment;
    }

    /**
     * Advance the shipment tracking status.
     */
    public function advanceStatus(OrderShipment $shipment, string $newStatus, ?string $customNote = null): OrderShipment
    {
        $statusDescriptions = [
            'label_created' => 'Electronic shipping label printed and awaiting pickup',
            'picked_up' => 'Courier has collected the parcel from seller warehouse',
            'in_transit' => 'Parcel departed sorting center, in transit to destination hub',
            'out_for_delivery' => 'Courier is currently out for final doorstep delivery',
            'delivered' => 'Package signed and successfully delivered to recipient',
            'failed_attempt' => 'Delivery attempt rescheduled, recipient unavailable',
            'cancelled' => 'Shipment cancelled by vendor',
        ];

        $desc = $customNote ?? ($statusDescriptions[$newStatus] ?? 'Shipment status updated');
        $shipment->addTrackingMilestone($newStatus, $desc, 'Regional Hub');

        // If delivered, mark items & order delivered
        if ($newStatus === 'delivered') {
            $order = $shipment->order;
            if ($shipment->order_item_id) {
                $shipment->orderItem?->update(['fulfillment_status' => 'delivered']);
            } else {
                $order->items()->where('store_id', $shipment->store_id)->update(['fulfillment_status' => 'delivered']);
            }

            $nonDelivered = $order->items()
                ->whereNotIn('fulfillment_status', ['delivered', 'cancelled', 'refunded'])
                ->count();

            if ($nonDelivered === 0) {
                $order->update([
                    'status' => 'delivered',
                    'delivered_at' => now(),
                ]);
            }
        }

        return $shipment->fresh();
    }
}
