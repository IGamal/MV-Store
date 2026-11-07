import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useTableSort } from '@/hooks/use-table-sort';
import { SortableHeader } from '@/components/ui/sortable-header';
import { SortControlToolbar } from '@/components/ui/sort-control-toolbar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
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
    const { t, resolveBilingual } = useLocale();
    const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
    const [actionModal, setActionModal] = useState<{
        type: 'approve' | 'reject' | 'complete';
        returnId: number;
        returnNumber: string;
    } | null>(null);
    const [vendorNote, setVendorNote] = useState('');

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
        { key: 'refund_amount', label: 'Refund Amount' },
        { key: 'return_number', label: 'Return #' },
        { key: 'order.order_number', label: t('sort.order') },
        { key: 'status', label: t('sort.status') },
    ];

    const handleApprove = (id: number) => {
        router.patch(`/vendor/returns/${id}/approve`, {
            vendor_notes: vendorNote || 'Return request approved. Please ship to our store address.',
        }, {
            onSuccess: () => {
                setActionModal(null);
                setVendorNote('');
            },
        });
    };

    const handleReject = (id: number) => {
        if (!vendorNote.trim()) {
            alert('Please provide a reason for rejecting the return.');
            return;
        }
        router.patch(`/vendor/returns/${id}/reject`, {
            vendor_notes: vendorNote,
        }, {
            onSuccess: () => {
                setActionModal(null);
                setVendorNote('');
            },
        });
    };

    const handleReceive = (id: number) => {
        if (confirm('Confirm package has been received at your return facility?')) {
            router.patch(`/vendor/returns/${id}/receive`);
        }
    };

    const handleComplete = (id: number) => {
        router.patch(`/vendor/returns/${id}/complete`, {
            vendor_notes: vendorNote || 'Return accepted. Refund issued to customer.',
        }, {
            onSuccess: () => {
                setActionModal(null);
                setVendorNote('');
            },
        });
    };

    const getStatusBadge = (status: VendorReturnData['status']) => {
        switch (status) {
            case 'completed':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] font-bold uppercase">
                        Completed
                    </Badge>
                );
            case 'approved':
                return (
                    <Badge variant="outline" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 text-[10px] font-bold uppercase">
                        Approved
                    </Badge>
                );
            case 'in_transit':
                return (
                    <Badge variant="outline" className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20 text-[10px] font-bold uppercase">
                        In Transit
                    </Badge>
                );
            case 'received':
                return (
                    <Badge variant="outline" className="bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20 text-[10px] font-bold uppercase">
                        Received
                    </Badge>
                );
            case 'rejected':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20 text-[10px] font-bold uppercase">
                        Rejected
                    </Badge>
                );
            case 'cancelled':
                return (
                    <Badge variant="outline" className="bg-muted text-muted-foreground border-border/80 text-[10px] font-bold uppercase">
                        Cancelled
                    </Badge>
                );
            default:
                return (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 text-[10px] font-bold uppercase">
                        Pending
                    </Badge>
                );
        }
    };

    return (
        <PanelLayout variant="vendor" title="Returns Management">
            <Head title="Returns - Vendor Portal" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <RotateCcw className="size-6 text-primary" />
                            <span>Customer Return Requests</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            Manage 30-day returns and refund requests for products sold by your store.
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
                                <span className="hidden sm:inline">Table</span>
                            </Button>
                            <Button
                                type="button"
                                variant={viewMode === 'cards' ? 'default' : 'ghost'}
                                size="sm"
                                onClick={() => setViewMode('cards')}
                                className="h-7 px-2.5 text-xs gap-1.5"
                            >
                                <LayoutList className="size-3.5" />
                                <span className="hidden sm:inline">Cards</span>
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
                    countLabel="Returns"
                />

                {/* Main Content Area */}
                {viewMode === 'table' ? (
                    <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                        <div className="overflow-x-auto">
                            <table className="w-full text-xs text-start">
                                <thead className="bg-muted/40 border-b border-border/60 font-semibold text-muted-foreground uppercase text-[11px]">
                                    <tr>
                                        <SortableHeader sortKey="return_number" currentKey={sortKey} currentDirection={sortDirection} onSort={handleSort}>
                                            Return #
                                        </SortableHeader>
                                        <SortableHeader sortKey="order.order_number" currentKey={sortKey} currentDirection={sortDirection} onSort={handleSort}>
                                            Order #
                                        </SortableHeader>
                                        <th className="py-3 px-4 text-start">Customer</th>
                                        <th className="py-3 px-4 text-start">Items Returned</th>
                                        <SortableHeader sortKey="refund_amount" currentKey={sortKey} currentDirection={sortDirection} onSort={handleSort}>
                                            Refund
                                        </SortableHeader>
                                        <SortableHeader sortKey="created_at" currentKey={sortKey} currentDirection={sortDirection} onSort={handleSort}>
                                            {t('sort.date')}
                                        </SortableHeader>
                                        <SortableHeader sortKey="status" currentKey={sortKey} currentDirection={sortDirection} onSort={handleSort}>
                                            {t('sort.status')}
                                        </SortableHeader>
                                        <th className="py-3 px-4 text-end">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border/60">
                                    {sortedItems.length === 0 ? (
                                        <tr>
                                            <td colSpan={8} className="py-12 text-center text-muted-foreground">
                                                No return requests found for your store.
                                            </td>
                                        </tr>
                                    ) : (
                                        sortedItems.map((item) => (
                                            <tr key={item.id} className="hover:bg-muted/20 transition-colors">
                                                <td className="py-3 px-4 font-mono font-bold text-foreground">
                                                    {item.return_number}
                                                </td>
                                                <td className="py-3 px-4 font-mono text-muted-foreground">
                                                    #{item.order?.order_number}
                                                </td>
                                                <td className="py-3 px-4">
                                                    <div className="font-semibold text-foreground">{item.user?.name}</div>
                                                    <div className="text-[11px] text-muted-foreground">{item.user?.email}</div>
                                                </td>
                                                <td className="py-3 px-4">
                                                    <div className="max-w-xs space-y-0.5">
                                                        {item.items.map((it) => (
                                                            <div key={it.id} className="truncate text-foreground font-medium">
                                                                {it.quantity}x {it.order_item?.product?.name ? resolveBilingual(it.order_item.product.name, 'Product') : 'Product'}
                                                            </div>
                                                        ))}
                                                        <div className="text-[10px] text-muted-foreground capitalize">
                                                            Reason: {item.reason.replace(/_/g, ' ')}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4 font-bold text-emerald-600 dark:text-emerald-400">
                                                    ${Number(item.refund_amount).toFixed(2)}
                                                </td>
                                                <td className="py-3 px-4 text-muted-foreground whitespace-nowrap">
                                                    {new Date(item.requested_at || item.created_at).toLocaleDateString()}
                                                </td>
                                                <td className="py-3 px-4">
                                                    {getStatusBadge(item.status)}
                                                </td>
                                                <td className="py-3 px-4 text-end">
                                                    <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                                        {item.status === 'pending' && (
                                                            <>
                                                                <Button
                                                                    size="sm"
                                                                    onClick={() => setActionModal({ type: 'approve', returnId: item.id, returnNumber: item.return_number })}
                                                                    className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                                                                >
                                                                    <CheckCircle2 className="size-3" />
                                                                    <span>Approve</span>
                                                                </Button>
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={() => setActionModal({ type: 'reject', returnId: item.id, returnNumber: item.return_number })}
                                                                    className="h-7 text-xs gap-1 text-destructive border-destructive/30 hover:bg-destructive/10"
                                                                >
                                                                    <XCircle className="size-3" />
                                                                    <span>Reject</span>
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
                                                                <span>Mark Received</span>
                                                            </Button>
                                                        )}

                                                        {item.status === 'received' && (
                                                            <Button
                                                                size="sm"
                                                                onClick={() => setActionModal({ type: 'complete', returnId: item.id, returnNumber: item.return_number })}
                                                                className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                                                            >
                                                                <DollarSign className="size-3" />
                                                                <span>Issue Refund</span>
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
                                No return requests found for your store.
                            </div>
                        ) : (
                            sortedItems.map((item) => (
                                <div key={item.id} className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-4">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border/60">
                                        <div className="flex items-center gap-2.5">
                                            <span className="font-mono font-bold text-base text-foreground">
                                                {item.return_number}
                                            </span>
                                            {getStatusBadge(item.status)}
                                            <span className="text-xs text-muted-foreground">
                                                Order #{item.order?.order_number}
                                            </span>
                                        </div>
                                        <div className="text-xs font-bold text-emerald-600">
                                            Refund: ${Number(item.refund_amount).toFixed(2)}
                                        </div>
                                    </div>

                                    <div className="text-xs space-y-1">
                                        <div className="font-semibold text-foreground">
                                            Customer: {item.user?.name} ({item.user?.email})
                                        </div>
                                        <div className="text-muted-foreground capitalize">
                                            Reason: {item.reason.replace(/_/g, ' ')}
                                            {item.customer_notes && ` • "${item.customer_notes}"`}
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/50">
                                        {item.status === 'pending' && (
                                            <>
                                                <Button
                                                    size="sm"
                                                    onClick={() => setActionModal({ type: 'approve', returnId: item.id, returnNumber: item.return_number })}
                                                    className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                                                >
                                                    <CheckCircle2 className="size-3" />
                                                    <span>Approve</span>
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => setActionModal({ type: 'reject', returnId: item.id, returnNumber: item.return_number })}
                                                    className="h-7 text-xs gap-1 text-destructive border-destructive/30 hover:bg-destructive/10"
                                                >
                                                    <XCircle className="size-3" />
                                                    <span>Reject</span>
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
                                                <span>Mark Received</span>
                                            </Button>
                                        )}

                                        {item.status === 'received' && (
                                            <Button
                                                size="sm"
                                                onClick={() => setActionModal({ type: 'complete', returnId: item.id, returnNumber: item.return_number })}
                                                className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                                            >
                                                <DollarSign className="size-3" />
                                                <span>Issue Refund</span>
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
                                    ? 'Approve Return Request'
                                    : actionModal.type === 'reject'
                                    ? 'Reject Return Request'
                                    : 'Complete Return & Refund'}
                            </h3>
                            <span className="font-mono text-xs text-muted-foreground">
                                {actionModal.returnNumber}
                            </span>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold text-foreground block">
                                {actionModal.type === 'reject'
                                    ? 'Reason for Rejection *'
                                    : 'Instructions / Notes for Customer (Optional)'}
                            </label>
                            <Textarea
                                rows={4}
                                placeholder={
                                    actionModal.type === 'reject'
                                        ? 'Explain why this return cannot be accepted...'
                                        : 'Any instructions for packaging, inspection, or refund note...'
                                }
                                value={vendorNote}
                                onChange={(e) => setVendorNote(e.target.value)}
                                className="text-xs rounded-xl"
                            />
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setActionModal(null);
                                    setVendorNote('');
                                }}
                                className="rounded-xl text-xs"
                            >
                                Cancel
                            </Button>

                            {actionModal.type === 'approve' && (
                                <Button
                                    size="sm"
                                    onClick={() => handleApprove(actionModal.returnId)}
                                    className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                                >
                                    Confirm Approval
                                </Button>
                            )}

                            {actionModal.type === 'reject' && (
                                <Button
                                    size="sm"
                                    onClick={() => handleReject(actionModal.returnId)}
                                    className="rounded-xl text-xs bg-destructive text-destructive-foreground hover:bg-destructive/90 font-semibold"
                                >
                                    Confirm Rejection
                                </Button>
                            )}

                            {actionModal.type === 'complete' && (
                                <Button
                                    size="sm"
                                    onClick={() => handleComplete(actionModal.returnId)}
                                    className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                                >
                                    Confirm & Process Refund
                                </Button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </PanelLayout>
    );
}
