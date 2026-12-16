import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { translateReturnReason, translateStatus } from '@/lib/labels';
import { useTableSort } from '@/hooks/use-table-sort';
import { SortableHeader } from '@/components/ui/sortable-header';
import { SortControlToolbar } from '@/components/ui/sort-control-toolbar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    RotateCcw,
    CheckCircle2,
    XCircle,
    Truck,
    PackageCheck,
    Package,
    Clock,
    DollarSign,
    Table as TableIcon,
    LayoutList,
    ExternalLink,
    Store as StoreIcon,
    Eye,
} from 'lucide-react';

interface ReturnRequestItem {
    id: number;
    quantity: number;
    price: string | number;
    subtotal: string | number;
    condition: string;
    order_item?: {
        product?: {
            id: number;
            name: { en: string; ar: string } | string;
            slug?: string;
            sku?: string;
            thumbnail?: string | null;
        } | null;
    } | null;
}

interface AdminReturnData {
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
    admin_notes?: string | null;
    requested_at?: string | null;
    created_at: string;
    user?: {
        id: number;
        name: string;
        email: string;
        phone?: string | null;
    } | null;
    store?: {
        id: number;
        name: { en: string; ar: string } | string;
        slug: string;
    } | null;
    order?: {
        id: number;
        order_number: string;
        status: string;
        currency: string;
        total: string | number;
        created_at: string;
    } | null;
    items: ReturnRequestItem[];
}

interface AdminReturnsProps {
    returns: AdminReturnData[];
    filters: {
        status: string;
    };
}

