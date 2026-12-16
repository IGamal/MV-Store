<?php

namespace App\Models;

use App\Traits\CleansUpOldImages;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderDispute extends Model
{
    use CleansUpOldImages, HasFactory;

    protected array $imageAttributes = ['evidence_images'];

    protected $fillable = [
        'dispute_number',
        'order_id',
        'store_id',
        'user_id',
        'reason',
        'description',
        'evidence_images',
        'status',
        'vendor_reply',
        'vendor_replied_at',
        'admin_resolution',
        'refund_amount',
        'resolved_at',
    ];

    protected function casts(): array
    {
        return [
            'evidence_images' => 'array',
            'vendor_replied_at' => 'datetime',
            'resolved_at' => 'datetime',
            'refund_amount' => 'decimal:2',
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

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
