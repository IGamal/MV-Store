<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AdCampaign extends Model
{
    use HasFactory;

    protected $fillable = [
        'store_id',
        'product_id',
        'campaign_name',
        'placement',
        'daily_budget',
        'total_budget',
        'spent_amount',
        'cpc_bid',
        'impressions',
        'clicks',
        'status',
        'starts_at',
        'ends_at',
    ];

    protected function casts(): array
    {
        return [
            'daily_budget' => 'decimal:2',
            'total_budget' => 'decimal:2',
            'spent_amount' => 'decimal:2',
            'cpc_bid' => 'decimal:2',
            'impressions' => 'integer',
            'clicks' => 'integer',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
        ];
    }

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function clicksHistory(): HasMany
    {
        return $this->hasMany(AdClick::class);
    }

    public function isActive(): bool
    {
        if ($this->status !== 'active') {
            return false;
        }

        if ($this->total_budget > 0 && $this->spent_amount >= $this->total_budget) {
            return false;
        }

        if ($this->ends_at && $this->ends_at->isPast()) {
            return false;
        }

        return true;
    }

    public function recordImpression(): void
    {
        $this->increment('impressions');
    }

    public function recordClick(?int $userId = null, ?string $ip = null): void
    {
        $cost = (float) $this->cpc_bid;

        $this->increment('clicks');
        $this->increment('spent_amount', $cost);

        $this->clicksHistory()->create([
            'product_id' => $this->product_id,
            'user_id' => $userId,
            'ip_address' => $ip,
            'cpc_cost' => $cost,
            'created_at' => now(),
        ]);

        // Deduct from store balance if balance > 0
        if ($this->store && $this->store->balance >= $cost) {
            $this->store->decrement('balance', $cost);
        }

        if ($this->total_budget > 0 && $this->spent_amount >= $this->total_budget) {
            $this->update(['status' => 'depleted']);
        }
    }
}
