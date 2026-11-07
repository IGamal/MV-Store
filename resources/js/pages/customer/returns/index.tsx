import { useState, useMemo } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
    RotateCcw,
    Package,
    Clock,
    CheckCircle2,
    Truck,
    AlertCircle,
    ChevronRight,
    ChevronLeft,
    Search,
    ShieldCheck,
    DollarSign,
    PackageCheck,
    HelpCircle,
    ArrowUpRight,
    XCircle,
    Calendar,
    ArrowRight,
} from 'lucide-react';

interface ReturnItemData {
    id: number;
    quantity: number;
    price: string | number;
    subtotal: string | number;
    condition: string;
    order_item?: {
        product?: {
            id: number;
            name: Record<string, string>;
            slug: string;
            thumbnail?: string | null;
        };
    };
}

interface ReturnRequestData {
    id: number;
    return_number: string;
    status: 'pending' | 'approved' | 'rejected' | 'in_transit' | 'received' | 'completed' | 'cancelled';
    reason: string;
    preferred_resolution: string;
    refund_amount: string | number;
    shipping_carrier?: string | null;
    tracking_number?: string | null;
    customer_notes?: string | null;
    vendor_notes?: string | null;
    requested_at?: string | null;
    created_at: string;
    order: {
        id: number;
        order_number: string;
        status: string;
        currency: string;
        total: string | number;
        created_at: string;
        delivered_at?: string | null;
    };
    store?: {
        id: number;
        name: Record<string, string>;
        slug: string;
        logo?: string | null;
    };
    items: ReturnItemData[];
}

interface EligibleOrderData {
    id: number;
    order_number: string;
    delivered_at?: string | null;
    days_remaining: number;
    total: number;
    currency: string;
    items_count: number;
}

interface ReturnsIndexProps {
    returns: {
        data: ReturnRequestData[];
        current_page: number;
        last_page: number;
        total: number;
        links: Array<{ url: string | null; label: string; active: boolean }>;
    };
    stats: {
        total: number;
        pending: number;
        approved: number;
        completed: number;
        refunded_amount: number;
    };
    eligibleOrders: EligibleOrderData[];
}

