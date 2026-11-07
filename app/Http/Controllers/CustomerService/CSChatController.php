<?php

namespace App\Http\Controllers\CustomerService;

use App\Http\Controllers\Controller;
use App\Models\SupportChat;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CSChatController extends Controller
{
    /**
     * Show a specific chat thread with user and order context.
     */
    public function show(SupportChat $chat): Response
    {
        $chat->load([
            'user:id,name,email,created_at',
            'assignedAgent:id,name,email',
            'order.items.product:id,name,price,slug',
            'order.items.vendor:id,name',
            'messages.sender:id,name,role',
        ]);

        // Mark unread user messages as read
        $chat->messages()
            ->where('sender_type', 'user')
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return Inertia::render('cs/chats/show', [
            'chat' => $chat,
        ]);
    }

    /**
     * Reply to the support chat as customer service or leave an internal note.
     */
    public function reply(Request $request, SupportChat $chat): RedirectResponse
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'max:5000'],
            'is_internal_note' => ['nullable', 'boolean'],
        ]);

        $isInternal = (bool) ($validated['is_internal_note'] ?? false);

        $chat->messages()->create([
            'sender_id' => auth()->id(),
            'sender_type' => 'customer_service',
            'message' => $validated['message'],
            'is_internal_note' => $isInternal,
        ]);

        if (! $isInternal) {
            // Auto advance open ticket to in_progress
            if ($chat->status === 'open') {
                $chat->status = 'in_progress';
            }

            // Assign to replying agent if currently unassigned
            if (! $chat->assigned_to) {
                $chat->assigned_to = auth()->id();
            }

            $chat->last_message_at = now();
            $chat->save();
        }

        return back()->with('success', $isInternal ? 'Internal note added.' : 'Reply sent successfully.');
    }

    /**
     * Update the chat ticket status.
     */
    public function updateStatus(Request $request, SupportChat $chat): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:open,in_progress,resolved,closed'],
        ]);

        $oldStatus = $chat->status;
        $newStatus = $validated['status'];

        if ($oldStatus !== $newStatus) {
            $chat->update(['status' => $newStatus]);

            $chat->messages()->create([
                'sender_type' => 'system',
                'message' => "Ticket status changed from {$oldStatus} to {$newStatus} by ".auth()->user()->name.'.',
            ]);
        }

        return back()->with('success', "Chat status updated to {$newStatus}.");
    }

    /**
     * Assign the support chat to the currently logged in customer service agent.
     */
    public function assign(Request $request, SupportChat $chat): RedirectResponse
    {
        $chat->update([
            'assigned_to' => auth()->id(),
        ]);

        $chat->messages()->create([
            'sender_type' => 'system',
            'message' => 'Ticket assigned to agent '.auth()->user()->name.'.',
        ]);

        return back()->with('success', 'Ticket assigned to you successfully.');
    }
}
