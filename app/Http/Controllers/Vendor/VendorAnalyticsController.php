<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use App\Models\OrderItem;
use App\Models\ReturnRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class VendorAnalyticsController extends Controller
{
    /**
     * Display performance analytics and business metrics for the vendor.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id');
        $activeStore = $user->store ?? $user->stores()->first();

        // 1. Overall Financials
        $deliveredItems = OrderItem::whereIn('store_id', $storeIds)
            ->where('fulfillment_status', 'delivered');

        $totalRevenue = (float) $deliveredItems->sum('vendor_earning');
        $totalOrdersCount = (int) OrderItem::whereIn('store_id', $storeIds)->distinct('order_id')->count('order_id');
        $totalUnitsSold = (int) OrderItem::whereIn('store_id', $storeIds)->whereNotIn('fulfillment_status', ['cancelled', 'refunded'])->sum('quantity');

        $averageOrderValue = $totalOrdersCount > 0 ? round($totalRevenue / $totalOrdersCount, 2) : 0.00;

        // 2. Return Rate %
        $totalReturnsCount = ReturnRequest::whereIn('store_id', $storeIds)->count();
        $returnRatePercentage = $totalOrdersCount > 0 ? round(($totalReturnsCount / $totalOrdersCount) * 100, 1) : 0.0;

        // 3. Last 6 Months Revenue Timeline
        $sixMonthsAgo = Carbon::now()->subMonths(5)->startOfMonth();
        $driver = DB::getDriverName();
        $monthExpr = $driver === 'sqlite'
            ? "strftime('%Y-%m', created_at)"
            : "DATE_FORMAT(created_at, '%Y-%m')";

        $monthlyRevenue = OrderItem::whereIn('store_id', $storeIds)
            ->where('created_at', '>=', $sixMonthsAgo)
            ->whereNotIn('fulfillment_status', ['cancelled', 'refunded'])
            ->selectRaw("{$monthExpr} as month, SUM(vendor_earning) as revenue, COUNT(id) as items_count")
            ->groupBy('month')
            ->orderBy('month')
            ->get()
            ->keyBy('month');

        // Fill all 6 months even if zero
        $timeline = [];
        for ($i = 5; $i >= 0; $i--) {
            $monthKey = Carbon::now()->subMonths($i)->format('Y-m');
            $label = Carbon::now()->subMonths($i)->format('M Y');
            $record = $monthlyRevenue->get($monthKey);

            $timeline[] = [
                'month' => $monthKey,
                'label' => $label,
                'revenue' => (float) ($record->revenue ?? 0),
                'items_count' => (int) ($record->items_count ?? 0),
            ];
        }

        // 4. Top 5 Selling Products
        $topProducts = OrderItem::whereIn('store_id', $storeIds)
            ->whereNotIn('fulfillment_status', ['cancelled', 'refunded'])
            ->select('product_id', 'product_name', DB::raw('SUM(quantity) as units_sold'), DB::raw('SUM(price * quantity) as gross_sales'), DB::raw('SUM(vendor_earning) as net_earnings'))
            ->groupBy('product_id', 'product_name')
            ->orderByDesc('units_sold')
            ->take(5)
            ->get();

        // 5. Fulfillment Status Breakdown
        $statusCounts = OrderItem::whereIn('store_id', $storeIds)
            ->select('fulfillment_status', DB::raw('COUNT(*) as count'))
            ->groupBy('fulfillment_status')
            ->pluck('count', 'fulfillment_status')
            ->toArray();

        return Inertia::render('vendor/analytics/index', [
            'stores' => $user->stores()->get(['id', 'name', 'slug', 'balance']),
            'activeStore' => $activeStore,
            'kpis' => [
                'totalRevenue' => $totalRevenue,
                'availableBalance' => (float) ($activeStore?->balance ?? 0),
                'totalOrders' => $totalOrdersCount,
                'unitsSold' => $totalUnitsSold,
                'averageOrderValue' => $averageOrderValue,
                'returnRatePercentage' => $returnRatePercentage,
                'totalReturns' => $totalReturnsCount,
            ],
            'timeline' => $timeline,
            'topProducts' => $topProducts,
            'fulfillmentBreakdown' => [
                'pending' => $statusCounts['pending'] ?? 0,
                'processing' => $statusCounts['processing'] ?? 0,
                'shipped' => $statusCounts['shipped'] ?? 0,
                'delivered' => $statusCounts['delivered'] ?? 0,
                'cancelled' => $statusCounts['cancelled'] ?? 0,
                'refunded' => $statusCounts['refunded'] ?? 0,
            ],
        ]);
    }
}
