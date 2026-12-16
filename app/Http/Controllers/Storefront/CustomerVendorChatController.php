<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Store;
use App\Models\SupportChat;
use App\Models\SupportMessage;
use App\Notifications\CSAlertNotification;
use App\Notifications\VendorAlertNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class CustomerVendorChatController extends Controller
{
    /**
     * Start or continue a direct chat between a customer and a vendor store.
     */
    public function store(Request $request, Store $store): RedirectResponse|JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'message' => ['nullable', 'string', 'max:5000'],
            'order_id' => ['nullable', 'exists:orders,id'],
            'subject' => ['nullable', 'string', 'max:255'],
            'files' => ['nullable', 'array', 'max:10'],
            'files.*' => ['file', 'max:15360'],
        ]);

        $isAr = app()->getLocale() === 'ar';
        if (! empty($validated['order_id'])) {
            $ownsOrder = \App\Models\Order::where('id', $validated['order_id'])->where('user_id', $user->id)->exists();
            if (! $ownsOrder) {
                if ($request->wantsJson()) {
                    return response()->json(['message' => $isAr ? 'الطلب المحدد غير مرتبط بحسابك.' : 'The selected order does not belong to your account.'], 403);
                }
                return back()->withErrors(['order_id' => $isAr ? 'الطلب المحدد غير مرتبط بحسابك.' : 'The selected order does not belong to your account.']);
            }
        }

        $messageText = trim($validated['message'] ?? '');
        $hasFiles = $request->hasFile('files');

        if (empty($messageText) && !$hasFiles) {
            if ($request->wantsJson()) {
                return response()->json(['message' => $isAr ? 'يرجى كتابة رسالة أو إرفاق ملف.' : 'A message or attachment is required.'], 422);
            }
            return back()->withErrors(['message' => $isAr ? 'يرجى كتابة رسالة أو إرفاق ملف.' : 'A message or attachment is required.']);
        }

        $attachments = [];
        if ($hasFiles) {
            foreach ($request->file('files') as $file) {
                $path = $file->store('uploads/chat', 'public');
                $mime = (string) $file->getMimeType();
                $attachments[] = [
                    'name' => $file->getClientOriginalName(),
                    'url' => Storage::url($path),
                    'size' => $file->getSize(),
                    'mime' => $mime,
                    'is_image' => str_starts_with($mime, 'image/'),
                ];
            }
        }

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

        $msg = SupportMessage::create([
            'support_chat_id' => $chat->id,
            'sender_id' => $user->id,
            'sender_type' => 'user',
            'message' => $messageText !== '' ? $messageText : null,
            'attachments' => !empty($attachments) ? $attachments : null,
        ]);

        // Notify the store vendor
        $vendor = $store->user;
        if ($vendor) {
            $vendor->notify(new VendorAlertNotification(
                type: 'new_customer_message',
                title: "New message from {$user->name}",
                message: mb_substr($messageText ?: '[Attachment]', 0, 100),
                url: "/vendor/messages/{$chat->id}",
                meta: ['chat_id' => $chat->id, 'store_id' => $store->id]
            ));
        }

        // Notify assigned CS agent if this chat has been accepted by an agent
        if ($chat->assigned_to) {
            $agent = $chat->assignedAgent;
            if ($agent && $agent->id !== $user->id) {
                $agent->notify(new CSAlertNotification(
                    type: 'new_customer_message',
                    title: "New message from {$user->name} (#{$chat->id})",
                    message: substr($messageText ?: '[Attachment]', 0, 100),
                    url: "/cs/chats/{$chat->id}",
                    meta: ['chat_id' => $chat->id, 'sender_name' => $user->name]
                ));
            }
        }

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'chat_id' => $chat->id,
                'message' => $msg->load('sender:id,name,role'),
                'chat_status' => $chat->status,
            ], 201);
        }

        return redirect()->route('help.index', ['chat' => $chat->id])
            ->with('success', 'Your message has been sent to the store vendor.');
    }
}
