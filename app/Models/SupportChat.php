<?php

namespace App\Models;

use Database\Factories\SupportChatFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SupportChat extends Model
{
    /** @use HasFactory<SupportChatFactory> */
    use HasFactory;

    protected $fillable = [
        'user_id',
        'assigned_to',
        'order_id',
        'store_id',
        'subject',
        'category',
        'status',
        'priority',
        'guest_name',
        'guest_email',
        'last_message_at',
        'rating',
        'feedback',
        'rated_at',
    ];

    protected function casts(): array
    {
        return [
            'last_message_at' => 'datetime',
            'rated_at' => 'datetime',
            'rating' => 'integer',
        ];
    }

    protected static function booted(): void
    {
        // Delete child messages individually before SQL cascade so attachment files are deleted from storage
        static::deleting(function (SupportChat $chat) {
            $chat->messages()->get()->each->delete();
        });
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function assignedAgent(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function messages(): HasMany
    {
        return $this->hasMany(SupportMessage::class)->orderBy('created_at', 'asc');
    }

    public function goodwillCreditRequests(): HasMany
    {
        return $this->hasMany(GoodwillCreditRequest::class);
    }
}
