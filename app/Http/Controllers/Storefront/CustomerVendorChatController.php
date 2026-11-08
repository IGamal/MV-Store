<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Store;
use App\Models\SupportChat;
use App\Models\SupportMessage;
use App\Notifications\VendorAlertNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class CustomerVendorChatController extends Controller
{
    /**
     * Start or continue a direct chat between a customer and a vendor store.
     */
    public function store(Request $request, Store $store): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'message' => ['required', 'string', 'max:2000'],
            'order_id' => ['nullable', 'exists:orders,id'],
            'subject' => ['nullable', 'string', 'max:255'],
        ]);

        // Find existing open chat with this store or create a new one
        $chat = SupportChat::firstOrCreate(
            [
                'user_id' => $user->id,
                'store_id' => $store->id,
                'status' => 'open',
            ],
            [
                'order_id' => $validated['order_id'] ?? null,
                'subject' => $validated['subject'] ?? ('Inquiry: ' . (is_array($store->name) ? ($store->name['en'] ?? 'Store') : $store->name)),
                'category' => 'general',
                'priority' => 'medium',
                'last_message_at' => now(),
            ]
        );

        $chat->update(['last_message_at' => now()]);

        SupportMessage::create([
            'support_chat_id' => $chat->id,
            'sender_id' => $user->id,
            'sender_type' => 'user',
            'message' => $validated['message'],
        ]);

        // Notify the store vendor
        $vendor = $store->user;
        if ($vendor) {
            $vendor->notify(new VendorAlertNotification(
                type: 'new_customer_message',
                title: "New message from {$user->name}",
                message: substr($validated['message'], 0, 100) . '...',
                url: "/vendor/messages/{$chat->id}",
                meta: ['chat_id' => $chat->id, 'store_id' => $store->id]
            ));
        }

        return back()->with('success', 'Your message has been sent to the store vendor.');
    }
}
