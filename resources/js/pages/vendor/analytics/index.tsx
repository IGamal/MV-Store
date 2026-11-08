import React from 'react';
import { Head, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    BarChart3,
    TrendingUp,
    DollarSign,
    Package,
    ShoppingCart,
    RotateCcw,
    Wallet,
    ArrowUpRight,
    ArrowDownRight,
    Calendar,
    Layers,
    CheckCircle2,
    Clock,
    Truck,
    XCircle,
} from 'lucide-react';

interface AnalyticsProps {
    stores: Array<{
        id: number;
        name: { en: string; ar: string } | string;
        slug: string;
        balance: string | number;
    }>;
    activeStore?: {
        id: number;
        name: { en: string; ar: string } | string;
        slug: string;
        balance: string | number;
    } | null;
    kpis: {
        totalRevenue: number;
        availableBalance: number;
        totalOrders: number;
        unitsSold: number;
        averageOrderValue: number;
        returnRatePercentage: number;
        totalReturns: number;
    };
    timeline: Array<{
        month: string;
        label: string;
        revenue: number;
        items_count: number;
    }>;
    topProducts: Array<{
        product_id: number;
        product_name: { en: string; ar: string } | string;
        units_sold: number;
        gross_sales: number;
        net_earnings: number;
    }>;
    fulfillmentBreakdown: {
        pending: number;
        processing: number;
        shipped: number;
        delivered: number;
        cancelled: number;
    };
}

