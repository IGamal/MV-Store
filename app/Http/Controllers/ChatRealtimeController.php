<?php

namespace App\Http\Controllers;

use App\Models\SupportChat;
use App\Models\SupportMessage;
use App\Notifications\CSAlertNotification;
use App\Notifications\VendorAlertNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ChatRealtimeController extends Controller
{
    /**
     * Verify whether the authenticated user or guest is authorized to access the chat.
     */
    private function authorizeChat(Request $request, SupportChat $chat): bool
    {
        $user = $request->user();

        // 1. Admin or Customer Service agent has access to all chats
        if ($user && ($user->isAdmin() || $user->isCustomerService())) {
            return true;
        }

        // 2. The customer who initiated the chat
        if ($user && $chat->user_id === $user->id) {
            return true;
        }

        // 3. Guest customer who holds the chat ID in session
        if (!$user) {
            $guestChats = session()->get('guest_support_chats', []);
            if (in_array($chat->id, $guestChats)) {
                return true;
            }
        }

        // 4. Vendor who owns the store associated with the chat
        if ($user && $chat->store_id) {
            $storeIds = $user->stores()->pluck('id')->toArray();
            if (in_array($chat->store_id, $storeIds)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Get real-time messages for an active chat thread (with optional ?after_id=X).
     */
    public function getMessages(Request $request, SupportChat $chat): JsonResponse
    {
        if (!$this->authorizeChat($request, $chat)) {
            return response()->json(['error' => 'Unauthorized access to chat.'], 403);
        }

        $user = $request->user();
        $isStaffOrVendor = $user && ($user->isAdmin() || $user->isCustomerService() || ($chat->store_id && in_array($chat->store_id, $user->stores()->pluck('id')->toArray())));

        $query = $chat->messages()->with('sender:id,name,role');

        // Internal notes are hidden from customers and guests
        if (!$isStaffOrVendor) {
            $query->where('is_internal_note', false);
        }

        if ($request->filled('after_id')) {
            $afterId = (int) $request->query('after_id');
            $query->where('id', '>', $afterId);
        }

        $messages = $query->orderBy('created_at', 'asc')->get();

        // Mark unread messages as read
        if ($isStaffOrVendor) {
            $chat->messages()
                ->where('sender_type', 'user')
                ->whereNull('read_at')
                ->update(['read_at' => now()]);
        } else {
            $chat->messages()
                ->whereIn('sender_type', ['customer_service', 'system'])
                ->whereNull('read_at')
                ->update(['read_at' => now()]);
        }

        return response()->json([
            'chat_id' => $chat->id,
            'status' => $chat->status,
            'last_message_at' => $chat->last_message_at?->toIso8601String(),
            'chat' => [
                'id' => $chat->id,
                'status' => $chat->status,
                'last_message_at' => $chat->last_message_at?->toIso8601String(),
            ],
            'messages' => $messages,
        ]);
    }

    /**
     * Send a real-time message with optional file and media attachments.
     */
    public function sendMessage(Request $request, SupportChat $chat): JsonResponse
    {
        if (!$this->authorizeChat($request, $chat)) {
            return response()->json(['error' => 'Unauthorized access to chat.'], 403);
        }

        $validated = $request->validate([
            'message' => ['nullable', 'string', 'max:5000'],
            'files' => ['nullable', 'array', 'max:10'],
            'files.*' => ['file', 'max:15360'], // 15MB max per file
            'is_internal_note' => ['nullable', 'boolean'],
        ]);

        $messageText = trim($validated['message'] ?? '');
        $hasFiles = $request->hasFile('files');

        if (empty($messageText) && !$hasFiles) {
            return response()->json([
                'message' => 'Please provide a message or attach a file.',
                'errors' => ['message' => ['A message or file is required.']],
            ], 422);
        }

        $user = $request->user();
        $isStaff = $user && ($user->isAdmin() || $user->isCustomerService());
        $isVendor = $user && $chat->store_id && in_array($chat->store_id, $user->stores()->pluck('id')->toArray());

        $senderType = 'user';
        if ($isStaff || $isVendor) {
            $senderType = 'customer_service';
        }

        $isInternal = false;
        if ($isStaff && !empty($validated['is_internal_note'])) {
            $isInternal = true;
        }

        // Upload attachments
        $attachments = [];
        if ($hasFiles) {
            foreach ($request->file('files') as $file) {
                $path = $file->store('uploads/chat', 'public');
                $url = Storage::url($path);
                $mime = (string) $file->getMimeType();
                $isImage = str_starts_with($mime, 'image/');

                $attachments[] = [
                    'name' => $file->getClientOriginalName(),
                    'url' => $url,
                    'size' => $file->getSize(),
                    'mime' => $mime,
                    'is_image' => $isImage,
                ];
            }
        }

        $message = $chat->messages()->create([
            'sender_id' => $user?->id,
            'sender_type' => $senderType,
            'message' => $messageText !== '' ? $messageText : null,
            'attachments' => !empty($attachments) ? $attachments : null,
            'is_internal_note' => $isInternal,
        ]);

        if (!$isInternal) {
            // Auto advance status
            if ($senderType === 'user' && in_array($chat->status, ['resolved', 'closed'])) {
                $chat->status = 'in_progress';
            } elseif ($senderType === 'customer_service' && $chat->status === 'open') {
                $chat->status = 'in_progress';
            }

            // Assign to responding agent if unassigned
            if ($isStaff && !$chat->assigned_to) {
                $chat->assigned_to = $user->id;
            }

            $chat->last_message_at = now();
            $chat->save();

            // Notify store vendor if customer sent a message
            if ($senderType === 'user' && $chat->store_id) {
                $storeUser = $chat->store?->user;
                if ($storeUser) {
                    $storeUser->notify(new VendorAlertNotification(
                        type: 'new_customer_message',
                        title: 'New message from ' . ($user ? $user->name : ($chat->guest_name ?: 'Customer')),
                        message: mb_substr($messageText ?: '[Attachment]', 0, 100),
                        url: "/vendor/messages/{$chat->id}",
                        meta: ['chat_id' => $chat->id, 'store_id' => $chat->store_id]
                    ));
                }
            }

            // Notify assigned CS agent if customer sent a message on an accepted chat
            if ($senderType === 'user' && $chat->assigned_to) {
                $agent = $chat->assignedAgent;
                if ($agent && $agent->id !== $user?->id) {
                    $senderName = $user ? $user->name : ($chat->guest_name ?: 'Customer');
                    $agent->notify(new CSAlertNotification(
                        type: 'new_customer_message',
                        title: "New message from {$senderName} (#{$chat->id})",
                        message: mb_substr($messageText ?: '[Attachment]', 0, 100),
                        url: "/cs/chats/{$chat->id}",
                        meta: ['chat_id' => $chat->id, 'sender_name' => $senderName]
                    ));
                }
            }
        }

        return response()->json([
            'success' => true,
            'message' => $message->load('sender:id,name,role'),
            'chat_status' => $chat->status,
        ], 201);
    }
}