export default function CustomerReturnsIndex({ returns, stats, eligibleOrders }: ReturnsIndexProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const [selectedTab, setSelectedTab] = useState<string>('all');
    const [searchQuery, setSearchQuery] = useState<string>('');

    const ArrowIcon = isRtl ? ChevronLeft : ChevronRight;

    // Filter by tab and search
    const filteredReturns = useMemo(() => {
        return returns.data.filter((item) => {
            const matchesTab =
                selectedTab === 'all' ||
                (selectedTab === 'pending' && item.status === 'pending') ||
                (selectedTab === 'in_progress' && ['approved', 'in_transit', 'received'].includes(item.status)) ||
                (selectedTab === 'completed' && item.status === 'completed') ||
                (selectedTab === 'cancelled' && ['cancelled', 'rejected'].includes(item.status));

            const q = searchQuery.toLowerCase().trim();
            const matchesSearch =
                !q ||
                item.return_number.toLowerCase().includes(q) ||
                item.order?.order_number?.toLowerCase().includes(q) ||
                item.reason?.toLowerCase().includes(q);

            return matchesTab && matchesSearch;
        });
    }, [returns.data, selectedTab, searchQuery]);

    const getStatusBadge = (status: ReturnRequestData['status']) => {
        switch (status) {
            case 'completed':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 gap-1 px-2.5 py-0.5 text-xs font-semibold">
                        <CheckCircle2 className="size-3.5" />
                        <span>{t('returns.status_completed')}</span>
                    </Badge>
                );
            case 'approved':
                return (
                    <Badge variant="outline" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30 gap-1 px-2.5 py-0.5 text-xs font-semibold">
                        <ShieldCheck className="size-3.5" />
                        <span>{t('returns.status_approved')}</span>
                    </Badge>
                );
            case 'in_transit':
                return (
                    <Badge variant="outline" className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30 gap-1 px-2.5 py-0.5 text-xs font-semibold">
                        <Truck className="size-3.5" />
                        <span>{t('returns.status_in_transit')}</span>
                    </Badge>
                );
            case 'received':
                return (
                    <Badge variant="outline" className="bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/30 gap-1 px-2.5 py-0.5 text-xs font-semibold">
                        <PackageCheck className="size-3.5" />
                        <span>{t('returns.status_received')}</span>
                    </Badge>
                );
            case 'rejected':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30 gap-1 px-2.5 py-0.5 text-xs font-semibold">
                        <XCircle className="size-3.5" />
                        <span>{t('returns.status_rejected')}</span>
                    </Badge>
                );
            case 'cancelled':
                return (
                    <Badge variant="outline" className="bg-muted text-muted-foreground border-border/80 gap-1 px-2.5 py-0.5 text-xs font-semibold">
                        <XCircle className="size-3.5" />
                        <span>{t('returns.status_cancelled')}</span>
                    </Badge>
                );
            default:
                return (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 gap-1 px-2.5 py-0.5 text-xs font-semibold">
                        <Clock className="size-3.5" />
                        <span>{t('returns.status_pending')}</span>
                    </Badge>
                );
        }
    };

    const handleCancel = (returnNumber: string) => {
        if (confirm('Are you sure you want to cancel this return request?')) {
            router.post(`/returns/${returnNumber}/cancel`);
        }
    };

    return (
        <StorefrontLayout>
            <Head title={`${t('returns.title')} | MV-Store`} />

            {/* Breadcrumb Navigation */}
            <nav className="bg-muted/30 border-b border-border/60 py-3.5 text-xs">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center gap-2 text-muted-foreground">
                    <Link href="/" className="hover:text-foreground transition-colors font-medium">
                        {t('nav.home')}
                    </Link>
                    <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                    <Link href="/orders" className="hover:text-foreground transition-colors font-medium">
                        {t('orders.title')}
                    </Link>
                    <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                    <span className="font-semibold text-foreground">{t('returns.title')}</span>
                </div>
            </nav>

            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
                {/* Header Title & Subtitle */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-border/60">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2.5">
                            <RotateCcw className="size-7 text-primary" />
                            <span>{t('returns.title')}</span>
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {t('returns.subtitle')}
                        </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                        <Button variant="outline" size="sm" asChild className="rounded-full text-xs">
                            <Link href="/orders">{t('profile.my_orders')}</Link>
                        </Button>
                        <Button variant="outline" size="sm" asChild className="rounded-full text-xs gap-1.5 text-primary border-primary/30">
                            <Link href="/help">
                                <HelpCircle className="size-3.5" />
                                <span>{t('nav.help_me')}</span>
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* 30-Day Hassle-Free Return Policy Banner */}
                <div className="rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-5 sm:p-6 relative overflow-hidden">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-4">
                            <div className="size-11 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shrink-0 shadow-xs">
                                <ShieldCheck className="size-6" />
                            </div>
                            <div>
                                <h3 className="font-bold text-foreground text-base sm:text-lg">
                                    {t('returns.policy_card_title')}
                                </h3>
                                <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-2xl leading-relaxed">
                                    {t('returns.policy_card_desc')}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                            <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-background/80 border border-border/80 shadow-2xs text-foreground">
                                30 Days From Delivery
                            </span>
                        </div>
                    </div>
                </div>

                {/* Summary Metrics Row */}
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
                    <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-2xs">
                        <div className="text-xs text-muted-foreground">{t('returns.stats_total')}</div>
                        <div className="text-2xl font-extrabold text-foreground mt-1">{stats.total}</div>
                    </div>
                    <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4 shadow-2xs">
                        <div className="text-xs text-amber-700 dark:text-amber-400 font-medium">{t('returns.stats_pending')}</div>
                        <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">{stats.pending}</div>
                    </div>
                    <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-4 shadow-2xs">
                        <div className="text-xs text-blue-700 dark:text-blue-400 font-medium">{t('returns.stats_in_progress')}</div>
                        <div className="text-2xl font-extrabold text-blue-600 dark:text-blue-400 mt-1">{stats.approved}</div>
                    </div>
                    <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 shadow-2xs">
                        <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">{t('returns.stats_completed')}</div>
                        <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">{stats.completed}</div>
                    </div>
                    <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-2xs col-span-2 lg:col-span-1">
                        <div className="text-xs text-muted-foreground">{t('returns.stats_refunded_amount')}</div>
                        <div className="text-2xl font-extrabold text-foreground mt-1">${stats.refunded_amount.toFixed(2)}</div>
                    </div>
                </div>

                {/* Eligible Orders for Return (if any) */}
                {eligibleOrders && eligibleOrders.length > 0 && (
                    <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-xs space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-border/60">
                            <div>
                                <h3 className="font-bold text-foreground text-sm sm:text-base flex items-center gap-2">
                                    <PackageCheck className="size-4 text-emerald-600" />
                                    <span>Delivered Orders Eligible for Return ({eligibleOrders.length})</span>
                                </h3>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Delivered within the last 30 days. You can initiate a return or exchange anytime before the window closes.
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {eligibleOrders.map((ord) => (
                                <div
                                    key={ord.id}
                                    className="p-4 rounded-xl border border-border/70 bg-muted/20 hover:border-primary/40 transition-all flex flex-col justify-between gap-3"
                                >
                                    <div>
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="font-mono font-bold text-sm text-foreground">
                                                {ord.order_number}
                                            </span>
                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                                                {ord.days_remaining} {t('returns.days_left')}
                                            </span>
                                        </div>
                                        <div className="text-xs text-muted-foreground mt-1.5 flex items-center gap-3">
                                            <span>{ord.items_count} items</span>
                                            <span>•</span>
                                            <span className="font-bold text-foreground">${ord.total.toFixed(2)}</span>
                                        </div>
                                    </div>

                                    <Button
                                        size="sm"
                                        asChild
                                        className="w-full text-xs font-semibold gap-1.5 rounded-xl cursor-pointer"
                                    >
                                        <Link href={`/orders/${ord.order_number}/return`}>
                                            <RotateCcw className="size-3.5" />
                                            <span>{t('returns.request_return')}</span>
                                        </Link>
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Filter Tabs & Search Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                        {[
                            { id: 'all', label: 'All Returns' },
                            { id: 'pending', label: 'Pending Review' },
                            { id: 'in_progress', label: 'In Progress' },
                            { id: 'completed', label: 'Completed' },
                            { id: 'cancelled', label: 'Cancelled / Rejected' },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setSelectedTab(tab.id)}
                                className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                                    selectedTab === tab.id
                                        ? 'bg-primary text-primary-foreground shadow-xs'
                                        : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <div className="relative sm:w-72">
                        <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <Input
                            placeholder="Search by Return # or Order #..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="ps-9 h-9 rounded-full text-xs bg-card"
                        />
                    </div>
                </div>

                {/* Returns List */}
                {filteredReturns.length === 0 ? (
                    <div className="rounded-3xl border border-dashed border-border/80 bg-card p-12 text-center space-y-4">
                        <div className="size-16 rounded-2xl bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto">
                            <RotateCcw className="size-8" />
                        </div>
                        <div className="max-w-md mx-auto space-y-1.5">
                            <h3 className="text-lg font-bold text-foreground">
                                {t('returns.empty')}
                            </h3>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                {t('returns.empty_desc')}
                            </p>
                        </div>
                        <div className="pt-2">
                            <Button asChild size="sm" className="rounded-full gap-1.5 text-xs font-semibold">
                                <Link href="/orders">
                                    <Package className="size-3.5" />
                                    <span>Browse My Delivered Orders</span>
                                </Link>
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {filteredReturns.map((ret) => {
                            const dateLabel = new Date(ret.requested_at || ret.created_at).toLocaleDateString(undefined, {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                            });

                            return (
                                <div
                                    key={ret.id}
                                    className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 shadow-xs hover:border-border transition-all space-y-4"
                                >
                                    {/* Top Bar: Return #, Order #, Status & Date */}
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border/60">
                                        <div className="flex items-center gap-2.5 flex-wrap">
                                            <span className="font-mono font-bold text-base text-foreground">
                                                {ret.return_number}
                                            </span>
                                            {getStatusBadge(ret.status)}
                                            <span className="text-xs text-muted-foreground">
                                                for Order{' '}
                                                <Link
                                                    href={`/orders/${ret.order?.order_number}`}
                                                    className="font-mono font-semibold text-foreground hover:text-primary transition-colors underline"
                                                >
                                                    #{ret.order?.order_number}
                                                </Link>
                                            </span>
                                        </div>

                                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                            <div className="flex items-center gap-1.5">
                                                <Calendar className="size-3.5 text-muted-foreground/70" />
                                                <span>{dateLabel}</span>
                                            </div>
                                            <div className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                                                ${Number(ret.refund_amount).toFixed(2)}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Middle: Items Returned Preview */}
                                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                                        <div className="flex items-center gap-3 flex-wrap">
                                            {ret.items.map((item) => {
                                                const thumb =
                                                    item.order_item?.product?.thumbnail ||
                                                    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&auto=format&fit=crop';
                                                const name = item.order_item?.product?.name
                                                    ? resolveBilingual(item.order_item.product.name, 'Product')
                                                    : 'Returned Item';

                                                return (
                                                    <div
                                                        key={item.id}
                                                        className="relative size-14 rounded-xl border border-border/60 bg-muted/30 overflow-hidden shrink-0"
                                                        title={name}
                                                    >
                                                        <img src={thumb} alt={name} className="size-full object-cover" />
                                                        <span className="absolute bottom-1 end-1 rounded-md bg-foreground/80 px-1 text-[10px] font-bold text-background leading-none py-0.5">
                                                            x{item.quantity}
                                                        </span>
                                                    </div>
                                                );
                                            })}

                                            <div className="text-xs text-muted-foreground ms-2">
                                                <div>
                                                    <span className="font-semibold text-foreground capitalize">
                                                        Reason: {ret.reason.replace(/_/g, ' ')}
                                                    </span>
                                                </div>
                                                <div className="text-[11px] capitalize mt-0.5">
                                                    Resolution: {ret.preferred_resolution.replace(/_/g, ' ')}
                                                    {ret.shipping_carrier && ` • Carrier: ${ret.shipping_carrier}`}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex items-center gap-2 shrink-0">
                                            {ret.status === 'pending' && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => handleCancel(ret.return_number)}
                                                    className="rounded-full text-xs text-destructive hover:bg-destructive/10 border-destructive/30 cursor-pointer"
                                                >
                                                    {t('returns.cancel_request')}
                                                </Button>
                                            )}

                                            <Button
                                                variant="outline"
                                                size="sm"
                                                asChild
                                                className="rounded-full gap-1.5 text-xs font-semibold cursor-pointer"
                                            >
                                                <Link href={`/returns/${ret.return_number}`}>
                                                    <span>{t('returns.view_details')}</span>
                                                    <ArrowIcon className="size-3" />
                                                </Link>
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </StorefrontLayout>
    );
}
