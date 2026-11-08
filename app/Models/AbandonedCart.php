<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AbandonedCart extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'email',
        'cart_items',
        'subtotal',
        'reminder_sent_at',
        'recovered_at',
    ];

    protected function casts(): array
    {
        return [
            'cart_items' => 'array',
            'subtotal' => 'decimal:2',
            'reminder_sent_at' => 'datetime',
            'recovered_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
