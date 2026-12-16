<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class VendorTier extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'slug',
        'description',
        'price_monthly',
        'price_yearly',
        'commission_rate',
        'max_products',
        'payout_frequency_days',
        'has_verified_badge',
        'has_priority_placement',
        'has_advanced_analytics',
        'badge_color',
        'features_list',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'name' => 'array',
            'description' => 'array',
            'features_list' => 'array',
            'price_monthly' => 'decimal:2',
            'price_yearly' => 'decimal:2',
            'commission_rate' => 'decimal:2',
            'max_products' => 'integer',
            'payout_frequency_days' => 'integer',
            'has_verified_badge' => 'boolean',
            'has_priority_placement' => 'boolean',
            'has_advanced_analytics' => 'boolean',
            'is_active' => 'boolean',
        ];
    }

    public function stores(): HasMany
    {
        return $this->hasMany(Store::class);
    }

    public function subscriptions(): HasMany
    {
        return $this->hasMany(VendorTierSubscription::class);
    }
}
