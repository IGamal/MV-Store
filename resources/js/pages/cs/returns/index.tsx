import React, { useEffect, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { PaginationBar } from '@/components/pagination-bar';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { translateResolution } from '@/lib/labels';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    RotateCcw,
    Search,
    Package,
    Clock,
    Truck,
    CheckCircle2,
    XCircle,
    User,
    Store as StoreIcon,
    ExternalLink,
    DollarSign,
    ShoppingCart,
} from 'lucide-react';

interface ReturnItemSnippet {
    id: number;
    order_item?: {
        product?: {
            id: number;
            name: any;
            slug: string;
            thumbnail?: string | null;
        } | null;
    } | null;
}

interface ReturnRequestRow {
    id: number;
    return_number: string;
    status: 'pending' | 'approved' | 'rejected' | 'in_transit' | 'received' | 'completed' | 'cancelled';
    reason: string;
    preferred_resolution: string;
    refund_amount: string | number;
    requested_at: string;
    created_at: string;
    user?: { id: number; name: string; email: string; phone?: string } | null;
    store?: { id: number; name: any; slug: string } | null;
    order?: { id: number; order_number: string; status: string; currency: string; total: string | number } | null;
    items: ReturnItemSnippet[];
}

interface CSReturnsIndexProps {
    returns: {
        data: ReturnRequestRow[];
        current_page: number;
        last_page: number;
        total: number;
        links: { url?: string | null; label: string; active: boolean }[];
    };
    stats: {
        total: number;
        pending: number;
        approved: number;
        completed: number;
        rejected: number;
    };
    filters: {
        q?: string;
        status?: string;
    };
}

