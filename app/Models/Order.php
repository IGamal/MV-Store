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
        'tracking_number',
        'shipping_carrier',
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
        'stripe_session_id',
        'stripe_payment_intent_id',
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

    protected static function booted(): void
    {
        // Delete child return requests & disputes before SQL cascade so proof/evidence photos are cleaned up
        static::deleting(function (Order $order) {
            $order->returnRequests()->get()->each->delete();
            $order->disputes()->get()->each->delete();
        });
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
     * Get tracking number:
     * Returns real tracking number if set or present in related shipments.
     * Returns null if order is pending/processing and has not been dispatched yet.
     */
    public function getTrackingNumberAttribute($value): ?string
    {
        if (!empty($value)) {
            return $value;
        }

        if ($this->relationLoaded('shipments') && $this->shipments->isNotEmpty()) {
            return $this->shipments->first()->tracking_number;
        }

        // Only fallback for completed/delivered orders with legacy data without explicit tracking
        if (in_array($this->status, ['shipped', 'delivered', 'completed']) && !empty($this->order_number)) {
            return 'TRK-' . strtoupper(str_replace('ORD-', '', $this->order_number));
        }

        return null;
    }

    /**
     * Get shipping carrier name.
     * Returns null if order is pending/processing and has not been assigned to a courier yet.
     */
    public function getShippingCarrierAttribute($value): ?string
    {
        if (!empty($value)) {
            return $value;
        }

        if ($this->relationLoaded('shipments') && $this->shipments->isNotEmpty()) {
            $carrierKey = $this->shipments->first()->carrier;
            return \App\Services\Shipping\CourierManager::CARRIERS[$carrierKey]['name'] ?? ucfirst($carrierKey);
        }

        if (in_array($this->status, ['shipped', 'delivered', 'completed'])) {
            return 'SMSA Express / Regional Hub';
        }

        return null;
    }

    /**
     * Generate chronological tracking timeline milestones.
     */
    public function getTrackingMilestonesAttribute(): array
    {
        $isAr = app()->getLocale() === 'ar';
        $created = $this->created_at;
        $shipped = in_array($this->status, ['shipped', 'delivered', 'completed'])
            ? ($this->delivered_at ? $this->delivered_at->copy()->subHours(18) : ($this->updated_at ?? $created?->copy()->addHours(6)))
            : null;
        $delivered = $this->delivered_at ?? ($this->status === 'delivered' ? $this->updated_at : null);

        $hasDeliveredItems = $this->relationLoaded('items')
            ? $this->items->where('fulfillment_status', 'delivered')->isNotEmpty()
            : false;

        $isDelivered = in_array($this->status, ['delivered', 'completed']) || ($this->relationLoaded('items') && $this->items->isNotEmpty() && $this->items->whereNotIn('fulfillment_status', ['delivered', 'cancelled', 'refunded'])->isEmpty());

        $hasRealShipment = !empty($this->getRawOriginal('tracking_number'))
            || ($this->relationLoaded('shipments') && $this->shipments->isNotEmpty());

        $isShipped = ($isDelivered || in_array($this->status, ['shipped', 'delivered', 'completed']) || ($this->relationLoaded('items') && $this->items->whereIn('fulfillment_status', ['shipped', 'delivered'])->isNotEmpty())) && ($hasRealShipment || in_array($this->status, ['shipped', 'delivered', 'completed']));

        $isProcessing = $isShipped || in_array($this->status, ['processing']) || ($this->relationLoaded('items') && $this->items->whereIn('fulfillment_status', ['processing', 'shipped', 'delivered'])->isNotEmpty());

        $carrier = $this->shipping_carrier;
        $trackingNumber = $this->tracking_number;

        return [
            [
                'step' => 'pending',
                'title' => $isAr ? 'تم تقديم الطلب وتأمين الضمان المالي' : 'Order Placed & Escrow Secured',
                'description' => $isAr ? 'تم اعتماد الدفع وحفظ المبلغ بأمان تحت حماية الضمان.' : 'Payment authorized. Funds secured in Escrow protection.',
                'date' => $created ? $created->format('M d, Y • h:i A') : ($isAr ? 'قيد الانتظار' : 'Pending'),
                'completed' => true,
            ],
            [
                'step' => 'processing',
                'title' => $isAr ? 'تم قبول الطلب وتجهيزه' : 'Order Accepted & Packed',
                'description' => $isProcessing
                    ? ($isAr ? 'راجع التاجر عناصر الطلب وأصدر بوليصة التغليف وجهّز الشحنة.' : 'Merchant verified order lines, generated packing slip, and packaged goods.')
                    : ($isAr ? 'بانتظار موافقة التاجر وإعداد بوليصة التغليف.' : 'Awaiting merchant acceptance and packaging slip creation.'),
                'date' => $isProcessing ? ($created ? $created->copy()->addHours(4)->format('M d, Y • h:i A') : ($isAr ? 'قيد التجهيز' : 'In progress')) : null,
                'completed' => $isProcessing,
            ],
            [
                'step' => 'shipped',
                'title' => $isShipped
                    ? ($carrier ? ($isAr ? "تم الشحن عبر {$carrier}" : "Dispatched with {$carrier}") : ($isAr ? 'تم التسليم لشركة الشحن' : 'Dispatched with Courier'))
                    : ($isAr ? 'تسليم شركة الشحن وبوليصة التتبع' : 'Courier Dispatch & Waybill'),
                'description' => $isShipped
                    ? ($isAr
                        ? 'تم تسليم الطرد لشركة الشحن' . ($trackingNumber ? " برقم التتبع {$trackingNumber}." : '.') . ' الشحنة في طريقها إليك.'
                        : 'Package handed to courier' . ($trackingNumber ? " with tracking {$trackingNumber}." : '.') . ' In transit to destination hub.')
                    : ($isAr ? 'سيتم تعيين شركة الشحن وإصدار رمز التتبع المباشر فور شحن التاجر للطرد.' : 'Courier will be assigned and live tracking code generated once parcel is dispatched by vendor.'),
                'date' => $isShipped ? ($shipped ? $shipped->format('M d, Y • h:i A') : ($created ? $created->copy()->addHours(12)->format('M d, Y • h:i A') : ($isAr ? 'قيد النقل' : 'In transit'))) : null,
                'completed' => $isShipped,
            ],
            [
                'step' => 'delivered',
                'title' => $isAr ? 'تم التسليم للمستلم' : 'Delivered to Recipient',
                'description' => $isAr ? 'وصلت الشحنة إلى عنوان التسليم واكتمل فحص الضمان.' : 'Parcel arrived at destination address and completed escrow inspection.',
                'date' => $isDelivered ? ($delivered ? $delivered->format('M d, Y • h:i A') : now()->format('M d, Y • h:i A')) : null,
                'completed' => $isDelivered,
            ],
        ];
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

    public function shipments(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(OrderShipment::class);
    }

    public function latestShipment(): \Illuminate\Database\Eloquent\Relations\HasOne
    {
        return $this->hasOne(OrderShipment::class)->latestOfMany();
    }
}
