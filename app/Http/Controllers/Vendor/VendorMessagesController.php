<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use App\Models\SupportChat;
use App\Models\SupportMessage;
use App\Notifications\AdminAlertNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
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
    public function reply(Request $request, SupportChat $chat): RedirectResponse|JsonResponse
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id')->toArray();

        if (!in_array($chat->store_id, $storeIds)) {
            if ($request->wantsJson()) {
                return response()->json(['error' => 'Unauthorized access to customer conversation.'], 403);
            }
            abort(403, 'Unauthorized access to customer conversation.');
        }

        $validated = $request->validate([
            'message' => ['nullable', 'string', 'max:5000'],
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
                $attachments[] = [
                    'name' => $file->getClientOriginalName(),
                    'url' => Storage::url($path),
                    'size' => $file->getSize(),
                    'mime' => $file->getMimeType(),
                    'is_image' => str_starts_with($file->getMimeType(), 'image/'),
                ];
            }
        }

        $msg = SupportMessage::create([
            'support_chat_id' => $chat->id,
            'sender_id' => $user->id,
            'sender_type' => 'customer_service', // vendor/agent response
            'message' => $messageText !== '' ? $messageText : null,
            'attachments' => !empty($attachments) ? $attachments : null,
        ]);

        $chat->update(['last_message_at' => now()]);

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => $msg->load('sender:id,name,role'),
                'chat_status' => $chat->status,
            ], 201);
        }

        return back()->with('success', 'Message sent to customer.');
    }
}
