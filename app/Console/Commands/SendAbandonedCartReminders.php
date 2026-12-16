<?php

namespace App\Console\Commands;

use App\Mail\AbandonedCartReminderMail;
use App\Models\AbandonedCart;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class SendAbandonedCartReminders extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'carts:send-reminders {--hours=12 : Minimum inactive cart age in hours}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Send abandoned cart recovery emails to customers after inactivity';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $hours = (int) $this->option('hours');
        $threshold = now()->subHours($hours);

        $abandonedCarts = AbandonedCart::with('user')
            ->whereNull('recovered_at')
            ->whereNull('reminder_sent_at')
            ->whereNotNull('email')
            ->where('updated_at', '<=', $threshold)
            ->get();

        $count = $abandonedCarts->count();

        if ($count === 0) {
            $this->info("No abandoned carts older than {$hours} hours found.");
            return self::SUCCESS;
        }

        $this->info("Found {$count} abandoned cart(s) eligible for a {$hours}-hour reminder.");

        $sent = 0;
        foreach ($abandonedCarts as $cart) {
            $items = $cart->cart_items;
            if (empty($items) || !is_array($items)) {
                continue;
            }

            $recipientEmail = $cart->user?->email ?: $cart->email;
            if (empty($recipientEmail) || !filter_var($recipientEmail, FILTER_VALIDATE_EMAIL)) {
                continue;
            }

            try {
                Mail::to($recipientEmail)->send(new AbandonedCartReminderMail($cart));
                $cart->update([
                    'reminder_sent_at' => now(),
                ]);
                $sent++;
                $this->line("Sent reminder to {$recipientEmail} (Cart #{$cart->id})");
            } catch (\Throwable $e) {
                Log::error("Failed sending abandoned cart reminder to {$recipientEmail}: {$e->getMessage()}");
                $this->error("Failed to send to {$recipientEmail}: {$e->getMessage()}");
            }
        }

        $this->info("Successfully dispatched {$sent} reminder email(s).");

        return self::SUCCESS;
    }
}
