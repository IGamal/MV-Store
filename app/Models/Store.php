<?php

namespace App\Models;

use App\Services\ImageCleanupService;
use App\Traits\CleansUpOldImages;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\SoftDeletes;

class Store extends Model
{
    use CleansUpOldImages, HasFactory, SoftDeletes;

    protected array $imageAttributes = ['logo', 'banner'];

    protected $fillable = [
        'user_id',
        'name',
        'slug',
        'description',
        'logo',
        'banner',
        'email',
        'phone',
        'address',
        'commission_rate',
        'balance',
        'flat_shipping_rate',
        'free_shipping_threshold',
        'status',
        'is_featured',
        'vendor_tier_id',
        'tier_subscribed_at',
        'tier_expires_at',
        'is_verified',
    ];

    protected function casts(): array
    {
        return [
            'name' => 'array',
            'description' => 'array',
            'commission_rate' => 'decimal:2',
            'balance' => 'decimal:2',
            'flat_shipping_rate' => 'decimal:2',
            'free_shipping_threshold' => 'decimal:2',
            'is_featured' => 'boolean',
            'is_verified' => 'boolean',
            'tier_subscribed_at' => 'datetime',
            'tier_expires_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        // Before SQL cascadeOnDelete removes children on forceDelete, delete all child photos via Eloquent
        static::forceDeleting(function (Store $store) {
            $store->products()->withTrashed()->get()->each->forceDelete();
            $store->disputes()->get()->each->delete();
            $store->chats()->get()->each->delete();
        });
    }

    /**
     * Delete store's own logo/banner and cascade photo cleanup to its products.
     */
    public function cleanupAllImages(): void
    {
        foreach ($this->getImageAttributes() as $attribute) {
            $value = $this->getRawOriginal($attribute) ?: $this->getAttribute($attribute);
            foreach (ImageCleanupService::extractPaths($value) as $path) {
                ImageCleanupService::delete($path);
            }
        }

        // Ensure all active products belonging to this store clean up their thumbnails & gallery images
        $this->products()->get()->each->delete();
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function products(): HasMany
    {
        return $this->hasMany(Product::class);
    }

    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function returnRequests(): HasMany
    {
        return $this->hasMany(ReturnRequest::class);
    }

    public function storeReviews(): HasMany
    {
        return $this->hasMany(StoreReview::class);
    }

    public function disputes(): HasMany
    {
        return $this->hasMany(OrderDispute::class);
    }

    public function chats(): HasMany
    {
        return $this->hasMany(SupportChat::class);
    }

    public function payouts(): HasMany
    {
        return $this->hasMany(VendorPayout::class);
    }

    public function reviews(): HasManyThrough
    {
        return $this->hasManyThrough(Review::class, Product::class);
    }

    public function tier(): BelongsTo
    {
        return $this->belongsTo(VendorTier::class, 'vendor_tier_id');
    }

    public function tierSubscriptions(): HasMany
    {
        return $this->hasMany(VendorTierSubscription::class);
    }

    public function adCampaigns(): HasMany
    {
        return $this->hasMany(AdCampaign::class);
    }

    public function shipments(): HasMany
    {
        return $this->hasMany(OrderShipment::class);
    }

    /**
     * Compute effective commission rate (Tier overrides base store commission).
     */
    public function effectiveCommissionRate(): float
    {
        if ($this->tier_expires_at && $this->tier_expires_at->isPast()) {
            return (float) ($this->commission_rate ?? 15.00);
        }

        if ($this->tier && $this->tier->is_active) {
            return (float) $this->tier->commission_rate;
        }

        return (float) ($this->commission_rate ?? 15.00);
    }
}
