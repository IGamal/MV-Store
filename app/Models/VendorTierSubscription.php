<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VendorTierSubscription extends Model
{
    use HasFactory;

    protected $fillable = [
        'store_id',
        'vendor_tier_id',
        'amount_paid',
        'billing_cycle',
        'payment_method',
        'status',
        'starts_at',
        'ends_at',
    ];

    protected function casts(): array
    {
        return [
            'amount_paid' => 'decimal:2',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
        ];
    }

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function tier(): BelongsTo
    {
        return $this->belongsTo(VendorTier::class, 'vendor_tier_id');
    }
}