export default function VendorAnalytics({
    stores = [],
    activeStore,
    kpis,
    timeline = [],
    topProducts = [],
    fulfillmentBreakdown,
}: AnalyticsProps) {
    const { resolveBilingual } = useLocale();

    // Calculate maximum revenue for bar scaling
    const maxRevenue = Math.max(...timeline.map((item) => item.revenue), 100);

    const totalFulfillmentItems =
        (fulfillmentBreakdown.pending || 0) +
        (fulfillmentBreakdown.processing || 0) +
        (fulfillmentBreakdown.shipped || 0) +
        (fulfillmentBreakdown.delivered || 0) +
        (fulfillmentBreakdown.cancelled || 0);

    return (
        <PanelLayout variant="vendor" title="Store Analytics">
            <Head title="Performance Analytics - Vendor Portal" />

            <div className="space-y-6 max-w-7xl mx-auto pb-12">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <BarChart3 className="size-6 text-primary" />
                            <span>Performance & Store Analytics</span>
                        </h1>
                        <p className="text-xs text-muted-foreground mt-1">
                            Track revenue trends, order fulfillment health, best-selling catalog items, and customer returns.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <Link href="/vendor/payouts">
                            <Button size="sm" variant="outline" className="gap-1.5 text-xs">
                                <Wallet className="size-3.5 text-primary" />
                                <span>Request Payout</span>
                            </Button>
                        </Link>
                        <Link href="/vendor/products">
                            <Button size="sm" className="gap-1.5 text-xs">
                                <Package className="size-3.5" />
                                <span>Manage Products</span>
                            </Button>
                        </Link>
                    </div>
                </div>

                {/* 5 KPI Metric Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    {/* Total Net Revenue */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs relative overflow-hidden">
                        <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                            <span>Net Revenue</span>
                            <DollarSign className="size-4 text-emerald-500" />
                        </div>
                        <div className="text-2xl font-bold text-foreground mt-2">
                            ${Number(kpis.totalRevenue || 0).toFixed(2)}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
                            <TrendingUp className="size-3 text-emerald-500" />
                            <span>Lifetime vendor share</span>
                        </p>
                    </div>

                    {/* Available Payout Balance */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs relative overflow-hidden">
                        <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                            <span>Available Balance</span>
                            <Wallet className="size-4 text-primary" />
                        </div>
                        <div className="text-2xl font-bold text-primary mt-2">
                            ${Number(kpis.availableBalance || 0).toFixed(2)}
                        </div>
                        <div className="mt-1">
                            <Link href="/vendor/payouts" className="text-[11px] font-semibold text-primary hover:underline inline-flex items-center gap-0.5">
                                <span>Withdraw funds</span>
                                <ArrowUpRight className="size-3" />
                            </Link>
                        </div>
                    </div>

                    {/* Total Orders & Units */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
                        <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                            <span>Orders Placed</span>
                            <ShoppingCart className="size-4 text-blue-500" />
                        </div>
                        <div className="text-2xl font-bold text-foreground mt-2">
                            {kpis.totalOrders}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">
                            {kpis.unitsSold} total units sold
                        </p>
                    </div>

                    {/* Average Order Value */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
                        <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                            <span>Avg. Order Value</span>
                            <TrendingUp className="size-4 text-purple-500" />
                        </div>
                        <div className="text-2xl font-bold text-foreground mt-2">
                            ${Number(kpis.averageOrderValue || 0).toFixed(2)}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">Per transaction basket</p>
                    </div>

                    {/* Return Rate % */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
                        <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                            <span>Return Rate</span>
                            <RotateCcw className="size-4 text-amber-500" />
                        </div>
                        <div className="text-2xl font-bold text-foreground mt-2">
                            {kpis.returnRatePercentage}%
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">
                            {kpis.totalReturns} customer returns logged
                        </p>
                    </div>
                </div>

                {/* Middle Grid: Revenue Bar Timeline & Fulfillment Status Breakdown */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Revenue Timeline (2 cols) */}
                    <div className="lg:col-span-2 rounded-2xl border border-border/70 bg-card p-6 shadow-xs space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                    <TrendingUp className="size-4 text-primary" />
                                    <span>Revenue Trend (Last 6 Months)</span>
                                </h2>
                                <p className="text-xs text-muted-foreground">Monthly net earnings across storefronts</p>
                            </div>
                            <Badge variant="outline" className="text-xs font-mono">
                                6 Months
                            </Badge>
                        </div>

                        {/* Visual Bar Chart */}
                        <div className="pt-6 pb-2">
                            <div className="grid grid-cols-6 gap-3 sm:gap-6 items-end h-48 border-b border-border/60 pb-2">
                                {timeline.map((item, index) => {
                                    const heightPercent = maxRevenue > 0
                                        ? Math.max(Math.round((item.revenue / maxRevenue) * 100), 4)
                                        : 4;

                                    return (
                                        <div key={item.month} className="flex flex-col items-center gap-2 h-full justify-end group">
                                            {/* Tooltip on hover */}
                                            <div className="text-[10px] font-bold text-foreground opacity-70 group-hover:opacity-100 transition-opacity">
                                                ${Math.round(item.revenue)}
                                            </div>

                                            {/* Bar container */}
                                            <div className="w-full max-w-[42px] bg-muted/40 rounded-t-lg relative flex items-end overflow-hidden h-full">
                                                <div
                                                    style={{ height: `${heightPercent}%` }}
                                                    className="w-full bg-linear-to-t from-primary/80 to-primary rounded-t-lg transition-all duration-500 group-hover:from-primary group-hover:to-primary/90"
                                                />
                                            </div>

                                            {/* Month Label */}
                                            <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground truncate w-full text-center">
                                                {item.label}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* Fulfillment Health Breakdown (1 col) */}
                    <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs space-y-4">
                        <div>
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <Layers className="size-4 text-primary" />
                                <span>Fulfillment Health</span>
                            </h2>
                            <p className="text-xs text-muted-foreground">Order items grouped by current delivery lifecycle</p>
                        </div>

                        <div className="space-y-3 pt-2">
                            {[
                                {
                                    label: 'Delivered',
                                    count: fulfillmentBreakdown.delivered || 0,
                                    icon: CheckCircle2,
                                    color: 'text-emerald-500',
                                    bgColor: 'bg-emerald-500',
                                },
                                {
                                    label: 'Shipped (In Transit)',
                                    count: fulfillmentBreakdown.shipped || 0,
                                    icon: Truck,
                                    color: 'text-purple-500',
                                    bgColor: 'bg-purple-500',
                                },
                                {
                                    label: 'Processing',
                                    count: fulfillmentBreakdown.processing || 0,
                                    icon: Clock,
                                    color: 'text-blue-500',
                                    bgColor: 'bg-blue-500',
                                },
                                {
                                    label: 'Pending Fulfillment',
                                    count: fulfillmentBreakdown.pending || 0,
                                    icon: Clock,
                                    color: 'text-amber-500',
                                    bgColor: 'bg-amber-500',
                                },
                                {
                                    label: 'Cancelled',
                                    count: fulfillmentBreakdown.cancelled || 0,
                                    icon: XCircle,
                                    color: 'text-red-500',
                                    bgColor: 'bg-red-500',
                                },
                            ].map((row) => {
                                const Icon = row.icon;
                                const percent = totalFulfillmentItems > 0
                                    ? Math.round((row.count / totalFulfillmentItems) * 100)
                                    : 0;

                                return (
                                    <div key={row.label} className="space-y-1">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="flex items-center gap-1.5 text-muted-foreground font-medium">
                                                <Icon className={`size-3.5 ${row.color}`} />
                                                <span>{row.label}</span>
                                            </span>
                                            <span className="font-bold text-foreground">
                                                {row.count} ({percent}%)
                                            </span>
                                        </div>
                                        <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                                            <div
                                                className={`h-full rounded-full ${row.bgColor}`}
                                                style={{ width: `${percent}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Bottom: Top 5 Best Selling Products Table */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <div className="p-5 border-b border-border/60 flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <Package className="size-4 text-primary" />
                                <span>Top 5 Best-Selling Products</span>
                            </h2>
                            <p className="text-xs text-muted-foreground">Catalog products generating the highest volume and earnings</p>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-start">
                            <thead className="bg-muted/40 border-b border-border/60 text-muted-foreground font-semibold uppercase text-[11px]">
                                <tr>
                                    <th className="py-3 px-4 text-start">Rank & Product</th>
                                    <th className="py-3 px-4 text-center">Units Sold</th>
                                    <th className="py-3 px-4 text-end">Gross Sales</th>
                                    <th className="py-3 px-4 text-end">Net Earnings</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {topProducts.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} className="py-8 text-center text-muted-foreground">
                                            No sales data recorded yet for catalog products.
                                        </td>
                                    </tr>
                                ) : (
                                    topProducts.map((prod, idx) => {
                                        const name = typeof prod.product_name === 'object'
                                            ? resolveBilingual(prod.product_name)
                                            : prod.product_name;

                                        return (
                                            <tr key={prod.product_id} className="hover:bg-muted/20 transition-colors">
                                                <td className="py-3.5 px-4">
                                                    <div className="flex items-center gap-3">
                                                        <span className="flex items-center justify-center size-6 rounded-full bg-primary/10 text-primary font-bold text-xs shrink-0">
                                                            #{idx + 1}
                                                        </span>
                                                        <span className="font-bold text-foreground text-sm">
                                                            {name}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4 text-center font-bold">
                                                    {prod.units_sold} units
                                                </td>
                                                <td className="py-3.5 px-4 text-end font-semibold text-muted-foreground">
                                                    ${Number(prod.gross_sales || 0).toFixed(2)}
                                                </td>
                                                <td className="py-3.5 px-4 text-end font-extrabold text-emerald-600 dark:text-emerald-400 text-sm">
                                                    ${Number(prod.net_earnings || 0).toFixed(2)}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </PanelLayout>
    );
}
