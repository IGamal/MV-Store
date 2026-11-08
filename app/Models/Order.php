<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'order_number',
        'status',
        'delivered_at',
        'currency',
        'subtotal',
        'tax',
        'shipping_fee',
        'discount',
        'wallet_balance_applied',
        'total',
        'payment_method',
        'payment_status',
        'shipping_address',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'shipping_address' => 'array',
            'delivered_at' => 'datetime',
            'subtotal' => 'decimal:2',
            'tax' => 'decimal:2',
            'shipping_fee' => 'decimal:2',
            'discount' => 'decimal:2',
            'wallet_balance_applied' => 'decimal:2',
            'total' => 'decimal:2',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function supportChats(): HasMany
    {
        return $this->hasMany(SupportChat::class);
    }

    public function returnRequests(): HasMany
    {
        return $this->hasMany(ReturnRequest::class);
    }

    public function disputes(): HasMany
    {
        return $this->hasMany(OrderDispute::class);
    }

    /**
     * Get the delivery date (or updated_at if status is delivered without explicit delivered_at).
     */
    public function getDeliveryDateAttribute()
    {
        if ($this->delivered_at) {
            return $this->delivered_at;
        }

        if ($this->status === 'delivered') {
            return $this->updated_at;
        }

        return null;
    }

    /**
     * Determine if order is delivered.
     */
    public function isDelivered(): bool
    {
        return $this->status === 'delivered';
    }

    /**
     * Check if this order already has any active or past return request.
     */
    public function hasReturnRequest(): bool
    {
        return $this->returnRequests()->whereNotIn('status', ['cancelled'])->exists();
    }

    /**
     * Check if the order is eligible for return:
     * Must be delivered and within 30 days of delivery date.
     */
    public function isEligibleForReturn(): bool
    {
        if (!$this->isDelivered()) {
            return false;
        }

        $deliveryDate = $this->delivery_date;
        if (!$deliveryDate) {
            return false;
        }

        return $deliveryDate->copy()->addDays(30)->isFuture();
    }

    /**
     * Calculate days remaining in 30-day return window.
     */
    public function returnDaysRemaining(): int
    {
        if (!$this->isDelivered()) {
            return 0;
        }

        $deliveryDate = $this->delivery_date;
        if (!$deliveryDate) {
            return 0;
        }

        $expiresAt = $deliveryDate->copy()->addDays(30);
        if ($expiresAt->isPast()) {
            return 0;
        }

        return max(0, (int) round(now()->diffInSeconds($expiresAt, false) / 86400));
    }
}
