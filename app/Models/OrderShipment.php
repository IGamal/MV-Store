<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderShipment extends Model
{
    use HasFactory;

    protected $fillable = [
        'order_id',
        'store_id',
        'order_item_id',
        'carrier',
        'carrier_service',
        'tracking_number',
        'awb_number',
        'barcode',
        'status',
        'weight_kg',
        'dimensions',
        'sender_address',
        'recipient_address',
        'tracking_history',
        'estimated_delivery_at',
        'shipped_at',
        'delivered_at',
    ];

    protected function casts(): array
    {
        return [
            'weight_kg' => 'decimal:2',
            'dimensions' => 'array',
            'sender_address' => 'array',
            'recipient_address' => 'array',
            'tracking_history' => 'array',
            'estimated_delivery_at' => 'datetime',
            'shipped_at' => 'datetime',
            'delivered_at' => 'datetime',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function orderItem(): BelongsTo
    {
        return $this->belongsTo(OrderItem::class);
    }

    public function addTrackingMilestone(string $status, string $description, ?string $location = null): void
    {
        $history = $this->tracking_history ?? [];
        $history[] = [
            'status' => $status,
            'description' => $description,
            'location' => $location ?? 'Sorting Facility',
            'timestamp' => now()->toIso8601String(),
        ];

        $updates = [
            'status' => $status,
            'tracking_history' => $history,
        ];

        if ($status === 'delivered') {
            $updates['delivered_at'] = now();
        } elseif ($status === 'in_transit' && ! $this->shipped_at) {
            $updates['shipped_at'] = now();
        }

        $this->update($updates);
    }
}
