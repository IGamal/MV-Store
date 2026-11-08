<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use App\Models\SupportChat;
use App\Models\SupportMessage;
use App\Notifications\AdminAlertNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class VendorMessagesController extends Controller
{
    /**
     * Display a list of all customer chats across the vendor's stores.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        $chats = SupportChat::with([
            'user:id,name,email',
            'store:id,name,slug',
            'messages' => fn ($q) => $q->latest()->take(1),
        ])
        ->whereIn('store_id', $storeIds)
        ->orderByDesc('last_message_at')
        ->get();

        return Inertia::render('vendor/messages/index', [
            'chats' => $chats,
            'stores' => $user->stores()->get(['id', 'name', 'slug']),
        ]);
    }

    /**
     * View a specific conversation thread.
     */
    public function show(Request $request, SupportChat $chat): Response
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        if (!in_array($chat->store_id, $storeIds)) {
            abort(403, 'Unauthorized access to customer conversation.');
        }

        $chat->load([
            'user:id,name,email,phone',
            'store:id,name,slug',
            'order:id,order_number,status,total',
            'messages.sender:id,name,role',
        ]);

        return Inertia::render('vendor/messages/show', [
            'chat' => $chat,
        ]);
    }

    /**
     * Send a vendor response to the customer.
     */
    public function reply(Request $request, SupportChat $chat): RedirectResponse
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        if (!in_array($chat->store_id, $storeIds)) {
            abort(403, 'Unauthorized access to customer conversation.');
        }

        $validated = $request->validate([
            'message' => ['required', 'string', 'max:2000'],
        ]);

        SupportMessage::create([
            'support_chat_id' => $chat->id,
            'sender_id' => $user->id,
            'sender_type' => 'customer_service', // vendor/agent response
            'message' => $validated['message'],
        ]);

        $chat->update(['last_message_at' => now()]);

        return back()->with('success', 'Message sent to customer.');
    }
}
