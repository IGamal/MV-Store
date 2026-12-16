<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\SupportChat;
use App\Models\SupportMessage;
use App\Notifications\CSAlertNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class HelpCenterController extends Controller
{
    /**
     * Display the Help Center page with options to start a chat and view past chats.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $pastChats = [];
        $recentOrders = [];

        if ($user) {
            $pastChats = SupportChat::with([
                'messages' => fn ($query) => $query->orderBy('created_at', 'asc'),
                'assignedAgent:id,name',
                'order:id,order_number,status,total',
            ])
            ->where('user_id', $user->id)
            ->orderBy('last_message_at', 'desc')
            ->orderBy('created_at', 'desc')
            ->get();

            $recentOrders = Order::where('user_id', $user->id)
                ->select('id', 'order_number', 'status', 'total', 'created_at')
                ->latest()
                ->take(10)
                ->get();
        } else {
            // Check session for guest chats
            $guestChatIds = session()->get('guest_support_chats', []);
            if (! empty($guestChatIds)) {
                $pastChats = SupportChat::with([
                    'messages' => fn ($query) => $query->orderBy('created_at', 'asc'),
                    'assignedAgent:id,name',
                ])
                ->whereIn('id', $guestChatIds)
                ->orderBy('last_message_at', 'desc')
                ->get();
            }
        }

        $activeChatId = $request->query('chat');
        $activeChat = null;
        if ($activeChatId) {
            $activeChat = collect($pastChats)->firstWhere('id', (int) $activeChatId);
        }
        if (! $activeChat && count($pastChats) > 0 && $request->has('chat')) {
            $activeChat = $pastChats[0];
        }

        return Inertia::render('help/index', [
            'pastChats' => $pastChats,
            'recentOrders' => $recentOrders,
            'selectedChatId' => $activeChat ? $activeChat->id : null,
        ]);
    }

    /**
     * Start a new support chat ticket.
     */
    public function storeChat(Request $request): RedirectResponse
    {
        $user = $request->user();

        $rules = [
            'subject' => ['required', 'string', 'max:255'],
            'category' => ['required', 'in:general,order_inquiry,refund_return,payment,shipping,technical'],
            'priority' => ['required', 'in:low,medium,high,urgent'],
            'message' => ['nullable', 'string', 'max:3000'],
            'order_id' => ['nullable', 'exists:orders,id'],
            'files' => ['nullable', 'array', 'max:10'],
            'files.*' => ['file', 'max:15360'],
        ];

        if (! $user) {
            $rules['guest_name'] = ['required', 'string', 'max:100'];
            $rules['guest_email'] = ['required', 'email', 'max:150'];
        }

        $isAr = app()->getLocale() === 'ar';
        $validated = $request->validate($rules);

        if (! empty($validated['order_id'])) {
            $ownsOrder = $user && \App\Models\Order::where('id', $validated['order_id'])->where('user_id', $user->id)->exists();
            if (! $ownsOrder) {
                return back()->withErrors([
                    'order_id' => $isAr ? 'الطلب المحدد غير مرتبط بحسابك.' : 'The selected order does not belong to your account.',
                ]);
            }
        }

        $attachments = [];
        if ($request->hasFile('files')) {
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

        $chat = SupportChat::create([
            'user_id' => $user?->id,
            'guest_name' => $user ? null : $validated['guest_name'],
            'guest_email' => $user ? null : $validated['guest_email'],
            'order_id' => $validated['order_id'] ?? null,
            'subject' => $validated['subject'],
            'category' => $validated['category'],
            'priority' => $validated['priority'],
            'status' => 'open',
            'last_message_at' => now(),
        ]);

        $chat->messages()->create([
            'sender_id' => $user?->id,
            'sender_type' => 'user',
            'message' => !empty($validated['message']) ? $validated['message'] : null,
            'attachments' => !empty($attachments) ? $attachments : null,
        ]);

        if (! $user) {
            $guestChats = session()->get('guest_support_chats', []);
            $guestChats[] = $chat->id;
            session()->put('guest_support_chats', array_unique($guestChats));
        }

        return redirect()->route('help.index', ['chat' => $chat->id])
            ->with('success', 'Your inquiry has been submitted! Our customer service team will assist you shortly.');
    }

    /**
     * Send a follow-up message in an existing chat.
     */
    public function storeMessage(Request $request, SupportChat $chat): RedirectResponse|JsonResponse
    {
        $user = $request->user();
        $guestChats = session()->get('guest_support_chats', []);

        $authorized = false;
        if ($user && $chat->user_id === $user->id) {
            $authorized = true;
        } elseif (! $user && in_array($chat->id, $guestChats)) {
            $authorized = true;
        }

        if (! $authorized) {
            if ($request->wantsJson()) {
                return response()->json(['error' => 'Unauthorized access to this support chat.'], 403);
            }
            abort(403, 'Unauthorized access to this support chat.');
        }

        $validated = $request->validate([
            'message' => ['nullable', 'string', 'max:3000'],
            'files' => ['nullable', 'array', 'max:10'],
            'files.*' => ['file', 'max:15360'],
        ]);

        $messageText = trim($validated['message'] ?? '');
        $hasFiles = $request->hasFile('files');

        if (empty($messageText) && !$hasFiles) {
            if ($request->wantsJson()) {
                return response()->json(['message' => 'A message or attachment is required.'], 422);
            }
            return back()->withErrors(['message' => 'A message or attachment is required.']);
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

        $msg = $chat->messages()->create([
            'sender_id' => $user?->id,
            'sender_type' => 'user',
            'message' => $messageText !== '' ? $messageText : null,
            'attachments' => !empty($attachments) ? $attachments : null,
        ]);

        // If ticket was resolved, reopen it to in_progress
        if (in_array($chat->status, ['resolved', 'closed'])) {
            $chat->status = 'in_progress';
        }
        $chat->last_message_at = now();
        $chat->save();

        // Notify assigned CS agent if this chat has been accepted by an agent
        if ($chat->assigned_to) {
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

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => $msg->load('sender:id,name,role'),
                'chat_status' => $chat->status,
            ], 201);
        }

        return redirect()->route('help.index', ['chat' => $chat->id])
            ->with('success', 'Message sent.');
    }

    /**
     * Mark a chat ticket as resolved by the customer.
     */
    public function resolveChat(Request $request, SupportChat $chat): RedirectResponse
    {
        $user = $request->user();
        $guestChats = session()->get('guest_support_chats', []);

        $authorized = false;
        if ($user && $chat->user_id === $user->id) {
            $authorized = true;
        } elseif (! $user && in_array($chat->id, $guestChats)) {
            $authorized = true;
        }

        if (! $authorized) {
            abort(403, 'Unauthorized access to this support chat.');
        }

        $chat->update(['status' => 'resolved']);

        $chat->messages()->create([
            'sender_type' => 'system',
            'message' => 'Customer marked this support inquiry as resolved.',
        ]);

        return redirect()->route('help.index', ['chat' => $chat->id])
            ->with('success', 'Support chat marked as resolved.');
    }

    /**
     * Rate customer satisfaction (CSAT) for a support chat.
     */
    public function rateChat(Request $request, SupportChat $chat): RedirectResponse|JsonResponse
    {
        $user = $request->user();
        $guestChats = session()->get('guest_support_chats', []);

        $authorized = false;
        if ($user && $chat->user_id === $user->id) {
            $authorized = true;
        } elseif (! $user && in_array($chat->id, $guestChats)) {
            $authorized = true;
        }

        if (! $authorized) {
            if ($request->wantsJson()) {
                return response()->json(['error' => 'Unauthorized access.'], 403);
            }
            abort(403);
        }

        $validated = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'feedback' => ['nullable', 'string', 'max:1000'],
        ]);

        $chat->update([
            'rating' => $validated['rating'],
            'feedback' => $validated['feedback'] ?? null,
            'rated_at' => now(),
        ]);

        $stars = str_repeat('⭐', $validated['rating']);
        $chat->messages()->create([
            'sender_type' => 'system',
            'message' => "Customer submitted satisfaction rating: {$validated['rating']}/5 {$stars}" . (!empty($validated['feedback']) ? " — \"{$validated['feedback']}\"" : ''),
        ]);

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'rating' => $chat->rating,
                'feedback' => $chat->feedback,
                'message' => 'Thank you for your feedback!',
            ]);
        }

        return back()->with('success', 'Thank you for rating your customer service experience!');
    }
}
