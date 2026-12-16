<?php

namespace App\Models;

use App\Services\ImageCleanupService;
use App\Traits\CleansUpOldImages;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Product extends Model
{
    use CleansUpOldImages, HasFactory, SoftDeletes;

    protected array $imageAttributes = ['thumbnail'];

    protected $fillable = [
        'store_id',
        'category_id',
        'brand_id',
        'name',
        'slug',
        'description',
        'short_description',
        'sku',
        'barcode',
        'price',
        'compare_at_price',
        'cost_price',
        'stock_quantity',
        'low_stock_threshold',
        'thumbnail',
        'status',
        'is_featured',
        'rating_cache',
        'reviews_count',
        'variants',
    ];

    protected function casts(): array
    {
        return [
            'name' => 'array',
            'description' => 'array',
            'short_description' => 'array',
            'variants' => 'array',
            'price' => 'decimal:2',
            'compare_at_price' => 'decimal:2',
            'cost_price' => 'decimal:2',
            'stock_quantity' => 'integer',
            'low_stock_threshold' => 'integer',
            'is_featured' => 'boolean',
            'rating_cache' => 'decimal:2',
            'reviews_count' => 'integer',
        ];
    }

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function brand(): BelongsTo
    {
        return $this->belongsTo(Brand::class);
    }

    public function images(): HasMany
    {
        return $this->hasMany(ProductImage::class)->orderBy('order');
    }

    /**
     * Fallback to primary product image when explicit thumbnail column is null.
     */
    public function getThumbnailAttribute($value): ?string
    {
        if (!empty($value)) {
            return $value;
        }

        if ($this->relationLoaded('images')) {
            $primary = $this->images->firstWhere('is_primary', true) ?? $this->images->first();
            if ($primary) {
                return $primary->image_path;
            }
        } elseif ($this->exists) {
            $primary = $this->images()->where('is_primary', true)->value('image_path')
                ?? $this->images()->value('image_path');
            if ($primary) {
                return $primary;
            }
        }

        return $value;
    }

    protected static function booted(): void
    {
        // Clean up child ProductImage records/files BEFORE SQL cascadeOnDelete removes them on forceDelete
        static::forceDeleting(function (Product $product) {
            $product->cleanupAllImages();
        });
    }

    /**
     * Record old image paths (including removed variant color images) before update.
     */
    public function recordOldImagesForCleanup(): void
    {
        $this->pendingOldImagesToDelete = [];

        foreach ($this->getImageAttributes() as $attribute) {
            if ($this->isDirty($attribute)) {
                $original = $this->getRawOriginal($attribute);
                $current = $this->getAttribute($attribute);

                $oldPaths = ImageCleanupService::extractPaths($original);
                $newPaths = ImageCleanupService::extractPaths($current);

                foreach (array_diff($oldPaths, $newPaths) as $path) {
                    if ($this->shouldDeleteOldImage($attribute, $path)) {
                        $this->pendingOldImagesToDelete[] = $path;
                    }
                }
            }
        }

        if ($this->isDirty('variants')) {
            $rawOld = $this->getRawOriginal('variants');
            $oldVariants = is_string($rawOld) ? json_decode($rawOld, true) : (is_array($rawOld) ? $rawOld : []);
            $newVariants = is_array($this->variants) ? $this->variants : [];

            $oldColorImgs = collect($oldVariants['colors'] ?? [])->pluck('image')->filter()->values()->all();
            $newColorImgs = collect($newVariants['colors'] ?? [])->pluck('image')->filter()->values()->all();

            foreach (array_diff($oldColorImgs, $newColorImgs) as $path) {
                if ($this->shouldDeleteOldImage('variants', $path)) {
                    $this->pendingOldImagesToDelete[] = $path;
                }
            }
        }
    }

    /**
     * Determine if the old image should be deleted.
     */
    public function shouldDeleteOldImage(string $attribute, mixed $oldValue): bool
    {
        if (is_string($oldValue)) {
            if ($attribute === 'thumbnail' && $this->images()->where('image_path', $oldValue)->exists()) {
                return false;
            }
            if ($attribute === 'variants') {
                $rawThumb = $this->getRawOriginal('thumbnail');
                if ($rawThumb === $oldValue || $this->images()->where('image_path', $oldValue)->exists()) {
                    return false;
                }
            }
        }

        return true;
    }

    /**
     * Delete all images associated with this product (thumbnail, gallery images, and variant color images).
     */
    public function cleanupAllImages(): void
    {
        $rawThumb = $this->getRawOriginal('thumbnail') ?: $this->getAttribute('thumbnail');

        // 1. Delete all gallery images (which triggers ProductImage cleanup for each file)
        foreach ($this->images()->get() as $productImage) {
            $productImage->delete();
        }

        // 2. Delete thumbnail file if not already deleted
        if ($rawThumb && is_string($rawThumb)) {
            ImageCleanupService::delete($rawThumb);
        }

        // 3. Delete any color variant images stored in variants JSON
        $variants = $this->variants;
        if (is_array($variants) && ! empty($variants['colors']) && is_array($variants['colors'])) {
            foreach ($variants['colors'] as $color) {
                if (! empty($color['image']) && is_string($color['image'])) {
                    ImageCleanupService::delete($color['image']);
                }
            }
        }
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class)->where('is_approved', true);
    }

    public function questions(): HasMany
    {
        return $this->hasMany(ProductQuestion::class)->where('is_approved', true)->with('answers.user');
    }

    public function cartItems(): HasMany
    {
        return $this->hasMany(CartItem::class);
    }

    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function wishlists(): HasMany
    {
        return $this->hasMany(Wishlist::class);
    }

    public function flashDeals(): BelongsToMany
    {
        return $this->belongsToMany(FlashDeal::class, 'flash_deal_products')
            ->withPivot('quantity')
            ->withTimestamps();
    }

    public function adCampaigns(): HasMany
    {
        return $this->hasMany(AdCampaign::class);
    }

    public function activeAdCampaign()
    {
        return $this->hasOne(AdCampaign::class)->where('status', 'active');
    }
}
