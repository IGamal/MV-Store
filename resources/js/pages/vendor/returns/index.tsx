import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { useTableSort } from '@/hooks/use-table-sort';
import { SortableHeader } from '@/components/ui/sortable-header';
import { SortControlToolbar } from '@/components/ui/sort-control-toolbar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import {
    RotateCcw,
    CheckCircle2,
    XCircle,
    Truck,
    PackageCheck,
    Package,
    Clock,
    ShieldCheck,
    DollarSign,
    Table as TableIcon,
    LayoutList,
    ExternalLink,
    Store as StoreIcon,
    Eye,
    Loader2,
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
            name: Record<string, string>;
            slug?: string;
            sku?: string;
            thumbnail?: string | null;
        };
    };
}

interface VendorReturnData {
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
    user?: {
        name: string;
        email: string;
        phone?: string | null;
    };
    order?: {
        id: number;
        order_number: string;
        status: string;
        currency: string;
        total: string | number;
        created_at: string;
    };
    store?: {
        id: number;
        name: Record<string, string>;
        slug: string;
    };
    items: ReturnRequestItem[];
}

interface VendorReturnsProps {
    returns: VendorReturnData[];
    store: {
        id: number;
        name: Record<string, string>;
    };
}

export default function VendorReturnsIndex({ returns = [], store }: VendorReturnsProps) {
    const { t, resolveBilingual, isRtl } = useLocale();
    const { format } = useCurrency();
    const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
    const [actionModal, setActionModal] = useState<{
        type: 'approve' | 'reject' | 'complete';
        returnId: number;
        returnNumber: string;
    } | null>(null);
    const [vendorNote, setVendorNote] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [receivingId, setReceivingId] = useState<number | null>(null);
    const [confirmReceiveId, setConfirmReceiveId] = useState<number | null>(null);
    const [noteError, setNoteError] = useState<string | null>(null);

    const { sortedItems, sortKey, sortDirection, handleSort, resetSort, setSortDirection } =
        useTableSort<VendorReturnData>(returns, {
            defaultKey: 'created_at',
            defaultDirection: 'desc',
            selectors: {
                return_number: (item) => item.return_number,
                refund_amount: (item) => Number(item.refund_amount),
                'order.order_number': (item) => item.order?.order_number ?? '',
                created_at: (item) => item.created_at,
                status: (item) => item.status,
            },
        });

    const sortOptions = [
        { key: 'created_at', label: t('sort.date') },
        { key: 'refund_amount', label: isRtl ? 'مبلغ الاسترداد' : 'Refund Amount' },
        { key: 'return_number', label: isRtl ? 'رقم الإرجاع' : 'Return #' },
        { key: 'order.order_number', label: t('sort.order') },
        { key: 'status', label: t('sort.status') },
    ];

    const handleApprove = (id: number) => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        setNoteError(null);
        router.patch(`/vendor/returns/${id}/approve`, {
            vendor_notes: vendorNote || (isRtl ? 'تم قبول طلب الإرجاع. يرجى الشحن لعنوان المتجر.' : 'Return request approved. Please ship to our store address.'),
        }, {
            preserveScroll: true,
            onSuccess: (p: any) => {
                if (!p?.props?.flash?.error) {
                    setActionModal(null);
                    setVendorNote('');
                }
            },
            onError: (errs) => {
                const msg = (Object.values(errs)[0] as string) || (isRtl ? 'تعذّر قبول الطلب.' : 'Failed to approve return.');
                setNoteError(msg);
                toast.error(msg);
            },
            onFinish: () => setIsSubmitting(false),
        });
    };

    const handleReject = (id: number) => {
        if (!vendorNote.trim()) {
            const msg = isRtl ? 'يرجى تقديم سبب رفض طلب الإرجاع.' : 'Please provide a reason for rejecting the return.';
            setNoteError(msg);
            toast.error(msg);
            return;
        }
        if (isSubmitting) return;
        setIsSubmitting(true);
        setNoteError(null);
        router.patch(`/vendor/returns/${id}/reject`, {
            vendor_notes: vendorNote,
        }, {
            preserveScroll: true,
            onSuccess: (p: any) => {
                if (!p?.props?.flash?.error) {
                    setActionModal(null);
                    setVendorNote('');
                }
            },
            onError: (errs) => {
                const msg = (Object.values(errs)[0] as string) || (isRtl ? 'تعذّر رفض الطلب.' : 'Failed to reject return.');
                setNoteError(msg);
                toast.error(msg);
            },
            onFinish: () => setIsSubmitting(false),
        });
    };

    const handleReceive = (id: number) => {
        setConfirmReceiveId(id);
    };

    const confirmReceive = () => {
        if (!confirmReceiveId || receivingId !== null) return;
        setReceivingId(confirmReceiveId);
        router.patch(`/vendor/returns/${confirmReceiveId}/receive`, {}, {
            preserveScroll: true,
            onSuccess: () => setConfirmReceiveId(null),
            onError: () => toast.error(isRtl ? 'تعذّر تأكيد الاستلام.' : 'Failed to confirm receipt.'),
            onFinish: () => setReceivingId(null),
        });
    };

    const handleComplete = (id: number) => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        setNoteError(null);
        router.patch(`/vendor/returns/${id}/complete`, {
            vendor_notes: vendorNote || (isRtl ? 'تم قبول الإرجاع وإصدار المبلغ المسترد للعميل.' : 'Return accepted. Refund issued to customer.'),
        }, {
            preserveScroll: true,
            onSuccess: (p: any) => {
                if (!p?.props?.flash?.error) {
                    setActionModal(null);
                    setVendorNote('');
                }
            },
            onError: (errs) => {
                const msg = (Object.values(errs)[0] as string) || (isRtl ? 'تعذّر إكمال الإرجاع.' : 'Failed to complete return.');
                setNoteError(msg);
                toast.error(msg);
            },
            onFinish: () => setIsSubmitting(false),
        });
    };

    const getReturnReasonLabel = (reason: string) => {
        if (!isRtl) return (reason || '').replace(/_/g, ' ');
        const normalized = (reason || '').toLowerCase().replace(/_/g, ' ');
        if (normalized.includes('damaged') || normalized.includes('defective')) {
            return 'تالف أو به عيب مصنعي';
        }
        if (normalized.includes('wrong')) {
            return 'استلام منتج خاطئ';
        }
        if (normalized.includes('missing parts')) {
            return 'أجزاء أو ملحقات مفقودة';
        }
        if (normalized.includes('quality')) {
            return 'الجودة دون المتوقع';
        }
        if (normalized.includes('other')) {
            return 'سبب آخر';
        }
        if (normalized.includes('not as described')) {
            return 'غير مطابق للوصف والصور';
        }
        if (normalized.includes('changed mind') || normalized.includes('no longer needed')) {
            return 'تراجع عن الشراء';
        }
        return reason.replace(/_/g, ' ');
    };

    const getStatusBadge = (status: VendorReturnData['status']) => {
        switch (status) {
            case 'completed':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] font-bold uppercase">
                        {isRtl ? 'مكتمل' : 'Completed'}
                    </Badge>
                );
            case 'approved':
                return (
                    <Badge variant="outline" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 text-[10px] font-bold uppercase">
                        {isRtl ? 'مقبول' : 'Approved'}
                    </Badge>
                );
            case 'in_transit':
                return (
                    <Badge variant="outline" className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20 text-[10px] font-bold uppercase">
                        {isRtl ? 'قيد الشحن' : 'In Transit'}
                    </Badge>
                );
            case 'received':
                return (
                    <Badge variant="outline" className="bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20 text-[10px] font-bold uppercase">
                        {isRtl ? 'تم الاستلام' : 'Received'}
                    </Badge>
                );
            case 'rejected':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20 text-[10px] font-bold uppercase">
                        {isRtl ? 'مرفوض' : 'Rejected'}
                    </Badge>
                );
            case 'cancelled':
                return (
                    <Badge variant="outline" className="bg-muted text-muted-foreground border-border/80 text-[10px] font-bold uppercase">
                        {isRtl ? 'ملغي' : 'Cancelled'}
                    </Badge>
                );
            default:
                return (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 text-[10px] font-bold uppercase">
                        {isRtl ? 'قيد المراجعة' : 'Pending'}
                    </Badge>
                );
        }
    };

    return (
        <PanelLayout variant="vendor" title={isRtl ? 'إدارة المرتجعات' : 'Returns Management'}>
            <Head title={isRtl ? 'المرتجعات - بوابة التاجر' : 'Returns - Vendor Portal'} />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <RotateCcw className="size-6 text-primary" />
                            <span>{isRtl ? 'طلبات استرجاع العملاء' : 'Customer Return Requests'}</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            {isRtl
                                ? 'إدارة طلبات الإرجاع والاسترداد خلال 30 يوماً للمنتجات المباعة من متجرك.'
                                : 'Manage 30-day returns and refund requests for products sold by your store.'}
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <div className="inline-flex items-center bg-muted/60 p-1 rounded-xl border border-border/60">
                            <Button
                                type="button"
                                variant={viewMode === 'table' ? 'default' : 'ghost'}
                                size="sm"
                                onClick={() => setViewMode('table')}
                                className="h-7 px-2.5 text-xs gap-1.5"
                            >
                                <TableIcon className="size-3.5" />
                                <span className="hidden sm:inline">{isRtl ? 'جدول' : 'Table'}</span>
                            </Button>
                            <Button
                                type="button"
                                variant={viewMode === 'cards' ? 'default' : 'ghost'}
                                size="sm"
                                onClick={() => setViewMode('cards')}
                                className="h-7 px-2.5 text-xs gap-1.5"
                            >
                                <LayoutList className="size-3.5" />
                                <span className="hidden sm:inline">{isRtl ? 'بطاقات' : 'Cards'}</span>
                            </Button>
                        </div>
                    </div>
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
                    countLabel={isRtl ? 'طلب إرجاع' : 'Returns'}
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
                                        <th className="py-3 px-4 text-start">{isRtl ? 'العميل' : 'Customer'}</th>
                                        <th className="py-3 px-4 text-start">{isRtl ? 'المنتجات المرتجعة' : 'Items Returned'}</th>
                                        <SortableHeader sortKey="refund_amount" currentKey={sortKey} currentDirection={sortDirection} onSort={handleSort}>
                                            {isRtl ? 'الاسترداد' : 'Refund'}
                                        </SortableHeader>
                                        <SortableHeader sortKey="created_at" currentKey={sortKey} currentDirection={sortDirection} onSort={handleSort}>
                                            {t('sort.date')}
                                        </SortableHeader>
                                        <SortableHeader sortKey="status" currentKey={sortKey} currentDirection={sortDirection} onSort={handleSort}>
                                            {t('sort.status')}
                                        </SortableHeader>
                                        <th className="py-3 px-4 text-end">{isRtl ? 'الإجراءات' : 'Actions'}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border/60">
                                    {sortedItems.length === 0 ? (
                                        <tr>
                                            <td colSpan={8} className="py-12 text-center text-muted-foreground">
                                                {isRtl ? 'لا توجد طلبات إرجاع مسجلة لمتجرك.' : 'No return requests found for your store.'}
                                            </td>
                                        </tr>
                                    ) : (
                                        sortedItems.map((item) => (
                                            <tr key={item.id} className="hover:bg-muted/20 transition-colors">
                                                <td
                                                    className="py-3 px-4 font-mono font-bold text-foreground cursor-pointer hover:bg-primary/5 transition-colors group/cell"
                                                    onClick={() => router.visit(`/vendor/returns/${item.return_number}`)}
                                                >
                                                    <Link
                                                        href={`/vendor/returns/${item.return_number}`}
                                                        onClick={(e) => e.stopPropagation()}
                                                        className="inline-flex items-center gap-1.5 text-primary hover:underline group"
                                                        title={isRtl ? 'عرض تفاصيل الإرجاع والإجراءات' : 'View Return Details & Actions'}
                                                    >
                                                        <span>{item.return_number}</span>
                                                        <ExternalLink className="size-3 text-muted-foreground group-hover:text-primary transition-colors" />
                                                    </Link>
                                                </td>
                                                <td
                                                    className="py-3 px-4 font-mono cursor-pointer hover:bg-primary/5 transition-colors group/cell"
                                                    onClick={() => item.order?.order_number && router.visit(`/vendor/orders/${item.order.order_number}`)}
                                                >
                                                    {item.order?.order_number ? (
                                                        <Link
                                                            href={`/vendor/orders/${item.order.order_number}`}
                                                            onClick={(e) => e.stopPropagation()}
                                                            className="text-primary hover:underline inline-flex items-center gap-1"
                                                            title={isRtl ? 'عرض تفاصيل الطلب والإجراءات' : 'View Order Details & Actions'}
                                                        >
                                                            <span>#{item.order.order_number}</span>
                                                            <ExternalLink className="size-3 text-muted-foreground" />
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
                                                            const pName = it.order_item?.product?.name ? resolveBilingual(it.order_item.product.name, isRtl ? 'منتج' : 'Product') : (isRtl ? 'منتج' : 'Product');
                                                            return (
                                                                <div key={it.id} className="truncate text-foreground font-medium">
                                                                    {it.quantity}x{' '}
                                                                    <Link href={`/vendor/returns/${item.return_number}`} className="hover:text-primary hover:underline">
                                                                        {pName}
                                                                    </Link>
                                                                </div>
                                                            );
                                                        })}
                                                        <div className="text-[10px] text-muted-foreground capitalize">
                                                            {isRtl ? 'السبب:' : 'Reason:'} {getReturnReasonLabel(item.reason)}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4 font-bold text-emerald-600 dark:text-emerald-400">
                                                    {format(item.refund_amount)}
                                                </td>
                                                <td className="py-3 px-4 text-muted-foreground whitespace-nowrap">
                                                    {new Date(item.requested_at || item.created_at).toLocaleDateString()}
                                                </td>
                                                <td className="py-3 px-4">
                                                    {getStatusBadge(item.status)}
                                                </td>
                                                <td className="py-3 px-4 text-end">
                                                    <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                                        <Button size="sm" variant="ghost" asChild className="h-7 w-7 p-0" title={isRtl ? 'فحص تفاصيل الإرجاع' : 'Inspect return details'}>
                                                            <Link href={`/vendor/returns/${item.return_number}`}>
                                                                <Eye className="size-3.5 text-muted-foreground" />
                                                            </Link>
                                                        </Button>
                                                        {item.status === 'pending' && (
                                                            <>
                                                                <Button
                                                                    size="sm"
                                                                    onClick={() => setActionModal({ type: 'approve', returnId: item.id, returnNumber: item.return_number })}
                                                                    className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                                                                >
                                                                    <CheckCircle2 className="size-3" />
                                                                    <span>{isRtl ? 'قبول' : 'Approve'}</span>
                                                                </Button>
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={() => setActionModal({ type: 'reject', returnId: item.id, returnNumber: item.return_number })}
                                                                    className="h-7 text-xs gap-1 text-destructive border-destructive/30 hover:bg-destructive/10"
                                                                >
                                                                    <XCircle className="size-3" />
                                                                    <span>{isRtl ? 'رفض' : 'Reject'}</span>
                                                                </Button>
                                                            </>
                                                        )}

                                                        {(item.status === 'approved' || item.status === 'in_transit') && (
                                                            <Button
                                                                size="sm"
                                                                onClick={() => handleReceive(item.id)}
                                                                className="h-7 text-xs gap-1 bg-cyan-600 hover:bg-cyan-700 text-white"
                                                            >
                                                                <PackageCheck className="size-3" />
                                                                <span>{isRtl ? 'تأكيد الاستلام' : 'Mark Received'}</span>
                                                            </Button>
                                                        )}

                                                        {item.status === 'received' && (
                                                            <Button
                                                                size="sm"
                                                                onClick={() => setActionModal({ type: 'complete', returnId: item.id, returnNumber: item.return_number })}
                                                                className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                                                            >
                                                                <DollarSign className="size-3" />
                                                                <span>{isRtl ? 'صرف الاسترداد' : 'Issue Refund'}</span>
                                                            </Button>
                                                        )}
                                                    </div>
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
                                {isRtl ? 'لا توجد طلبات إرجاع مسجلة لمتجرك.' : 'No return requests found for your store.'}
                            </div>
                        ) : (
                            sortedItems.map((item) => (
                                <div key={item.id} className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-4">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border/60">
                                        <div className="flex items-center gap-2.5">
                                            <Link
                                                href={`/vendor/returns/${item.return_number}`}
                                                className="font-mono font-bold text-base text-foreground hover:text-primary transition-colors inline-flex items-center gap-1.5 group"
                                            >
                                                <span>{item.return_number}</span>
                                                <ExternalLink className="size-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                                            </Link>
                                            {getStatusBadge(item.status)}
                                            {item.order?.order_number && (
                                                <Link
                                                    href={`/vendor/orders/${item.order.order_number}`}
                                                    className="text-xs text-primary hover:underline font-mono"
                                                >
                                                    {isRtl ? `طلب #${item.order.order_number}` : `Order #${item.order.order_number}`}
                                                </Link>
                                            )}
                                        </div>
                                        <div className="text-xs font-bold text-emerald-600">
                                            {isRtl ? 'الاسترداد:' : 'Refund:'} {format(item.refund_amount)}
                                        </div>
                                    </div>

                                    <div className="text-xs space-y-1">
                                        <div className="font-semibold text-foreground">
                                            {isRtl ? 'العميل:' : 'Customer:'} {item.user?.name} ({item.user?.email})
                                        </div>
                                        <div className="text-muted-foreground capitalize">
                                            {isRtl ? 'السبب:' : 'Reason:'} {getReturnReasonLabel(item.reason)}
                                            {item.customer_notes && ` • "${item.customer_notes}"`}
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/50">
                                        <Button size="sm" variant="outline" asChild className="h-7 text-xs gap-1">
                                            <Link href={`/vendor/returns/${item.return_number}`}>
                                                <Eye className="size-3" />
                                                <span>{isRtl ? 'التفاصيل' : 'Details'}</span>
                                            </Link>
                                        </Button>
                                        {item.status === 'pending' && (
                                            <>
                                                <Button
                                                    size="sm"
                                                    onClick={() => setActionModal({ type: 'approve', returnId: item.id, returnNumber: item.return_number })}
                                                    className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                                                >
                                                    <CheckCircle2 className="size-3" />
                                                    <span>{isRtl ? 'قبول' : 'Approve'}</span>
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => setActionModal({ type: 'reject', returnId: item.id, returnNumber: item.return_number })}
                                                    className="h-7 text-xs gap-1 text-destructive border-destructive/30 hover:bg-destructive/10"
                                                >
                                                    <XCircle className="size-3" />
                                                    <span>{isRtl ? 'رفض' : 'Reject'}</span>
                                                </Button>
                                            </>
                                        )}

                                        {(item.status === 'approved' || item.status === 'in_transit') && (
                                            <Button
                                                size="sm"
                                                onClick={() => handleReceive(item.id)}
                                                className="h-7 text-xs gap-1 bg-cyan-600 hover:bg-cyan-700 text-white"
                                            >
                                                <PackageCheck className="size-3" />
                                                <span>{isRtl ? 'تأكيد الاستلام' : 'Mark Received'}</span>
                                            </Button>
                                        )}

                                        {item.status === 'received' && (
                                            <Button
                                                size="sm"
                                                onClick={() => setActionModal({ type: 'complete', returnId: item.id, returnNumber: item.return_number })}
                                                className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                                            >
                                                <DollarSign className="size-3" />
                                                <span>{isRtl ? 'صرف الاسترداد' : 'Issue Refund'}</span>
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>

            {/* Action Dialog Modal (Approve / Reject / Complete) */}
            {actionModal && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-card border border-border rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
                        <div className="flex items-center justify-between pb-2 border-b border-border/60">
                            <h3 className="font-bold text-foreground text-base capitalize">
                                {actionModal.type === 'approve'
                                    ? (isRtl ? 'الموافقة على طلب الإرجاع' : 'Approve Return Request')
                                    : actionModal.type === 'reject'
                                    ? (isRtl ? 'رفض طلب الإرجاع' : 'Reject Return Request')
                                    : (isRtl ? 'إكمال الإرجاع وصرف الاسترداد' : 'Complete Return & Refund')}
                            </h3>
                            <span className="font-mono text-xs text-muted-foreground">
                                {actionModal.returnNumber}
                            </span>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold text-foreground block">
                                {actionModal.type === 'reject'
                                    ? (isRtl ? 'سبب الرفض *' : 'Reason for Rejection *')
                                    : (isRtl ? 'تعليمات / ملاحظات للعميل (اختياري)' : 'Instructions / Notes for Customer (Optional)')}
                            </label>
                            <Textarea
                                rows={4}
                                placeholder={
                                    actionModal.type === 'reject'
                                        ? (isRtl ? 'اشرح سبب عدم إمكانية قبول طلب الإرجاع...' : 'Explain why this return cannot be accepted...')
                                        : (isRtl ? 'أي تعليمات بخصوص التغليف أو الفحص أو ملاحظات الاسترداد...' : 'Any instructions for packaging, inspection, or refund note...')
                                }
                                value={vendorNote}
                                onChange={(e) => setVendorNote(e.target.value)}
                                className="text-xs rounded-xl"
                            />
                            {noteError && (
                                <p className="text-[11px] text-destructive mt-1">{noteError}</p>
                            )}
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isSubmitting}
                                onClick={() => {
                                    setActionModal(null);
                                    setVendorNote('');
                                    setNoteError(null);
                                }}
                                className="rounded-xl text-xs"
                            >
                                {isRtl ? 'إلغاء' : 'Cancel'}
                            </Button>

                            {actionModal.type === 'approve' && (
                                <Button
                                    size="sm"
                                    disabled={isSubmitting}
                                    onClick={() => handleApprove(actionModal.returnId)}
                                    className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-60 gap-1.5"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="size-3.5 animate-spin" />
                                            <span>{isRtl ? 'جاري القبول...' : 'Approving...'}</span>
                                        </>
                                    ) : (
                                        <span>{isRtl ? 'تأكيد القبول' : 'Confirm Approval'}</span>
                                    )}
                                </Button>
                            )}

                            {actionModal.type === 'reject' && (
                                <Button
                                    size="sm"
                                    variant="destructive"
                                    disabled={isSubmitting}
                                    onClick={() => handleReject(actionModal.returnId)}
                                    className="rounded-xl text-xs bg-red-600 hover:bg-red-700 text-white font-semibold disabled:opacity-60 shadow-xs gap-1.5"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="size-3.5 animate-spin" />
                                            <span>{isRtl ? 'جاري الرفض...' : 'Rejecting...'}</span>
                                        </>
                                    ) : (
                                        <span>{isRtl ? 'تأكيد الرفض' : 'Confirm Rejection'}</span>
                                    )}
                                </Button>
                            )}

                            {actionModal.type === 'complete' && (
                                <Button
                                    size="sm"
                                    disabled={isSubmitting}
                                    onClick={() => handleComplete(actionModal.returnId)}
                                    className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-60 gap-1.5"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="size-3.5 animate-spin" />
                                            <span>{isRtl ? 'جاري المعالجة...' : 'Processing...'}</span>
                                        </>
                                    ) : (
                                        <span>{isRtl ? 'تأكيد وصرف الاسترداد' : 'Confirm & Process Refund'}</span>
                                    )}
                                </Button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {confirmReceiveId !== null && (
                <div
                    className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
                    onClick={() => receivingId === null && setConfirmReceiveId(null)}
                >
                    <div
                        className="bg-card border rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4 text-start"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 className="font-bold text-base text-foreground">
                            {isRtl ? 'تأكيد استلام الطرد' : 'Confirm Package Received'}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                            {isRtl ? 'هل تؤكد استلام الطرد المرتجع في مستودع متجرك؟' : 'Confirm package has been received at your return facility?'}
                        </p>
                        <div className="flex justify-end gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={receivingId !== null}
                                onClick={() => setConfirmReceiveId(null)}
                            >
                                {isRtl ? 'إلغاء' : 'Cancel'}
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                disabled={receivingId !== null}
                                onClick={confirmReceive}
                                className="bg-cyan-600 hover:bg-cyan-700 text-white"
                            >
                                {receivingId !== null ? (isRtl ? 'جاري التأكيد...' : 'Confirming...') : (isRtl ? 'تأكيد الاستلام' : 'Confirm Receipt')}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </PanelLayout>
    );
}
