<?php

namespace App\Models;

use App\Traits\CleansUpOldImages;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ReturnRequest extends Model
{
    use CleansUpOldImages, HasFactory;

    protected array $imageAttributes = ['proof_images'];

    public const STATUS_PENDING = 'pending';
    public const STATUS_APPROVED = 'approved';
    public const STATUS_REJECTED = 'rejected';
    public const STATUS_IN_TRANSIT = 'in_transit';
    public const STATUS_RECEIVED = 'received';
    public const STATUS_COMPLETED = 'completed';
    public const STATUS_CANCELLED = 'cancelled';

    public const REASON_DAMAGED_OR_DEFECTIVE = 'damaged_or_defective';
    public const REASON_WRONG_ITEM = 'wrong_item';
    public const REASON_NOT_AS_DESCRIBED = 'not_as_described';
    public const REASON_CHANGED_MIND = 'changed_mind';
    public const REASON_MISSING_PARTS = 'missing_parts';
    public const REASON_QUALITY_NOT_EXPECTED = 'quality_not_expected';
    public const REASON_OTHER = 'other';

    public const RESOLUTION_REFUND = 'refund';
    public const RESOLUTION_STORE_CREDIT = 'store_credit';
    public const RESOLUTION_EXCHANGE = 'exchange';

    protected $fillable = [
        'return_number',
        'user_id',
        'order_id',
        'store_id',
        'status',
        'reason',
        'customer_notes',
        'vendor_notes',
        'preferred_resolution',
        'refund_amount',
        'shipping_carrier',
        'tracking_number',
        'proof_images',
        'requested_at',
        'reviewed_at',
        'shipped_at',
        'received_at',
        'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'proof_images' => 'array',
            'refund_amount' => 'decimal:2',
            'requested_at' => 'datetime',
            'reviewed_at' => 'datetime',
            'shipped_at' => 'datetime',
            'received_at' => 'datetime',
            'completed_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(ReturnItem::class);
    }

    public function canBeCancelled(): bool
    {
        return $this->status === self::STATUS_PENDING;
    }

    public function canAddTracking(): bool
    {
        return $this->status === self::STATUS_APPROVED;
    }
}
