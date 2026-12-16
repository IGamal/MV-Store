<?php

namespace App\Models;

use App\Traits\CleansUpOldImages;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Brand extends Model
{
    use CleansUpOldImages, HasFactory;

    protected array $imageAttributes = ['logo'];

    protected $fillable = [
        'name',
        'slug',
        'logo',
        'website',
        'is_featured',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'name' => 'array',
            'is_featured' => 'boolean',
            'is_active' => 'boolean',
        ];
    }

    public function products(): HasMany
    {
        return $this->hasMany(Product::class);
    }
}
