import React from 'react';
import { Head, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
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
        refunded?: number;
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
    const { isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();

    // Calculate maximum revenue for bar scaling
    const maxRevenue = Math.max(...timeline.map((item) => item.revenue), 100);

    const totalFulfillmentItems =
        (fulfillmentBreakdown.pending || 0) +
        (fulfillmentBreakdown.processing || 0) +
        (fulfillmentBreakdown.shipped || 0) +
        (fulfillmentBreakdown.delivered || 0) +
        (fulfillmentBreakdown.cancelled || 0) +
        (fulfillmentBreakdown.refunded || 0);

    return (
        <PanelLayout variant="vendor" title={isRtl ? 'تحليلات المتجر' : 'Store Analytics'}>
            <Head title={isRtl ? 'تحليلات الأداء - بوابة التاجر' : 'Performance Analytics - Vendor Portal'} />

            <div className="space-y-6 max-w-7xl mx-auto pb-12">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <BarChart3 className="size-6 text-primary" />
                            <span>{isRtl ? 'تحليلات الأداء والمتجر' : 'Performance & Store Analytics'}</span>
                        </h1>
                        <p className="text-xs text-muted-foreground mt-1">
                            {isRtl
                                ? 'تتبع مسار الإيرادات، صحة تنفيذ الطلبات، المنتجات الأكثر مبيعاً، وطلبات الإرجاع.'
                                : 'Track revenue trends, order fulfillment health, best-selling catalog items, and customer returns.'}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button asChild size="sm" variant="outline" className="gap-1.5 text-xs cursor-pointer">
                            <Link href="/vendor/payouts">
                                <Wallet className="size-3.5 text-primary" />
                                <span>{isRtl ? 'طلب سحب أرباح' : 'Request Payout'}</span>
                            </Link>
                        </Button>
                        <Button asChild size="sm" className="gap-1.5 text-xs cursor-pointer">
                            <Link href="/vendor/products">
                                <Package className="size-3.5" />
                                <span>{isRtl ? 'إدارة المنتجات' : 'Manage Products'}</span>
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* 5 KPI Metric Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    {/* Total Net Revenue */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs relative overflow-hidden text-start">
                        <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                            <span>{isRtl ? 'صافي الإيرادات' : 'Net Revenue'}</span>
                            <DollarSign className="size-4 text-emerald-500" />
                        </div>
                        <div className="text-2xl font-bold text-foreground mt-2">
                            {format(kpis.totalRevenue || 0)}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
                            <TrendingUp className="size-3 text-emerald-500" />
                            <span>{isRtl ? 'إجمالي حصة المتجر مدى الحياة' : 'Lifetime vendor share'}</span>
                        </p>
                    </div>

                    {/* Available Payout Balance */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs relative overflow-hidden text-start">
                        <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                            <span>{isRtl ? 'الرصيد المتاح' : 'Available Balance'}</span>
                            <Wallet className="size-4 text-primary" />
                        </div>
                        <div className="text-2xl font-bold text-primary mt-2">
                            {format(kpis.availableBalance || 0)}
                        </div>
                        <div className="mt-1">
                            <Link href="/vendor/payouts" className="text-[11px] font-semibold text-primary hover:underline inline-flex items-center gap-0.5">
                                <span>{isRtl ? 'سحب الأموال' : 'Withdraw funds'}</span>
                                <ArrowUpRight className="size-3" />
                            </Link>
                        </div>
                    </div>

                    {/* Total Orders & Units */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs text-start">
                        <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                            <span>{isRtl ? 'الطلبات المقدمة' : 'Orders Placed'}</span>
                            <ShoppingCart className="size-4 text-blue-500" />
                        </div>
                        <div className="text-2xl font-bold text-foreground mt-2">
                            {kpis.totalOrders}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">
                            {isRtl ? `إجمالي ${kpis.unitsSold} قطعة مباعة` : `${kpis.unitsSold} total units sold`}
                        </p>
                    </div>

                    {/* Average Order Value */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs text-start">
                        <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                            <span>{isRtl ? 'متوسط قيمة الطلب' : 'Avg. Order Value'}</span>
                            <TrendingUp className="size-4 text-purple-500" />
                        </div>
                        <div className="text-2xl font-bold text-foreground mt-2">
                            {format(kpis.averageOrderValue || 0)}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">
                            {isRtl ? 'لكل سلة مشتريات' : 'Per transaction basket'}
                        </p>
                    </div>

                    {/* Return Rate % */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs text-start">
                        <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                            <span>{isRtl ? 'معدل الإرجاع' : 'Return Rate'}</span>
                            <RotateCcw className="size-4 text-amber-500" />
                        </div>
                        <div className="text-2xl font-bold text-foreground mt-2">
                            {kpis.returnRatePercentage}%
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">
                            {isRtl ? `تم تسجيل ${kpis.totalReturns} إرجاع للعملاء` : `${kpis.totalReturns} customer returns logged`}
                        </p>
                    </div>
                </div>

                {/* Middle Grid: Revenue Bar Timeline & Fulfillment Status Breakdown */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Revenue Timeline (2 cols) */}
                    <div className="lg:col-span-2 rounded-2xl border border-border/70 bg-card p-6 shadow-xs space-y-4 text-start">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                    <TrendingUp className="size-4 text-primary" />
                                    <span>{isRtl ? 'مسار الإيرادات (آخر 6 أشهر)' : 'Revenue Trend (Last 6 Months)'}</span>
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    {isRtl ? 'صافي الأرباح الشهرية عبر المتاجر' : 'Monthly net earnings across storefronts'}
                                </p>
                            </div>
                            <Badge variant="outline" className="text-xs font-mono">
                                {isRtl ? '6 أشهر' : '6 Months'}
                            </Badge>
                        </div>

                        {/* Visual Bar Chart */}
                        <div className="pt-6 pb-2">
                            <div className="grid grid-cols-6 gap-2 sm:gap-6 items-end h-48 border-b border-border/60 pb-2">
                                {timeline.map((item) => {
                                    const heightPercent = maxRevenue > 0
                                        ? Math.max(Math.round((item.revenue / maxRevenue) * 100), 4)
                                        : 4;
                                    const displayLabel = isRtl && item.month
                                        ? new Date(`${item.month}-01T00:00:00`).toLocaleDateString('ar-EG', { month: 'short' })
                                        : item.label;

                                    return (
                                        <div key={item.month} className="flex flex-col items-center gap-1.5 h-full justify-end group min-w-0">
                                            {/* Tooltip on hover */}
                                            <div className="text-[10px] font-bold text-foreground opacity-75 group-hover:opacity-100 transition-opacity shrink-0">
                                                {format(item.revenue)}
                                            </div>

                                            {/* Bar container */}
                                            <div className="w-full max-w-[42px] bg-muted/40 rounded-t-lg relative flex items-end overflow-hidden flex-1 min-h-0">
                                                <div
                                                    style={{ height: `${heightPercent}%` }}
                                                    className="w-full bg-linear-to-t from-primary/80 to-primary rounded-t-lg transition-all duration-500 group-hover:from-primary group-hover:to-primary/90"
                                                />
                                            </div>

                                            {/* Month Label */}
                                            <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground truncate w-full text-center shrink-0">
                                                {displayLabel}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* Fulfillment Health Breakdown (1 col) */}
                    <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs space-y-4 text-start">
                        <div>
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <Layers className="size-4 text-primary" />
                                <span>{isRtl ? 'صحة تنفيذ الطلبات' : 'Fulfillment Health'}</span>
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                {isRtl ? 'عناصر الطلبات مجمعة حسب دورة حياة التوصيل الحالية' : 'Order items grouped by current delivery lifecycle'}
                            </p>
                        </div>

                        <div className="space-y-3 pt-2">
                            {[
                                {
                                    label: isRtl ? 'تم التوصيل' : 'Delivered',
                                    count: fulfillmentBreakdown.delivered || 0,
                                    icon: CheckCircle2,
                                    color: 'text-emerald-500',
                                    bgColor: 'bg-emerald-500',
                                },
                                {
                                    label: isRtl ? 'تم الشحن (في الطريق)' : 'Shipped (In Transit)',
                                    count: fulfillmentBreakdown.shipped || 0,
                                    icon: Truck,
                                    color: 'text-purple-500',
                                    bgColor: 'bg-purple-500',
                                },
                                {
                                    label: isRtl ? 'قيد المعالجة' : 'Processing',
                                    count: fulfillmentBreakdown.processing || 0,
                                    icon: Clock,
                                    color: 'text-blue-500',
                                    bgColor: 'bg-blue-500',
                                },
                                {
                                    label: isRtl ? 'في انتظار التنفيذ' : 'Pending Fulfillment',
                                    count: fulfillmentBreakdown.pending || 0,
                                    icon: Clock,
                                    color: 'text-amber-500',
                                    bgColor: 'bg-amber-500',
                                },
                                {
                                    label: isRtl ? 'ملغي' : 'Cancelled',
                                    count: fulfillmentBreakdown.cancelled || 0,
                                    icon: XCircle,
                                    color: 'text-red-500',
                                    bgColor: 'bg-red-500',
                                },
                                {
                                    label: isRtl ? 'مسترجع' : 'Refunded',
                                    count: fulfillmentBreakdown.refunded || 0,
                                    icon: RotateCcw,
                                    color: 'text-slate-500',
                                    bgColor: 'bg-slate-500',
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
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs text-start">
                    <div className="p-5 border-b border-border/60 flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <Package className="size-4 text-primary" />
                                <span>{isRtl ? 'أفضل 5 منتجات مبيعاً' : 'Top 5 Best-Selling Products'}</span>
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                {isRtl ? 'منتجات الكتالوج التي تحقق أعلى حجم مبيعات وأرباح' : 'Catalog products generating the highest volume and earnings'}
                            </p>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-start">
                            <thead className="bg-muted/40 border-b border-border/60 text-muted-foreground font-semibold uppercase text-[11px]">
                                <tr>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'الترتيب والمنتج' : 'Rank & Product'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'القطع المباعة' : 'Units Sold'}</th>
                                    <th className="py-3 px-4 text-end">{isRtl ? 'إجمالي المبيعات' : 'Gross Sales'}</th>
                                    <th className="py-3 px-4 text-end">{isRtl ? 'صافي الأرباح' : 'Net Earnings'}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {topProducts.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} className="py-8 text-center text-muted-foreground">
                                            {isRtl ? 'لا توجد بيانات مبيعات مسجلة بعد لمنتجات الكتالوج.' : 'No sales data recorded yet for catalog products.'}
                                        </td>
                                    </tr>
                                ) : (
                                    topProducts.map((prod, idx) => {
                                        const name = typeof prod.product_name === 'object'
                                            ? resolveBilingual(prod.product_name)
                                            : prod.product_name;

                                        return (
                                            <tr key={prod.product_id} className="hover:bg-muted/20 transition-colors">
                                                <td className="py-3.5 px-4 text-start">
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
                                                    {prod.units_sold} {isRtl ? 'قطعة' : 'units'}
                                                </td>
                                                <td className="py-3.5 px-4 text-end font-semibold text-muted-foreground">
                                                    {format(prod.gross_sales || 0)}
                                                </td>
                                                <td className="py-3.5 px-4 text-end font-extrabold text-emerald-600 dark:text-emerald-400 text-sm">
                                                    {format(prod.net_earnings || 0)}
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