export default function CSReturnsIndex({ returns, stats, filters }: CSReturnsIndexProps) {
    const { t, resolveBilingual, isRtl } = useLocale();
    const { format } = useCurrency();
    const [searchQuery, setSearchQuery] = useState(filters.q || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');

    useEffect(() => {
        setSearchQuery(filters.q || '');
        setStatusFilter(filters.status || 'all');
    }, [filters.q, filters.status]);

    const getReturnReasonLabel = (reason: string) => {
        if (!reason) return '';
        if (!isRtl) return reason.replace(/_/g, ' ');
        const map: Record<string, string> = {
            damaged: 'المنتج تالف أو معيب',
            defective: 'المنتج لا يعمل أو به عيب مصنعي',
            damaged_or_defective: 'المنتج تالف أو معيب',
            damaged_defective: 'المنتج تالف أو معيب',
            wrong_item: 'تم استلام منتج خاطئ',
            wrong_product: 'تم استلام منتج مختلف',
            not_as_described: 'المنتج غير مطابق للمواصفات',
            missing_parts: 'ملحقات أو قطع ناقصة',
            changed_mind: 'تغيير الرأي أو لم يعد بحاجة إليه',
            size_fit: 'المقاس غير مناسب',
            quality_issue: 'جودة المنتج رديئة',
            quality_not_expected: 'الجودة دون المتوقع',
            other: 'سبب آخر',
        };
        const key = reason.toLowerCase().trim().replace(/[\s-]+/g, '_');
        return map[key] || reason.replace(/_/g, ' ');
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/cs/returns',
            { q: searchQuery, status: statusFilter },
            { preserveState: true }
        );
    };

    const handleStatusTab = (st: string) => {
        setStatusFilter(st);
        router.get(
            '/cs/returns',
            { q: searchQuery, status: st },
            { preserveState: true }
        );
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'pending':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        <Clock className="size-3" />
                        <span>{isRtl ? 'قيد الانتظار' : 'Pending'}</span>
                    </span>
                );
            case 'approved':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                        <CheckCircle2 className="size-3" />
                        <span>{isRtl ? 'معتمد' : 'Approved'}</span>
                    </span>
                );
            case 'in_transit':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                        <Truck className="size-3" />
                        <span>{isRtl ? 'قيد الشحن' : 'In Transit'}</span>
                    </span>
                );
            case 'received':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                        <Package className="size-3" />
                        <span>{isRtl ? 'تم الاستلام' : 'Received'}</span>
                    </span>
                );
            case 'completed':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 className="size-3" />
                        <span>{isRtl ? 'مكتمل' : 'Completed'}</span>
                    </span>
                );
            case 'rejected':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-destructive/10 text-destructive border border-destructive/20">
                        <XCircle className="size-3" />
                        <span>{isRtl ? 'مرفوض' : 'Rejected'}</span>
                    </span>
                );
            case 'cancelled':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-destructive/10 text-destructive border border-destructive/20">
                        <XCircle className="size-3" />
                        <span>{isRtl ? 'ملغي' : 'Cancelled'}</span>
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-muted text-muted-foreground border border-border">
                        <span>{status}</span>
                    </span>
                );
        }
    };

    return (
        <PanelLayout variant="cs" title={t('cs.returns_title', 'Return Requests Lookup')}>
            <Head title={t('cs.returns_title', 'Return Requests Lookup')} />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2.5">
                            <RotateCcw className="size-6 text-primary" />
                            <span>{t('cs.returns_title', 'Return Requests Lookup')}</span>
                        </h1>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            {t('cs.returns_subtitle', 'Search customer return requests, inspect returned items condition, and track refund resolutions.')}
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button variant="outline" asChild className="rounded-xl font-bold text-xs gap-2">
                            <Link href="/cs/orders">
                                <ShoppingCart className="size-3.5" />
                                <span>{isRtl ? 'البحث عن طلب للإرجاع' : 'Lookup Order to Return'}</span>
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Search Bar & Status Filters */}
                <div className="bg-card border border-border/80 rounded-2xl p-4 shadow-2xs space-y-3.5">
                    {/* Status Tabs */}
                    <div className="flex flex-wrap items-center gap-1.5">
                        {[
                            { key: 'all', label: isRtl ? `الكل (${stats.total})` : `All (${stats.total})` },
                            { key: 'pending', label: isRtl ? `قيد الانتظار (${stats.pending})` : `Pending (${stats.pending})` },
                            { key: 'approved', label: isRtl ? `معتمد (${stats.approved})` : `Approved (${stats.approved})` },
                            { key: 'in_transit', label: isRtl ? 'قيد الشحن' : 'In Transit' },
                            { key: 'received', label: isRtl ? 'تم الاستلام' : 'Received' },
                            { key: 'completed', label: isRtl ? `مكتمل (${stats.completed})` : `Completed (${stats.completed})` },
                            { key: 'rejected', label: isRtl ? `مرفوض (${stats.rejected})` : `Rejected (${stats.rejected})` },
                            { key: 'cancelled', label: isRtl ? 'ملغي' : 'Cancelled' },
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => handleStatusTab(tab.key)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                    statusFilter === tab.key
                                        ? 'bg-primary text-primary-foreground shadow-xs'
                                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Search Input */}
                    <form onSubmit={handleSearch} className="flex items-center gap-2">
                        <div className="relative flex-1">
                            <Search className="size-4 absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={t('cs.search_return_placeholder', 'Enter Return # (RET-...), Order #, customer name or email...')}
                                className="ps-10 h-11 rounded-xl text-xs bg-muted/20"
                            />
                        </div>
                        <Button type="submit" className="h-11 px-5 rounded-xl font-bold text-xs">
                            <span>{t('cs.search_return_button', 'Search Return')}</span>
                        </Button>
                    </form>
                </div>

                {/* Returns List */}
                <div className="bg-card border border-border/80 rounded-3xl shadow-xs overflow-hidden">
                    {returns.data.length === 0 ? (
                        <div className="text-center py-16 p-6">
                            <div className="size-14 rounded-2xl bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto mb-3">
                                <RotateCcw className="size-6" />
                            </div>
                            <h3 className="font-bold text-base text-foreground mb-1">
                                {t('cs.return_not_found', 'No return requests found.')}
                            </h3>
                            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                                {isRtl ? 'يرجى التحقق من رقم الإرجاع أو معايير البحث والمحاولة مرة أخرى.' : 'Check the return number or search criteria and try again.'}
                            </p>
                        </div>
                    ) : (
                        <div className="divide-y divide-border/60">
                            {returns.data.map((ret) => (
                                <div
                                    key={ret.id}
                                    className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-muted/20 transition-all"
                                >
                                    <div className="space-y-2 flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-2.5">
                                            <span className="font-mono font-black text-sm sm:text-base text-primary">
                                                {ret.return_number}
                                            </span>
                                            {getStatusBadge(ret.status)}
                                            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-muted text-muted-foreground border border-border">
                                                {translateResolution(ret.preferred_resolution, isRtl)}
                                            </span>
                                            {ret.order && (
                                                <Link
                                                    href={`/cs/orders/${ret.order.order_number}`}
                                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-primary/10 text-primary hover:underline border border-primary/20"
                                                >
                                                    <ShoppingCart className="size-3" />
                                                    <span>{ret.order.order_number}</span>
                                                </Link>
                                            )}
                                        </div>

                                        {/* Customer and products snippet */}
                                        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                                            <div className="flex items-center gap-1.5 text-foreground font-semibold">
                                                <User className="size-3.5 text-muted-foreground" />
                                                <span>{ret.user?.name || (isRtl ? 'العميل' : 'Customer')}</span>
                                                {ret.user?.email && (
                                                    <span className="text-muted-foreground font-normal font-mono" dir="ltr">
                                                        ({ret.user.email})
                                                    </span>
                                                )}
                                            </div>
                                            <span>•</span>
                                            <span>{ret.items.length} {isRtl ? 'منتج' : 'Product(s)'}</span>
                                            <span>•</span>
                                            <span>{isRtl ? 'السبب: ' : 'Reason: '}<span className="text-foreground font-medium">{getReturnReasonLabel(ret.reason)}</span></span>
                                            <span>•</span>
                                            <span>
                                                {isRtl ? 'تاريخ الطلب: ' : 'Requested on '}
                                                {new Date(ret.requested_at || ret.created_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US', {
                                                    year: 'numeric',
                                                    month: 'short',
                                                    day: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                })}
                                            </span>
                                        </div>

                                        {/* Store involved */}
                                        {ret.store && (
                                            <div className="flex items-center gap-2 pt-1 text-[11px] text-muted-foreground">
                                                <StoreIcon className="size-3 text-primary" />
                                                <span>{isRtl ? 'متجر البائع: ' : 'Merchant Store:'}</span>
                                                <span className="font-semibold text-foreground">
                                                    {resolveBilingual(ret.store.name, isRtl ? 'المتجر' : 'Store')}
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Right Side: Refund Amount & Inspect Button */}
                                    <div className="flex items-center justify-between lg:justify-end gap-4 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-border/50">
                                        <div className="text-start lg:text-end">
                                            <span className="text-[11px] text-muted-foreground block">{isRtl ? 'مبلغ الاسترداد:' : 'Refund Amount:'}</span>
                                            <span className="text-lg font-black text-foreground">
                                                {format(ret.refund_amount)}
                                            </span>
                                        </div>

                                        <Button asChild size="sm" className="rounded-xl font-bold text-xs gap-1.5 h-9">
                                            <Link href={`/cs/returns/${ret.return_number}`}>
                                                <ExternalLink className="size-3.5" />
                                                <span>{isRtl ? 'معاينة التفاصيل' : 'Inspect Details'}</span>
                                            </Link>
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Pagination */}
                    {returns.last_page > 1 && (
                        <div className="p-4 border-t border-border/60 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
                            <span>
                                {isRtl
                                    ? `عرض الصفحة ${returns.current_page} من ${returns.last_page} (${returns.total} طلب إرجاع)`
                                    : `Showing page ${returns.current_page} of ${returns.last_page} (${returns.total} return requests)`}
                            </span>
                            <PaginationBar links={returns.links} className="pt-0" />
                        </div>
                    )}
                </div>
            </div>
        </PanelLayout>
    );
}
