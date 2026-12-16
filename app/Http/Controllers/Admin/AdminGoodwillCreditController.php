<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\GoodwillCreditRequest;
use App\Notifications\AdminAlertNotification;
use App\Notifications\CSAlertNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class AdminGoodwillCreditController extends Controller
{
    /**
     * Display all goodwill credit requests for admin inspection and approval.
     */
    public function index(Request $request): Response
    {
        $status = $request->query('status', 'pending');
        $search = $request->query('q');

        $query = GoodwillCreditRequest::with([
            'user:id,name,email,wallet_balance',
            'agent:id,name,email',
            'admin:id,name',
            'order:id,order_number,total,status',
            'supportChat:id,subject,category,status,priority',
            'supportChat.messages' => fn ($q) => $q->with('sender:id,name,role')->orderBy('created_at', 'asc'),
        ]);

        if ($status !== 'all' && in_array($status, ['pending', 'approved', 'rejected'])) {
            $query->where('status', $status);
        }

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('reason', 'like', "%{$search}%")
                    ->orWhere('notes', 'like', "%{$search}%")
                    ->orWhereHas('user', function ($uq) use ($search) {
                        $uq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%");
                    })
                    ->orWhereHas('agent', function ($aq) use ($search) {
                        $aq->where('name', 'like', "%{$search}%");
                    })
                    ->orWhereHas('order', function ($oq) use ($search) {
                        $oq->where('order_number', 'like', "%{$search}%");
                    });
            });
        }

        $requests = $query->latest()->paginate(15)->withQueryString();

        $stats = [
            'pending' => GoodwillCreditRequest::where('status', 'pending')->count(),
            'approved' => GoodwillCreditRequest::where('status', 'approved')->count(),
            'rejected' => GoodwillCreditRequest::where('status', 'rejected')->count(),
            'total' => GoodwillCreditRequest::count(),
            'total_approved_amount' => (float) GoodwillCreditRequest::where('status', 'approved')->sum('amount'),
        ];

        return Inertia::render('admin/goodwill-credits/index', [
            'creditRequests' => $requests,
            'stats' => $stats,
            'filters' => [
                'status' => $status,
                'q' => $search,
            ],
        ]);
    }

    /**
     * Approve a customer goodwill credit request, credit the customer wallet, and notify stakeholders.
     */
    public function approve(Request $request, GoodwillCreditRequest $creditRequest): RedirectResponse
    {
        if ($creditRequest->status !== 'pending') {
            return back()->with('error', 'This request has already been processed.');
        }

        $validated = $request->validate([
            'admin_notes' => ['nullable', 'string', 'max:1000'],
        ]);

        DB::transaction(function () use ($creditRequest, $validated) {
            $admin = auth()->user();

            $creditRequest->update([
                'status' => 'approved',
                'admin_id' => $admin->id,
                'admin_notes' => $validated['admin_notes'] ?? null,
                'reviewed_at' => now(),
            ]);

            // Credit the customer's wallet balance
            $customer = $creditRequest->user;
            if ($customer) {
                $customer->increment('wallet_balance', $creditRequest->amount);

                // Notify customer
                $customer->notify(new AdminAlertNotification(
                    type: 'wallet_credited',
                    title: 'Goodwill Credit Received',
                    message: "You have been credited \${$creditRequest->amount} to your store wallet balance for Ticket #{$creditRequest->support_chat_id}.",
                    url: '/wallet',
                    meta: ['chat_id' => $creditRequest->support_chat_id, 'amount' => $creditRequest->amount]
                ));
            }

            // Post system message into the chat
            $chat = $creditRequest->supportChat;
            if ($chat) {
                $chat->messages()->create([
                    'sender_type' => 'system',
                    'message' => "Goodwill wallet credit of \${$creditRequest->amount} was APPROVED by Admin {$admin->name}. Reason: {$creditRequest->reason}.",
                ]);
            }

            // Notify CS Agent
            $agent = $creditRequest->agent;
            if ($agent && $agent->id !== $admin->id) {
                $agent->notify(new CSAlertNotification(
                    type: 'goodwill_credit_approved',
                    title: "Goodwill Credit Approved (\${$creditRequest->amount})",
                    message: "Admin {$admin->name} approved your credit request for customer {$customer?->name}.",
                    url: "/cs/chats/{$creditRequest->support_chat_id}",
                    meta: ['chat_id' => $creditRequest->support_chat_id]
                ));
            }
        });

        return back()->with('success', "Goodwill credit of \${$creditRequest->amount} was successfully approved and credited to customer's wallet.");
    }

    /**
     * Reject a customer goodwill credit request with admin notes.
     */
    public function reject(Request $request, GoodwillCreditRequest $creditRequest): RedirectResponse
    {
        if ($creditRequest->status !== 'pending') {
            return back()->with('error', 'This request has already been processed.');
        }

        $validated = $request->validate([
            'admin_notes' => ['required', 'string', 'max:1000'],
        ]);

        DB::transaction(function () use ($creditRequest, $validated) {
            $admin = auth()->user();

            $creditRequest->update([
                'status' => 'rejected',
                'admin_id' => $admin->id,
                'admin_notes' => $validated['admin_notes'],
                'reviewed_at' => now(),
            ]);

            // Log internal note into the chat so CS agent is informed
            $chat = $creditRequest->supportChat;
            if ($chat) {
                $chat->messages()->create([
                    'sender_type' => 'system',
                    'is_internal_note' => true,
                    'message' => "Goodwill credit request of \${$creditRequest->amount} was REJECTED by Admin {$admin->name}. Note: {$validated['admin_notes']}",
                ]);
            }

            // Notify CS Agent
            $agent = $creditRequest->agent;
            if ($agent && $agent->id !== $admin->id) {
                $agent->notify(new CSAlertNotification(
                    type: 'goodwill_credit_rejected',
                    title: "Goodwill Credit Request Rejected",
                    message: "Admin {$admin->name} declined your credit request: {$validated['admin_notes']}",
                    url: "/cs/chats/{$creditRequest->support_chat_id}",
                    meta: ['chat_id' => $creditRequest->support_chat_id]
                ));
            }
        });

        return back()->with('success', 'Goodwill credit request was rejected.');
    }
}
