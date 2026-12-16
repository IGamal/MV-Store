<?php

namespace App\Http\Controllers\CustomerService;

use App\Http\Controllers\Controller;
use App\Models\SupportChat;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CSDashboardController extends Controller
{
    /**
     * Display the Customer Service Dashboard showing exclusively the chats accepted by this agent.
     */
    public function index(Request $request): Response
    {
        $status = $request->query('status', 'active');
        $priority = $request->query('priority', 'all');
        $search = $request->query('q');
        $agentId = auth()->id();

        // Dashboard displays strictly chats accepted / assigned to this CS agent
        $query = SupportChat::where('assigned_to', $agentId)
            ->with([
                'user:id,name,email',
                'assignedAgent:id,name,email',
                'order:id,order_number,status,total',
                'order.items.product:id,name,price,slug',
                'order.items.vendor:id,name',
                'order.items.store:id,name,slug',
                'messages' => fn ($q) => $q->latest()->take(1),
            ]);

        if ($status === 'active') {
            $query->whereIn('status', ['open', 'in_progress']);
        } elseif ($status === 'open') {
            $query->where('status', 'open');
        } elseif ($status === 'in_progress') {
            $query->where('status', 'in_progress');
        } elseif ($status === 'resolved') {
            $query->where('status', 'resolved');
        } elseif ($status === 'closed') {
            $query->where('status', 'closed');
        }
        // If $status === 'all', show all chats assigned to this agent (open, in_progress, resolved, closed)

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

        // Urgent and High priorities first, then latest activity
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

        $myChatsBase = SupportChat::where('assigned_to', $agentId);
        $stats = [
            'active' => (clone $myChatsBase)->whereIn('status', ['open', 'in_progress'])->count(),
            'in_progress' => (clone $myChatsBase)->where('status', 'in_progress')->count(),
            'open' => (clone $myChatsBase)->where('status', 'open')->count(),
            'resolved' => (clone $myChatsBase)->where('status', 'resolved')->count(),
            'total' => (clone $myChatsBase)->count(),
            'unassigned_queue' => SupportChat::whereNull('assigned_to')->whereIn('status', ['open', 'in_progress'])->count(),
            'global_open' => SupportChat::where('status', 'open')->count(),
            'global_total' => SupportChat::count(),
        ];

        return Inertia::render('cs/dashboard', [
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
     * Update the logged in CS agent's online availability status.
     */
    public function updateAgentStatus(Request $request): \Illuminate\Http\RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['nullable', 'in:online,away'],
            'cs_status' => ['nullable', 'in:online,away'],
        ]);

        $newStatus = $validated['status'] ?? $validated['cs_status'] ?? 'online';

        auth()->user()->update([
            'cs_status' => $newStatus,
        ]);

        return back()->with('success', "Your status is now {$newStatus}.");
    }
}
