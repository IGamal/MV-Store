<?php

namespace App\Http\Controllers\CustomerService;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\ReturnRequest;
use App\Models\SupportChat;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CSAnalyticsController extends Controller
{
    /**
     * Display Customer Service Performance & CSAT Analytics.
     */
    public function index(Request $request): Response
    {
        $agentId = auth()->id();

        // 1. CSAT Satisfaction Analytics
        $ratedChats = SupportChat::whereNotNull('rating');
        $totalRatings = (clone $ratedChats)->count();
        $averageRating = $totalRatings > 0 ? round((float) (clone $ratedChats)->avg('rating'), 2) : 5.0;
        $positiveRatings = (clone $ratedChats)->where('rating', '>=', 4)->count();
        $satisfactionRate = $totalRatings > 0 ? round(($positiveRatings / $totalRatings) * 100, 1) : 100.0;

        $ratingBreakdown = [
            5 => (clone $ratedChats)->where('rating', 5)->count(),
            4 => (clone $ratedChats)->where('rating', 4)->count(),
            3 => (clone $ratedChats)->where('rating', 3)->count(),
            2 => (clone $ratedChats)->where('rating', 2)->count(),
            1 => (clone $ratedChats)->where('rating', 1)->count(),
        ];

        // 2. Volume & Resolution KPIs
        $totalChats = SupportChat::count();
        $resolvedChats = SupportChat::where('status', 'resolved')->count();
        $resolvedThisWeek = SupportChat::where('status', 'resolved')->where('updated_at', '>=', now()->startOfWeek())->count();
        $resolvedThisMonth = SupportChat::where('status', 'resolved')->where('updated_at', '>=', now()->startOfMonth())->count();
        $resolutionRate = $totalChats > 0 ? round(($resolvedChats / $totalChats) * 100, 1) : 0.0;

        // 3. Agent's Personal Performance
        $myChats = SupportChat::where('assigned_to', $agentId);
        $myTotal = (clone $myChats)->count();
        $myResolved = (clone $myChats)->where('status', 'resolved')->count();
        $myActive = (clone $myChats)->whereIn('status', ['open', 'in_progress'])->count();
        $myRated = (clone $myChats)->whereNotNull('rating');
        $myTotalRatings = (clone $myRated)->count();
        $myAverageRating = $myTotalRatings > 0 ? round((float) (clone $myRated)->avg('rating'), 2) : 5.0;

        // 4. Category & Priority Distributions
        $categories = SupportChat::selectRaw('category, count(*) as count')
            ->groupBy('category')
            ->orderByDesc('count')
            ->get()
            ->map(fn ($r) => [
                'name' => $r->category ?: 'general',
                'count' => $r->count,
            ]);

        $priorities = SupportChat::selectRaw('priority, count(*) as count')
            ->groupBy('priority')
            ->get()
            ->pluck('count', 'priority')
            ->toArray();

        // 5. Recent Customer Feedback & Reviews
        $recentFeedback = SupportChat::with(['user:id,name,email', 'assignedAgent:id,name'])
            ->whereNotNull('rating')
            ->latest('rated_at')
            ->take(10)
            ->get()
            ->map(fn ($c) => [
                'id' => $c->id,
                'subject' => $c->subject,
                'rating' => $c->rating,
                'feedback' => $c->feedback,
                'customer_name' => $c->user?->name ?: ($c->guest_name ?: 'Customer'),
                'agent_name' => $c->assignedAgent?->name ?: 'Unassigned',
                'rated_at' => ($c->rated_at ?? $c->updated_at)?->locale($request->cookie('locale') ?? app()->getLocale())->diffForHumans(),
            ]);

        // 6. Online CS Agents Team
        $onlineAgentsCount = User::where('role', User::ROLE_CUSTOMER_SERVICE)->where('cs_status', 'online')->count();
        $totalAgentsCount = User::where('role', User::ROLE_CUSTOMER_SERVICE)->count();

        return Inertia::render('cs/analytics/index', [
            'metrics' => [
                'csat' => [
                    'average_rating' => $averageRating,
                    'total_ratings' => $totalRatings,
                    'satisfaction_rate' => $satisfactionRate,
                    'rating_breakdown' => $ratingBreakdown,
                ],
                'resolution' => [
                    'total_chats' => $totalChats,
                    'resolved_chats' => $resolvedChats,
                    'resolved_this_week' => $resolvedThisWeek,
                    'resolved_this_month' => $resolvedThisMonth,
                    'resolution_rate' => $resolutionRate,
                ],
                'my_performance' => [
                    'total' => $myTotal,
                    'resolved' => $myResolved,
                    'active' => $myActive,
                    'average_rating' => $myAverageRating,
                    'total_ratings' => $myTotalRatings,
                ],
                'categories' => $categories,
                'priorities' => $priorities,
                'recent_feedback' => $recentFeedback,
                'team' => [
                    'online_count' => $onlineAgentsCount,
                    'total_count' => $totalAgentsCount,
                ],
            ],
        ]);
    }
}
