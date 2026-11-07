<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PaymentMethod extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'type',
        'card_brand',
        'last_four',
        'holder_name',
        'expiry_month',
        'expiry_year',
        'paypal_email',
        'is_default',
    ];

    protected function casts(): array
    {
        return [
            'is_default' => 'boolean',
            'expiry_month' => 'integer',
            'expiry_year' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get a formatted display label (e.g. Visa ending in •••• 4242).
     */
    public function getLabelAttribute(): string
    {
        if ($this->type === 'paypal') {
            return "PayPal ({$this->paypal_email})";
        }

        if ($this->type === 'credit_card' || $this->card_brand) {
            $brand = $this->card_brand ?: 'Card';
            return "{$brand} •••• {$this->last_four}";
        }

        return ucwords(str_replace('_', ' ', $this->type));
    }
}
