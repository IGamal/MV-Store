<?php

namespace App\Models;

use App\Traits\CleansUpOldImages;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductImage extends Model
{
    use CleansUpOldImages, HasFactory;

    protected array $imageAttributes = ['image_path'];

    protected $fillable = [
        'product_id',
        'image_path',
        'variant_color',
        'order',
        'is_primary',
    ];

    protected function casts(): array
    {
        return [
            'order' => 'integer',
            'is_primary' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        static::saved(function (ProductImage $image) {
            $product = $image->product;
            if ($product && ($image->is_primary || empty($product->getRawOriginal('thumbnail')))) {
                $product->updateQuietly(['thumbnail' => $image->image_path]);
            }
        });

        static::deleted(function (ProductImage $image) {
            $product = $image->product;
            if ($product && $product->getRawOriginal('thumbnail') === $image->image_path) {
                $next = $product->images()->where('is_primary', true)->first()
                    ?? $product->images()->first();
                $product->updateQuietly(['thumbnail' => $next?->image_path]);
            }
        });
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
