<?php

namespace Database\Factories;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AuditLog>
 */
class AuditLogFactory extends Factory
{
    protected $model = AuditLog::class;

    public function definition(): array
    {
        $actions = [
            'order.status_updated',
            'product.created',
            'product.updated',
            'vendor.approved',
            'settings.updated',
            'coupon.created',
            'goodwill_credit.approved',
            'dispute.resolved',
        ];

        return [
            'user_id' => User::factory(),
            'user_name' => fake()->name(),
            'user_role' => fake()->randomElement(['admin', 'vendor', 'customer_service']),
            'action' => fake()->randomElement($actions),
            'entity_type' => fake()->randomElement(['Order', 'Product', 'Store', 'GoodwillCreditRequest', 'OrderDispute']),
            'entity_id' => fake()->numberBetween(1, 100),
            'details' => [
                'ip' => fake()->ipv4(),
                'note' => fake()->sentence(),
                'browser' => fake()->userAgent(),
            ],
            'ip_address' => fake()->ipv4(),
            'created_at' => fake()->dateTimeBetween('-1 month', 'now'),
        ];
    }
}
