<?php

namespace App\Models;

use App\Traits\CleansUpOldImages;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Banner extends Model
{
    use CleansUpOldImages, HasFactory;

    protected array $imageAttributes = ['image'];

    protected $fillable = [
        'title',
        'subtitle',
        'image',
        'link',
        'position',
        'order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'title' => 'array',
            'subtitle' => 'array',
            'order' => 'integer',
            'is_active' => 'boolean',
        ];
    }
}
