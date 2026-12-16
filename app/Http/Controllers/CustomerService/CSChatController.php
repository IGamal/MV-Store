<?php

namespace App\Http\Controllers\CustomerService;

use App\Http\Controllers\Controller;
use App\Models\GoodwillCreditRequest;
use App\Models\Order;
use App\Models\OrderDispute;
use App\Models\ReturnRequest;
use App\Models\SupportChat;
use App\Models\User;
use App\Notifications\AdminAlertNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class CSChatController extends Controller
{
    /**
     * Display the full support chat queue and all customer conversations.
     */
    public function index(Request $request): Response
    {
        $status = $request->query('status', 'all');
        $priority = $request->query('priority', 'all');
        $search = $request->query('q');

        $query = SupportChat::with([
            'user:id,name,email',
            'assignedAgent:id,name,email',
            'order:id,order_number,status,total',
            'order.items.product:id,name,price,slug',
            'order.items.vendor:id,name',
            'order.items.store:id,name,slug',
            'messages' => fn ($q) => $q->latest()->take(1),
        ]);

        if ($status === 'unassigned') {
            $query->whereNull('assigned_to')->whereIn('status', ['open', 'in_progress']);
        } elseif ($status === 'open') {
            $query->where('status', 'open');
        } elseif ($status === 'in_progress') {
            $query->where('status', 'in_progress');
        } elseif ($status === 'mine') {
            $query->where('assigned_to', auth()->id())->whereIn('status', ['open', 'in_progress']);
        } elseif ($status === 'resolved') {
            $query->where('status', 'resolved');
        } elseif ($status === 'closed') {
            $query->where('status', 'closed');
        }

        if ($priority !== 'all' && in_array($priority, ['low', 'medium', 'high', 'urgent'])) {
            $query->where('priority', $priority);
        }

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('subject', 'like', "%{$search}%")
                    ->orWhere('guest_name', 'like', "%{$search}%")
                    ->orWhere('guest_email', 'like', "%{$search}%")
                    ->orWhereHas('user', function ($uq) use ($search) {
                        $uq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%");
                    })
                    ->orWhereHas('order', function ($oq) use ($search) {
                        $oq->where('order_number', 'like', "%{$search}%");
                    });
            });
        }

        $chats = $query->orderByRaw("CASE 
                WHEN priority = 'urgent' THEN 1 
                WHEN priority = 'high' THEN 2 
                WHEN priority = 'medium' THEN 3 
                ELSE 4 
            END ASC")
            ->orderBy('last_message_at', 'desc')
            ->orderBy('created_at', 'desc')
            ->paginate(15)
            ->withQueryString();

        $stats = [
            'total' => SupportChat::count(),
            'unassigned' => SupportChat::whereNull('assigned_to')->whereIn('status', ['open', 'in_progress'])->count(),
            'open' => SupportChat::where('status', 'open')->count(),
            'in_progress' => SupportChat::where('status', 'in_progress')->count(),
            'mine' => SupportChat::where('assigned_to', auth()->id())->whereIn('status', ['open', 'in_progress'])->count(),
            'resolved' => SupportChat::where('status', 'resolved')->count(),
        ];

        return Inertia::render('cs/chats/index', [
            'chats' => $chats,
            'stats' => $stats,
            'filters' => [
                'status' => $status,
                'priority' => $priority,
                'q' => $search,
            ],
        ]);
    }

    /**
     * Show a specific chat thread with user and order context.
     */
    public function show(SupportChat $chat): Response
    {
        $chat->load([
            'user:id,name,email,wallet_balance,loyalty_points,created_at',
            'assignedAgent:id,name,email',
            'order.items.product:id,name,price,slug',
            'order.items.vendor:id,name',
            'order.items.store:id,name,slug',
            'messages.sender:id,name,role',
            'goodwillCreditRequests.admin:id,name',
            'goodwillCreditRequests.agent:id,name',
        ]);

        // Customer 360 Profile metrics
        $customer360 = null;
        if ($chat->user) {
            $customer = $chat->user;
            $lifetimeSpent = (float) Order::where('user_id', $customer->id)
                ->whereIn('payment_status', ['paid', 'completed'])
                ->sum('total');
            $ordersCount = Order::where('user_id', $customer->id)->count();
            $returnsCount = ReturnRequest::where('user_id', $customer->id)->count();
            $disputesCount = OrderDispute::where('user_id', $customer->id)->count();

            $tier = 'Bronze';
            if ($lifetimeSpent >= 2500 || ($customer->loyalty_points ?? 0) >= 5000) {
                $tier = 'VIP Platinum';
            } elseif ($lifetimeSpent >= 1000 || ($customer->loyalty_points ?? 0) >= 2000) {
                $tier = 'Gold';
            } elseif ($lifetimeSpent >= 300 || ($customer->loyalty_points ?? 0) >= 500) {
                $tier = 'Silver';
            }

            $customer360 = [
                'lifetime_spent' => $lifetimeSpent,
                'orders_count' => $ordersCount,
                'returns_count' => $returnsCount,
                'disputes_count' => $disputesCount,
                'wallet_balance' => (float) ($customer->wallet_balance ?? 0),
                'loyalty_points' => (int) ($customer->loyalty_points ?? 0),
                'loyalty_tier' => $tier,
                'member_since' => $customer->created_at?->format('M Y'),
            ];
        }

        // Mark unread user messages as read
        $chat->messages()
            ->where('sender_type', 'user')
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        // Mark related notifications for this chat as read for current user
        if (auth()->check()) {
            auth()->user()->unreadNotifications()
                ->where('data->meta->chat_id', $chat->id)
                ->update(['read_at' => now()]);
        }

        return Inertia::render('cs/chats/show', [
            'chat' => $chat,
            'customer360' => $customer360,
            'goodwillCredits' => $chat->goodwillCreditRequests,
        ]);
    }

    /**
     * Reply to the support chat as customer service or leave an internal note.
     */
    public function reply(Request $request, SupportChat $chat): RedirectResponse|JsonResponse
    {
        $validated = $request->validate([
            'message' => ['nullable', 'string', 'max:5000'],
            'files' => ['nullable', 'array', 'max:10'],
            'files.*' => ['file', 'max:15360'],
            'is_internal_note' => ['nullable', 'boolean'],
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

        $isInternal = (bool) ($validated['is_internal_note'] ?? false);

        $msg = $chat->messages()->create([
            'sender_id' => auth()->id(),
            'sender_type' => 'customer_service',
            'message' => $messageText !== '' ? $messageText : null,
            'attachments' => !empty($attachments) ? $attachments : null,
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

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => $msg->load('sender:id,name,role'),
                'chat_status' => $chat->status,
            ], 201);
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

    /**
     * Request a customer goodwill wallet credit requiring Admin approval.
     */
    public function requestGoodwillCredit(Request $request, SupportChat $chat): RedirectResponse|JsonResponse
    {
        if (! $chat->user_id) {
            $msg = 'Goodwill credit can only be requested for registered customer accounts.';
            return $request->wantsJson() ? response()->json(['error' => $msg], 422) : back()->with('error', $msg);
        }

        // Check if there is already a pending credit request for this chat
        $existingPending = $chat->goodwillCreditRequests()->where('status', 'pending')->first();
        if ($existingPending) {
            $msg = 'There is already a pending goodwill credit request for this chat awaiting admin review.';
            return $request->wantsJson() ? response()->json(['error' => $msg], 422) : back()->with('error', $msg);
        }

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.5', 'max:500'],
            'reason' => ['required', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $credit = GoodwillCreditRequest::create([
            'support_chat_id' => $chat->id,
            'user_id' => $chat->user_id,
            'agent_id' => auth()->id(),
            'order_id' => $chat->order_id,
            'amount' => $validated['amount'],
            'reason' => $validated['reason'],
            'notes' => $validated['notes'] ?? null,
            'status' => 'pending',
        ]);

        // Post internal note in the support chat
        $agentName = auth()->user()->name;
        $chat->messages()->create([
            'sender_id' => auth()->id(),
            'sender_type' => 'customer_service',
            'is_internal_note' => true,
            'message' => "Requested \${$credit->amount} Goodwill Wallet Credit for customer (Pending Admin Approval). Reason: {$credit->reason}." . ($credit->notes ? " Notes: {$credit->notes}" : ''),
        ]);

        // Notify admins about the pending goodwill request
        $admins = User::where('role', User::ROLE_ADMIN)->get();
        foreach ($admins as $admin) {
            $admin->notify(new AdminAlertNotification(
                type: 'goodwill_credit_pending',
                title: "Goodwill Credit Request (\${$credit->amount})",
                message: "Agent {$agentName} requested \${$credit->amount} credit for customer {$chat->user?->name}. Review required.",
                url: '/admin/goodwill-credits?status=pending',
                meta: ['credit_id' => $credit->id, 'chat_id' => $chat->id]
            ));
        }

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'credit' => $credit->load('agent:id,name'),
                'message' => 'Goodwill credit requested and submitted for admin review.',
            ], 201);
        }

        return back()->with('success', 'Goodwill credit requested and submitted to admin for review.');
    }

    /**
     * Automatically distribute unassigned open tickets round-robin to currently online CS agents.
     */
    public function autoAssignQueue(Request $request): RedirectResponse
    {
        $unassignedChats = SupportChat::whereNull('assigned_to')
            ->where('status', 'open')
            ->orderByRaw("CASE 
                WHEN priority = 'urgent' THEN 1 
                WHEN priority = 'high' THEN 2 
                WHEN priority = 'medium' THEN 3 
                ELSE 4 
            END ASC")
            ->orderBy('created_at', 'asc')
            ->get();

        if ($unassignedChats->isEmpty()) {
            return back()->with('status', 'No unassigned open tickets to distribute.');
        }

        // Prefer online agents; fallback to any CS agent if none are online
        $availableAgents = User::where('role', User::ROLE_CUSTOMER_SERVICE)
            ->where('cs_status', 'online')
            ->get();

        if ($availableAgents->isEmpty()) {
            $availableAgents = User::where('role', User::ROLE_CUSTOMER_SERVICE)->get();
        }

        if ($availableAgents->isEmpty()) {
            return back()->with('error', 'No customer service agents are available for auto-assignment.');
        }

        $agentCount = $availableAgents->count();
        $assignedCount = 0;

        foreach ($unassignedChats as $index => $chat) {
            $agent = $availableAgents[$index % $agentCount];
            $chat->update([
                'assigned_to' => $agent->id,
            ]);

            $chat->messages()->create([
                'sender_type' => 'system',
                'message' => "Ticket automatically routed and assigned to agent {$agent->name}.",
            ]);

            $assignedCount++;
        }

        return back()->with('success', "Successfully distributed {$assignedCount} tickets among {$agentCount} customer service agents.");
    }
}
