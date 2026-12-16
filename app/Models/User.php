<?php

namespace App\Models;

use App\Traits\CleansUpOldImages;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property string|null $phone
 * @property string|null $avatar
 * @property string $role // admin, vendor, user
 * @property string $preferred_locale // en, ar
 * @property string $preferred_theme // light, dark, system
 * @property bool $is_active
 * @property Carbon|null $email_verified_at
 * @property string|null $password
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property string $wallet_balance
 */
#[Fillable(['name', 'email', 'phone', 'avatar', 'password', 'role', 'cs_status', 'preferred_locale', 'preferred_theme', 'is_active', 'wallet_balance', 'loyalty_points'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use CleansUpOldImages, HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    protected array $imageAttributes = ['avatar'];

    protected static function booted(): void
    {
        // Delete child entities before SQL cascade so stores, products, returns, and dispute photos are deleted
        static::deleting(function (User $user) {
            $user->stores()->withTrashed()->get()->each->forceDelete();
            $user->returnRequests()->get()->each->delete();
            OrderDispute::where('user_id', $user->id)->get()->each->delete();
        });
    }

    public const ROLE_ADMIN = 'admin';
    public const ROLE_VENDOR = 'vendor';
    public const ROLE_USER = 'user';
    public const ROLE_CUSTOMER_SERVICE = 'customer_service';

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
            'is_active' => 'boolean',
            'wallet_balance' => 'decimal:2',
        ];
    }

    public function isAdmin(): bool
    {
        return $this->role === self::ROLE_ADMIN;
    }

    public function isVendor(): bool
    {
        return $this->role === self::ROLE_VENDOR;
    }

    public function isCustomer(): bool
    {
        return $this->role === self::ROLE_USER;
    }

    public function isCustomerService(): bool
    {
        return $this->role === self::ROLE_CUSTOMER_SERVICE;
    }

    public function isCsOnline(): bool
    {
        return $this->cs_status === 'online';
    }

    /**
     * The primary vendor store owned by this user (if vendor).
     */
    public function store(): HasOne
    {
        return $this->hasOne(Store::class);
    }

    /**
     * All vendor stores owned by this user (if vendor).
     */
    public function stores(): HasMany
    {
        return $this->hasMany(Store::class);
    }

    /**
     * Connected OAuth accounts (Google, Facebook, X).
     */
    public function socialAccounts(): HasMany
    {
        return $this->hasMany(SocialAccount::class);
    }

    /**
     * Return requests initiated by this user.
     */
    public function returnRequests(): HasMany
    {
        return $this->hasMany(ReturnRequest::class);
    }

    /**
     * User's customer orders.
     */
    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    /**
     * Saved addresses.
     */
    public function addresses(): HasMany
    {
        return $this->hasMany(UserAddress::class);
    }

    /**
     * Saved payment methods.
     */
    public function paymentMethods(): HasMany
    {
        return $this->hasMany(PaymentMethod::class);
    }

    /**
     * Shopping cart items.
     */
    public function cartItems(): HasMany
    {
        return $this->hasMany(CartItem::class);
    }

    /**
     * Reviews authored by this user.
     */
    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }

    /**
     * Wishlist entries for this user.
     */
    public function wishlists(): HasMany
    {
        return $this->hasMany(Wishlist::class);
    }

    /**
     * Wishlist products for this user.
     */
    public function wishlistProducts(): BelongsToMany
    {
        return $this->belongsToMany(Product::class, 'wishlists');
    }

    /**
     * Support chats initiated by this user.
     */
    public function supportChats(): HasMany
    {
        return $this->hasMany(SupportChat::class);
    }

    /**
     * Support chats assigned to this customer service agent.
     */
    public function assignedSupportChats(): HasMany
    {
        return $this->hasMany(SupportChat::class, 'assigned_to');
    }

    /**
     * Order disputes opened by this user.
     */
    public function disputes(): HasMany
    {
        return $this->hasMany(OrderDispute::class);
    }
}
