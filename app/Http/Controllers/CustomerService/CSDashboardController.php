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
     * Display the Customer Service Dashboard & Live Chats Queue.
     */
    public function index(Request $request): Response
    {
        $status = $request->query('status', 'all');
        $priority = $request->query('priority', 'all');
        $search = $request->query('q');

        $query = SupportChat::with([
            'user:id,name,email',
            'assignedAgent:id,name',
            'order:id,order_number,status,total',
            'messages' => fn ($q) => $q->latest()->take(1),
        ]);

        if ($status === 'open') {
            $query->where('status', 'open');
        } elseif ($status === 'in_progress') {
            $query->where('status', 'in_progress');
        } elseif ($status === 'resolved') {
            $query->where('status', 'resolved');
        } elseif ($status === 'closed') {
            $query->where('status', 'closed');
        } elseif ($status === 'mine') {
            $query->where('assigned_to', auth()->id())->whereIn('status', ['open', 'in_progress']);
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

        $stats = [
            'open' => SupportChat::where('status', 'open')->count(),
            'in_progress' => SupportChat::where('status', 'in_progress')->count(),
            'resolved' => SupportChat::where('status', 'resolved')->count(),
            'total' => SupportChat::count(),
            'mine' => SupportChat::where('assigned_to', auth()->id())->whereIn('status', ['open', 'in_progress'])->count(),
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
}
