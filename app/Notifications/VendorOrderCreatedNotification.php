<?php

namespace App\Notifications;

use App\Models\Order;
use App\Models\Store;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Collection;

class VendorOrderCreatedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    /**
     * Create a new notification instance.
     *
     * @param Order $order
     * @param Store $store
     * @param Collection $items Collection of OrderItem models for this store
     */
    public function __construct(
        public Order $order,
        public Store $store,
        public Collection $items
    ) {
    }

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        $storeName = is_array($this->store->name)
            ? ($this->store->name['en'] ?? reset($this->store->name))
            : (string) $this->store->name;

        $itemsCount = $this->items->sum('quantity');
        $totalEarnings = (float) $this->items->sum('vendor_earning');

        $mail = (new MailMessage)
            ->subject("New Customer Order #{$this->order->order_number} Received - {$storeName}")
            ->greeting("Hello {$notifiable->name}!")
            ->line("Congratulations! A new order has been placed containing {$itemsCount} item(s) from your store **{$storeName}**.")
            ->line("**Order Number:** #{$this->order->order_number}")
            ->line("**Order Date:** " . $this->order->created_at->format('M d, Y h:i A'))
            ->line("**Customer:** " . ($this->order->user->name ?? 'Customer'));

        $mail->line('---');
        $mail->line('**Ordered Items from Your Store:**');

        foreach ($this->items as $item) {
            $prodName = is_array($item->product_name)
                ? ($item->product_name['en'] ?? reset($item->product_name))
                : $item->product_name;

            $mail->line("• {$prodName} (Qty: {$item->quantity}) — Net Earning: $" . number_format($item->vendor_earning, 2));
        }

        $mail->line('---')
            ->line("**Total Earnings for this Order:** $" . number_format($totalEarnings, 2))
            ->line("Please prepare and dispatch the shipment to maintain high store ratings.")
            ->action('View Order in Vendor Portal', url('/vendor/orders/' . $this->order->order_number))
            ->line('Thank you for selling with MV-Store!');

        return $mail;
    }

    /**
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $storeName = is_array($this->store->name)
            ? ($this->store->name['en'] ?? reset($this->store->name))
            : (string) $this->store->name;

        $itemsCount = $this->items->sum('quantity');
        $totalEarnings = (float) $this->items->sum('vendor_earning');

        return [
            'type' => 'order_created',
            'order_id' => $this->order->id,
            'order_number' => $this->order->order_number,
            'store_id' => $this->store->id,
            'store_name' => $storeName,
            'items_count' => $itemsCount,
            'vendor_earnings' => $totalEarnings,
            'customer_name' => $this->order->user->name ?? 'Customer',
            'title' => "New Order #{$this->order->order_number}",
            'message' => "New order received with {$itemsCount} item(s). Your earnings: $" . number_format($totalEarnings, 2) . '.',
            'url' => "/vendor/orders/{$this->order->order_number}",
        ];
    }
}
