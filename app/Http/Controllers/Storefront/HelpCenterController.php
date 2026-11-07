<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\SupportChat;
use App\Models\SupportMessage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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
            'message' => ['required', 'string', 'max:3000'],
            'order_id' => ['nullable', 'exists:orders,id'],
        ];

        if (! $user) {
            $rules['guest_name'] = ['required', 'string', 'max:100'];
            $rules['guest_email'] = ['required', 'email', 'max:150'];
        }

        $validated = $request->validate($rules);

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
            'message' => $validated['message'],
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
    public function storeMessage(Request $request, SupportChat $chat): RedirectResponse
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

        $validated = $request->validate([
            'message' => ['required', 'string', 'max:3000'],
        ]);

        $chat->messages()->create([
            'sender_id' => $user?->id,
            'sender_type' => 'user',
            'message' => $validated['message'],
        ]);

        // If ticket was resolved, reopen it to in_progress
        if (in_array($chat->status, ['resolved', 'closed'])) {
            $chat->status = 'in_progress';
        }
        $chat->last_message_at = now();
        $chat->save();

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
}