export default function AdminReturnsIndex({ returns = [], filters }: AdminReturnsProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();
    const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

    const { sortedItems, sortKey, sortDirection, handleSort, resetSort, setSortDirection } =
        useTableSort<AdminReturnData>(returns, {
            defaultKey: 'created_at',
            defaultDirection: 'desc',
            selectors: {
                return_number: (item) => item.return_number,
                refund_amount: (item) => Number(item.refund_amount),
                'order.order_number': (item) => item.order?.order_number ?? '',
                'store.name': (item) => (item.store ? (typeof item.store.name === 'object' ? resolveBilingual(item.store.name) : item.store.name) : ''),
                created_at: (item) => item.created_at,
                status: (item) => item.status,
            },
        });

    const sortOptions = [
        { key: 'created_at', label: t('sort.date') },
        { key: 'refund_amount', label: isRtl ? 'مبلغ الاسترداد' : 'Refund Amount' },
        { key: 'return_number', label: isRtl ? 'رقم الإرجاع' : 'Return #' },
        { key: 'order.order_number', label: t('sort.order') },
        { key: 'store.name', label: isRtl ? 'المتجر' : 'Store' },
        { key: 'status', label: t('sort.status') },
    ];

    const statusFilterOptions = [
        { label: isRtl ? 'جميع الطلبات' : 'All Returns', value: 'all' },
        { label: isRtl ? 'قيد المراجعة' : 'Pending Review', value: 'pending' },
        { label: isRtl ? 'مقبول' : 'Approved', value: 'approved' },
        { label: isRtl ? 'قيد الشحن' : 'In Transit', value: 'in_transit' },
        { label: isRtl ? 'تم الاستلام' : 'Received', value: 'received' },
        { label: isRtl ? 'مكتمل' : 'Completed', value: 'completed' },
        { label: isRtl ? 'مرفوض' : 'Rejected', value: 'rejected' },
    ];

    const handleFilterStatus = (status: string) => {
        router.get('/admin/returns', status === 'all' ? {} : { status }, {
            preserveState: true,
            replace: true,
        });
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'pending':
                return (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 gap-1">
                        <Clock className="size-3" />
                        <span>{isRtl ? 'قيد المراجعة' : 'Pending'}</span>
                    </Badge>
                );
            case 'approved':
                return (
                    <Badge variant="outline" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 gap-1">
                        <CheckCircle2 className="size-3" />
                        <span>{isRtl ? 'مقبول' : 'Approved'}</span>
                    </Badge>
                );
            case 'in_transit':
                return (
                    <Badge variant="outline" className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20 gap-1">
                        <Truck className="size-3" />
                        <span>{isRtl ? 'قيد الشحن' : 'In Transit'}</span>
                    </Badge>
                );
            case 'received':
                return (
                    <Badge variant="outline" className="bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20 gap-1">
                        <PackageCheck className="size-3" />
                        <span>{isRtl ? 'تم الاستلام' : 'Received'}</span>
                    </Badge>
                );
            case 'completed':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 gap-1">
                        <DollarSign className="size-3" />
                        <span>{isRtl ? 'تم الاسترداد' : 'Refunded'}</span>
                    </Badge>
                );
            case 'rejected':
            case 'cancelled':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20 gap-1">
                        <XCircle className="size-3" />
                        <span className="capitalize">{status === 'rejected' ? (isRtl ? 'مرفوض' : 'Rejected') : (isRtl ? 'ملغي' : 'Cancelled')}</span>
                    </Badge>
                );
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    return (
        <PanelLayout variant="admin" title={isRtl ? 'إدارة طلبات الإرجاع' : 'Returns Management'}>
            <Head title={isRtl ? 'طلبات الإرجاع - لوحة الإدارة' : 'Returns - Admin Console'} />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <RotateCcw className="size-6 text-primary" />
                            <span>{isRtl ? 'طلبات إرجاع العملاء' : 'Customer Return Requests'}</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            {isRtl
                                ? 'اطلاع شامل على طلبات الإرجاع المقدمة من العملاء وحلول التجار عبر جميع المتاجر.'
                                : 'Full visibility into customer return requests and vendor resolutions across all storefronts.'}
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <div className="inline-flex items-center bg-muted/60 p-1 rounded-xl border border-border/60">
                            <Button
                                type="button"
                                variant={viewMode === 'table' ? 'default' : 'ghost'}
                                size="sm"
                                onClick={() => setViewMode('table')}
                                className="h-7 px-2.5 text-xs gap-1.5 cursor-pointer"
                            >
                                <TableIcon className="size-3.5" />
                                <span className="hidden sm:inline">{isRtl ? 'جدول' : 'Table'}</span>
                            </Button>
                            <Button
                                type="button"
                                variant={viewMode === 'cards' ? 'default' : 'ghost'}
                                size="sm"
                                onClick={() => setViewMode('cards')}
                                className="h-7 px-2.5 text-xs gap-1.5 cursor-pointer"
                            >
                                <LayoutList className="size-3.5" />
                                <span className="hidden sm:inline">{isRtl ? 'بطاقات' : 'Cards'}</span>
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Status Tabs Filter */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                    {statusFilterOptions.map((opt) => {
                        const active = (filters.status || 'all') === opt.value;
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => handleFilterStatus(opt.value)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                                    active
                                        ? 'bg-primary text-primary-foreground shadow-xs'
                                        : 'bg-card hover:bg-muted/60 text-muted-foreground border border-border/60'
                                }`}
                            >
                                {opt.label}
                            </button>
                        );
                    })}
                </div>

                {/* Sort control toolbar */}
                <SortControlToolbar
                    options={sortOptions}
                    sortKey={sortKey}
                    sortDirection={sortDirection}
                    onSort={handleSort}
                    onReset={resetSort}
                    onToggleDirection={() => setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'))}
                    totalCount={returns.length}
                    countLabel={isRtl ? 'طلبات إرجاع' : 'Returns'}
                />

                {/* Main Content Area */}
                {viewMode === 'table' ? (
                    <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                        <div className="overflow-x-auto">
                            <table className="w-full text-xs text-start">
                                <thead className="bg-muted/40 border-b border-border/60 font-semibold text-muted-foreground uppercase text-[11px]">
                                    <tr>
                                        <SortableHeader sortKey="return_number" currentKey={sortKey} currentDirection={sortDirection} onSort={handleSort}>
                                            {isRtl ? 'رقم الإرجاع' : 'Return #'}
                                        </SortableHeader>
                                        <SortableHeader sortKey="order.order_number" currentKey={sortKey} currentDirection={sortDirection} onSort={handleSort}>
                                            {isRtl ? 'رقم الطلب' : 'Order #'}
                                        </SortableHeader>
                                        <SortableHeader sortKey="store.name" currentKey={sortKey} currentDirection={sortDirection} onSort={handleSort}>
                                            {isRtl ? 'المتجر' : 'Storefront'}
                                        </SortableHeader>
                                        <th className="py-3 px-4 text-start">{isRtl ? 'العميل' : 'Customer'}</th>
                                        <th className="py-3 px-4 text-start">{isRtl ? 'المنتجات المرجعة' : 'Returned Items'}</th>
                                        <SortableHeader sortKey="refund_amount" currentKey={sortKey} currentDirection={sortDirection} onSort={handleSort}>
                                            {isRtl ? 'الاسترداد' : 'Refund'}
                                        </SortableHeader>
                                        <SortableHeader sortKey="created_at" currentKey={sortKey} currentDirection={sortDirection} onSort={handleSort}>
                                            {t('sort.date')}
                                        </SortableHeader>
                                        <SortableHeader sortKey="status" currentKey={sortKey} currentDirection={sortDirection} onSort={handleSort}>
                                            {t('sort.status')}
                                        </SortableHeader>
                                        <th className="py-3 px-4 text-end">{isRtl ? 'التفاصيل' : 'Details'}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border/60">
                                    {sortedItems.length === 0 ? (
                                        <tr>
                                            <td colSpan={9} className="py-12 text-center text-muted-foreground">
                                                {isRtl ? 'لم يتم العثور على طلبات إرجاع تطابق التصفية الحالية.' : 'No return requests found matching current filter.'}
                                            </td>
                                        </tr>
                                    ) : (
                                        sortedItems.map((item) => (
                                            <tr key={item.id} className="hover:bg-muted/20 transition-colors">
                                                <td className="py-3 px-4 font-mono font-bold text-foreground">
                                                    <Link
                                                        href={`/admin/returns/${item.return_number}`}
                                                        className="inline-flex items-center gap-1.5 text-primary hover:underline group"
                                                    >
                                                        <span>{item.return_number}</span>
                                                        <ExternalLink className="size-3 text-muted-foreground group-hover:text-primary transition-colors" />
                                                    </Link>
                                                </td>
                                                <td className="py-3 px-4 font-mono">
                                                    {item.order?.order_number ? (
                                                        <Link
                                                            href={`/admin/orders/${item.order.order_number}`}
                                                            className="text-primary hover:underline inline-flex items-center gap-1"
                                                        >
                                                            <span>#{item.order.order_number}</span>
                                                            <ExternalLink className="size-3 text-muted-foreground" />
                                                        </Link>
                                                    ) : (
                                                        '—'
                                                    )}
                                                </td>
                                                <td className="py-3 px-4 font-medium">
                                                    {item.store ? (
                                                        <Link
                                                            href={`/stores/${item.store.slug}`}
                                                            className="inline-flex items-center gap-1 text-primary hover:underline font-semibold"
                                                        >
                                                            <StoreIcon className="size-3 text-muted-foreground" />
                                                            <span>
                                                                {typeof item.store.name === 'object'
                                                                    ? resolveBilingual(item.store.name)
                                                                    : item.store.name}
                                                            </span>
                                                        </Link>
                                                    ) : (
                                                        '—'
                                                    )}
                                                </td>
                                                <td className="py-3 px-4">
                                                    <div className="font-semibold text-foreground">{item.user?.name}</div>
                                                    <div className="text-[11px] text-muted-foreground">{item.user?.email}</div>
                                                </td>
                                                <td className="py-3 px-4">
                                                    <div className="max-w-xs space-y-0.5">
                                                        {item.items.map((it) => {
                                                            const pName = it.order_item?.product?.name
                                                                ? (typeof it.order_item.product.name === 'object'
                                                                    ? resolveBilingual(it.order_item.product.name)
                                                                    : it.order_item.product.name)
                                                                : 'Product';

                                                            return (
                                                                <div key={it.id} className="truncate text-foreground font-medium">
                                                                    {it.quantity}x {it.order_item?.product?.slug ? (
                                                                        <Link
                                                                            href={`/products/${it.order_item.product.slug}`}
                                                                            className="hover:text-primary hover:underline"
                                                                        >
                                                                            {pName}
                                                                        </Link>
                                                                    ) : (
                                                                        pName
                                                                    )}
                                                                </div>
                                                            );
                                                        })}
                                                        <div className="text-[10px] text-muted-foreground capitalize">
                                                            {isRtl ? 'السبب: ' : 'Reason: '}{translateReturnReason(item.reason, isRtl)}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4 font-bold text-emerald-600 dark:text-emerald-400">
                                                    {format(item.refund_amount)}
                                                </td>
                                                <td className="py-3 px-4 text-muted-foreground whitespace-nowrap">
                                                    {new Date(item.requested_at || item.created_at).toLocaleDateString(isRtl ? 'ar-EG' : undefined)}
                                                </td>
                                                <td className="py-3 px-4">
                                                    {getStatusBadge(item.status)}
                                                </td>
                                                <td className="py-3 px-4 text-end">
                                                    <Button asChild size="sm" variant="outline" className="h-7 px-2.5 text-xs gap-1 font-medium hover:text-primary cursor-pointer">
                                                        <Link href={`/admin/returns/${item.return_number}`}>
                                                            <Eye className="size-3.5" />
                                                            <span>{isRtl ? 'معاينة' : 'Inspect'}</span>
                                                        </Link>
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    /* Cards View */
                    <div className="space-y-4">
                        {sortedItems.length === 0 ? (
                            <div className="rounded-2xl border border-border/70 bg-card p-12 text-center text-xs text-muted-foreground">
                                {isRtl ? 'لم يتم العثور على طلبات إرجاع.' : 'No return requests found.'}
                            </div>
                        ) : (
                            sortedItems.map((item) => (
                                <div
                                    key={item.id}
                                    className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 shadow-xs space-y-4"
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border/60">
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2.5">
                                                <Link
                                                    href={`/admin/returns/${item.return_number}`}
                                                    className="font-mono font-bold text-base text-foreground hover:text-primary transition-colors inline-flex items-center gap-1.5 group"
                                                >
                                                    <span>{item.return_number}</span>
                                                    <ExternalLink className="size-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                                                </Link>
                                                {getStatusBadge(item.status)}
                                            </div>
                                            <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-2">
                                                <span>{isRtl ? 'تاريخ الطلب: ' : 'Requested on '}{new Date(item.requested_at || item.created_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')}</span>
                                                {item.store && (
                                                    <span className="inline-flex items-center gap-1 font-medium text-foreground">
                                                        • {isRtl ? 'المتجر: ' : 'Store: '}{typeof item.store.name === 'object' ? resolveBilingual(item.store.name) : item.store.name}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="text-start sm:text-end">
                                            <div className="text-xs text-muted-foreground">{isRtl ? 'مبلغ الاسترداد المطالب به:' : 'Refund Claim:'}</div>
                                            <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                                                {format(item.refund_amount)}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Items returned preview */}
                                    <div className="space-y-2">
                                        <div className="text-xs font-semibold text-foreground">{isRtl ? 'المنتجات المرجعة:' : 'Returned Items:'}</div>
                                        <div className="divide-y divide-border/50 rounded-xl border border-border/60 bg-muted/20">
                                            {item.items.map((it) => (
                                                <div key={it.id} className="p-3 flex items-center justify-between text-xs">
                                                    <div>
                                                        <span className="font-semibold text-foreground">
                                                            {it.order_item?.product?.name
                                                                ? (typeof it.order_item.product.name === 'object'
                                                                    ? resolveBilingual(it.order_item.product.name)
                                                                    : it.order_item.product.name)
                                                                : 'Product'}
                                                        </span>
                                                        <div className="text-[11px] text-muted-foreground">
                                                            {isRtl ? 'الحالة: ' : 'Condition: '}
                                                            <span className="capitalize text-foreground font-medium">
                                                                {translateStatus(it.condition, isRtl)}
                                                            </span>{' '}
                                                            • {isRtl ? 'الكمية: ' : 'Quantity: '}{it.quantity}
                                                        </div>
                                                    </div>
                                                    <div className="font-bold text-foreground">
                                                        {format(it.subtotal)}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Bottom actions */}
                                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                                        <div className="text-xs text-muted-foreground">
                                            {isRtl ? 'الطلب: ' : 'Order: '}
                                            {item.order?.order_number ? (
                                                <Link href={`/admin/orders/${item.order.order_number}`} className="font-mono text-primary hover:underline">
                                                    #{item.order.order_number}
                                                </Link>
                                            ) : (
                                                <span>—</span>
                                            )}
                                            {' • '}
                                            {isRtl ? 'العميل: ' : 'Customer: '}<span className="font-medium text-foreground">{item.user?.name || (isRtl ? 'عميل' : 'Customer')}</span>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <Button asChild size="sm" variant="outline" className="h-8 text-xs gap-1.5 font-medium cursor-pointer">
                                                <Link href={`/admin/returns/${item.return_number}`}>
                                                    <Eye className="size-3.5" />
                                                    <span>{isRtl ? 'معاينة الإرجاع' : 'Inspect Return'}</span>
                                                </Link>
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>
        </PanelLayout>
    );
}
