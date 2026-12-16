<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'order_id',
        'store_id',
        'product_id',
        'product_name',
        'price',
        'quantity',
        'vendor_commission_rate',
        'vendor_earning',
        'fulfillment_status',
    ];

    protected function casts(): array
    {
        return [
            'product_name' => 'array',
            'price' => 'decimal:2',
            'quantity' => 'integer',
            'vendor_commission_rate' => 'decimal:2',
            'vendor_earning' => 'decimal:2',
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

    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Store::class, 'store_id');
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function returnItems(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(ReturnItem::class);
    }

    /**
     * Get returned quantity across non-cancelled return requests.
     */
    public function getReturnedQuantityAttribute(): int
    {
        return (int) $this->returnItems()
            ->whereHas('returnRequest', function ($q) {
                $q->whereNotIn('status', [ReturnRequest::STATUS_CANCELLED, ReturnRequest::STATUS_REJECTED]);
            })
            ->sum('quantity');
    }

    /**
     * Get returnable quantity remaining for this item.
     */
    public function getReturnableQuantityAttribute(): int
    {
        return max(0, $this->quantity - $this->returned_quantity);
    }
}
