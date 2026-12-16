<?php

namespace App\Models;

use App\Traits\CleansUpOldImages;
use Database\Factories\SupportMessageFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SupportMessage extends Model
{
    /** @use HasFactory<SupportMessageFactory> */
    use CleansUpOldImages, HasFactory;

    protected array $imageAttributes = ['attachments'];

    protected $fillable = [
        'support_chat_id',
        'sender_id',
        'sender_type',
        'message',
        'is_internal_note',
        'attachments',
        'read_at',
    ];

    protected function casts(): array
    {
        return [
            'is_internal_note' => 'boolean',
            'attachments' => 'array',
            'read_at' => 'datetime',
        ];
    }

    public function chat(): BelongsTo
    {
        return $this->belongsTo(SupportChat::class, 'support_chat_id');
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sender_id');
    }
}
