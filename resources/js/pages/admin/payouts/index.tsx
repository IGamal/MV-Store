import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    DollarSign,
    Clock,
    CheckCircle2,
    XCircle,
    Store as StoreIcon,
    User,
    CreditCard,
    Filter,
    ArrowUpRight,
    Loader2,
    AlertCircle,
    FileText,
} from 'lucide-react';
import { toast } from 'sonner';

interface PayoutItem {
    id: number;
    store_id: number;
    amount: string | number;
    payment_method: string;
    payout_details: Record<string, any>;
    status: 'pending' | 'processing' | 'completed' | 'rejected';
    notes?: string | null;
    transaction_reference?: string | null;
    admin_notes?: string | null;
    processed_at?: string | null;
    created_at: string;
    store?: {
        id: number;
        name: { en: string; ar: string } | string;
        slug: string;
        balance: string | number;
        user?: {
            id: number;
            name: string;
            email: string;
            phone?: string | null;
        } | null;
    } | null;
}

interface AdminPayoutsProps {
    payouts: PayoutItem[];
    filters: {
        status: string;
    };
    stats: {
        totalPaidOut: number;
        pendingAmount: number;
        pendingCount: number;
        completedCount: number;
    };
}

export default function AdminPayouts({ payouts = [], filters, stats }: AdminPayoutsProps) {
    const { resolveBilingual } = useLocale();
    const [actionModal, setActionModal] = useState<{
        payout: PayoutItem | null;
        action: 'completed' | 'rejected' | 'processing' | null;
    }>({ payout: null, action: null });
    const [transactionRef, setTransactionRef] = useState('');
    const [adminNotes, setAdminNotes] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleFilter = (status: string) => {
        router.get('/admin/payouts', { status }, { preserveState: true, replace: true });
    };

    const handleStatusSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!actionModal.payout || !actionModal.action) return;

        if (actionModal.action === 'rejected' && !adminNotes.trim()) {
            toast.error('Please specify a rejection reason for the vendor.');
            return;
        }

        setIsSubmitting(true);
        router.patch(
            `/admin/payouts/${actionModal.payout.id}/status`,
            {
                status: actionModal.action,
                transaction_reference: transactionRef,
                admin_notes: adminNotes,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(
                        actionModal.action === 'completed'
                            ? 'Payout marked as completed successfully.'
                            : actionModal.action === 'rejected'
                            ? 'Payout rejected and funds returned to vendor balance.'
                            : 'Payout status updated to processing.'
                    );
                    setActionModal({ payout: null, action: null });
                    setTransactionRef('');
                    setAdminNotes('');
                },
                onError: () => {
                    toast.error('Failed to update payout status. Please try again.');
                },
                onFinish: () => setIsSubmitting(false),
            }
        );
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'pending':
                return (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20 font-bold gap-1">
                        <Clock className="size-3" /> Pending
                    </Badge>
                );
            case 'processing':
                return (
                    <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/20 font-bold gap-1">
                        <Loader2 className="size-3 animate-spin" /> Processing
                    </Badge>
                );
            case 'completed':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-bold gap-1">
                        <CheckCircle2 className="size-3" /> Completed
                    </Badge>
                );
            case 'rejected':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 border-red-500/20 font-bold gap-1">
                        <XCircle className="size-3" /> Rejected
                    </Badge>
                );
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    return (
        <PanelLayout variant="admin" title="Vendor Payouts">
            <Head title="Vendor Payouts - Admin Console" />

            <div className="space-y-6 max-w-7xl mx-auto pb-12">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <DollarSign className="size-6 text-primary" />
                            <span>Vendor Payout Requests</span>
                        </h1>
                        <p className="text-xs text-muted-foreground mt-1">
                            Review and approve vendor fund withdrawals, log transaction IDs, and manage seller balances.
                        </p>
                    </div>
                </div>

                {/* Metric Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
                        <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                            <span>Total Disbursed</span>
                            <CheckCircle2 className="size-4 text-emerald-500" />
                        </div>
                        <div className="text-2xl font-bold text-foreground mt-2">
                            ${Number(stats.totalPaidOut || 0).toFixed(2)}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">
                            {stats.completedCount} payouts successfully completed
                        </p>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
                        <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                            <span>Pending Payouts Amount</span>
                            <Clock className="size-4 text-amber-500" />
                        </div>
                        <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-2">
                            ${Number(stats.pendingAmount || 0).toFixed(2)}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">
                            {stats.pendingCount} withdrawal requests awaiting review
                        </p>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
                        <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                            <span>Pending Queue</span>
                            <Filter className="size-4 text-primary" />
                        </div>
                        <div className="text-2xl font-bold text-foreground mt-2">
                            {stats.pendingCount}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">Action required by administrator</p>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
                        <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                            <span>Disbursed Requests</span>
                            <CreditCard className="size-4 text-blue-500" />
                        </div>
                        <div className="text-2xl font-bold text-foreground mt-2">
                            {stats.completedCount}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">Lifetime fulfilled transactions</p>
                    </div>
                </div>

                {/* Filter Tabs */}
                <div className="flex flex-wrap items-center gap-2 border-b border-border/60 pb-3">
                    {[
                        { key: 'all', label: 'All Payouts' },
                        { key: 'pending', label: `Pending (${stats.pendingCount})` },
                        { key: 'processing', label: 'In Processing' },
                        { key: 'completed', label: 'Completed' },
                        { key: 'rejected', label: 'Rejected / Refunded' },
                    ].map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => handleFilter(tab.key)}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                (filters.status || 'all') === tab.key
                                    ? 'bg-primary text-primary-foreground shadow-xs'
                                    : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Payouts Table */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-start">
                            <thead className="bg-muted/40 border-b border-border/60 text-muted-foreground font-semibold uppercase text-[11px]">
                                <tr>
                                    <th className="py-3 px-4 text-start">ID & Date</th>
                                    <th className="py-3 px-4 text-start">Storefront & Vendor</th>
                                    <th className="py-3 px-4 text-center">Method</th>
                                    <th className="py-3 px-4 text-end">Amount</th>
                                    <th className="py-3 px-4 text-start">Recipient Details</th>
                                    <th className="py-3 px-4 text-center">Status</th>
                                    <th className="py-3 px-4 text-end">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {payouts.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="text-center py-12 text-muted-foreground">
                                            <DollarSign className="size-8 mx-auto mb-2 opacity-40" />
                                            <p className="font-medium">No payout requests found matching this filter.</p>
                                        </td>
                                    </tr>
                                ) : (
                                    payouts.map((payout) => {
                                        const storeName = payout.store?.name
                                            ? resolveBilingual(payout.store.name)
                                            : 'Unknown Store';

                                        return (
                                            <tr key={payout.id} className="hover:bg-muted/20 transition-colors">
                                                <td className="py-3.5 px-4 font-mono">
                                                    <div className="font-bold text-foreground">#{payout.id}</div>
                                                    <div className="text-[11px] text-muted-foreground">
                                                        {new Date(payout.created_at).toLocaleDateString()}
                                                    </div>
                                                </td>

                                                <td className="py-3.5 px-4">
                                                    <div className="flex flex-col gap-0.5">
                                                        {payout.store ? (
                                                            <Link
                                                                href={`/admin/stores/${payout.store.id}`}
                                                                className="font-bold text-primary hover:underline inline-flex items-center gap-1"
                                                            >
                                                                <StoreIcon className="size-3" />
                                                                <span>{storeName}</span>
                                                            </Link>
                                                        ) : (
                                                            <span className="font-bold text-foreground">Store #{payout.store_id}</span>
                                                        )}
                                                        {payout.store?.user && (
                                                            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                                                                <User className="size-3" />
                                                                {payout.store.user.name} ({payout.store.user.email})
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>

                                                <td className="py-3.5 px-4 text-center">
                                                    <span className="inline-flex items-center px-2 py-0.5 rounded-md font-semibold text-[11px] bg-muted capitalize border border-border/60">
                                                        {payout.payment_method.replace('_', ' ')}
                                                    </span>
                                                </td>

                                                <td className="py-3.5 px-4 text-end">
                                                    <div className="font-extrabold text-foreground text-sm">
                                                        ${Number(payout.amount).toFixed(2)}
                                                    </div>
                                                </td>

                                                <td className="py-3.5 px-4 max-w-xs">
                                                    <div className="text-[11px] space-y-0.5 bg-muted/40 p-2 rounded-lg border border-border/40 font-mono">
                                                        {payout.payout_details && typeof payout.payout_details === 'object' ? (
                                                            Object.entries(payout.payout_details).map(([k, v]) => (
                                                                <div key={k} className="truncate">
                                                                    <span className="text-muted-foreground capitalize">{k.replace('_', ' ')}:</span>{' '}
                                                                    <span className="font-semibold text-foreground">{String(v)}</span>
                                                                </div>
                                                            ))
                                                        ) : (
                                                            <span className="text-muted-foreground">None provided</span>
                                                        )}
                                                    </div>
                                                    {payout.transaction_reference && (
                                                        <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 font-semibold flex items-center gap-1">
                                                            <span>Tx Ref:</span>
                                                            <span className="font-mono">{payout.transaction_reference}</span>
                                                        </div>
                                                    )}
                                                    {payout.admin_notes && (
                                                        <div className="text-[10px] text-muted-foreground mt-0.5 italic">
                                                            Note: {payout.admin_notes}
                                                        </div>
                                                    )}
                                                </td>

                                                <td className="py-3.5 px-4 text-center">
                                                    {getStatusBadge(payout.status)}
                                                </td>

                                                <td className="py-3.5 px-4 text-end">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        {payout.status === 'pending' && (
                                                            <>
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    className="h-7 text-xs border-blue-500/30 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                                                                    onClick={() => setActionModal({ payout, action: 'processing' })}
                                                                >
                                                                    Process
                                                                </Button>
                                                                <Button
                                                                    size="sm"
                                                                    className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                                                                    onClick={() => {
                                                                        setActionModal({ payout, action: 'completed' });
                                                                        setTransactionRef('');
                                                                        setAdminNotes('');
                                                                    }}
                                                                >
                                                                    Complete
                                                                </Button>
                                                                <Button
                                                                    size="sm"
                                                                    variant="destructive"
                                                                    className="h-7 text-xs"
                                                                    onClick={() => {
                                                                        setActionModal({ payout, action: 'rejected' });
                                                                        setTransactionRef('');
                                                                        setAdminNotes('');
                                                                    }}
                                                                >
                                                                    Reject
                                                                </Button>
                                                            </>
                                                        )}

                                                        {payout.status === 'processing' && (
                                                            <>
                                                                <Button
                                                                    size="sm"
                                                                    className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                                                                    onClick={() => {
                                                                        setActionModal({ payout, action: 'completed' });
                                                                        setTransactionRef('');
                                                                        setAdminNotes('');
                                                                    }}
                                                                >
                                                                    Complete
                                                                </Button>
                                                                <Button
                                                                    size="sm"
                                                                    variant="destructive"
                                                                    className="h-7 text-xs"
                                                                    onClick={() => {
                                                                        setActionModal({ payout, action: 'rejected' });
                                                                        setTransactionRef('');
                                                                        setAdminNotes('');
                                                                    }}
                                                                >
                                                                    Reject
                                                                </Button>
                                                            </>
                                                        )}

                                                        {(payout.status === 'completed' || payout.status === 'rejected') && (
                                                            <span className="text-[11px] text-muted-foreground font-mono">
                                                                {payout.processed_at ? new Date(payout.processed_at).toLocaleDateString() : 'Settled'}
                                                            </span>
                                                        )}
                                                    </div>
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

            {/* Action Confirmation Modal */}
            {actionModal.action && actionModal.payout && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
                    <div className="bg-card w-full max-w-md rounded-2xl border border-border shadow-xl p-6 space-y-4">
                        <div className="flex items-center gap-2">
                            {actionModal.action === 'completed' ? (
                                <CheckCircle2 className="size-5 text-emerald-500" />
                            ) : actionModal.action === 'rejected' ? (
                                <AlertCircle className="size-5 text-red-500" />
                            ) : (
                                <Clock className="size-5 text-blue-500" />
                            )}
                            <h2 className="text-base font-bold text-foreground">
                                {actionModal.action === 'completed' && 'Mark Payout as Completed'}
                                {actionModal.action === 'rejected' && 'Reject Payout & Refund Store'}
                                {actionModal.action === 'processing' && 'Mark Payout as Processing'}
                            </h2>
                        </div>

                        <p className="text-xs text-muted-foreground">
                            {actionModal.action === 'completed' &&
                                `Record transaction details for withdrawal request #${actionModal.payout.id} ($${Number(actionModal.payout.amount).toFixed(2)}).`}
                            {actionModal.action === 'rejected' &&
                                `Reject withdrawal #${actionModal.payout.id}. The amount of $${Number(actionModal.payout.amount).toFixed(2)} will be refunded back to the vendor's storefront balance automatically.`}
                            {actionModal.action === 'processing' &&
                                `Move payout #${actionModal.payout.id} to Processing state while bank transfer or transaction clears.`}
                        </p>

                        <form onSubmit={handleStatusSubmit} className="space-y-4">
                            {actionModal.action === 'completed' && (
                                <div className="space-y-1.5">
                                    <Label htmlFor="tx-ref" className="text-xs">
                                        Bank / Gate Reference ID (Optional)
                                    </Label>
                                    <Input
                                        id="tx-ref"
                                        placeholder="e.g. TXN-984028472 or Wire Ref"
                                        value={transactionRef}
                                        onChange={(e) => setTransactionRef(e.target.value)}
                                        className="h-9 text-xs font-mono"
                                    />
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <Label htmlFor="notes" className="text-xs">
                                    {actionModal.action === 'rejected' ? 'Rejection Reason (Required)' : 'Admin Notes (Optional)'}
                                </Label>
                                <textarea
                                    id="notes"
                                    rows={3}
                                    placeholder={
                                        actionModal.action === 'rejected'
                                            ? 'Explain why this withdrawal cannot be processed...'
                                            : 'Add any reference notes for this transaction...'
                                    }
                                    value={adminNotes}
                                    onChange={(e) => setAdminNotes(e.target.value)}
                                    required={actionModal.action === 'rejected'}
                                    className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={isSubmitting}
                                    onClick={() => setActionModal({ payout: null, action: null })}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    size="sm"
                                    disabled={isSubmitting}
                                    className={
                                        actionModal.action === 'rejected'
                                            ? 'bg-red-600 hover:bg-red-700 text-white'
                                            : 'bg-primary text-primary-foreground'
                                    }
                                >
                                    {isSubmitting && <Loader2 className="size-3.5 animate-spin mr-1.5" />}
                                    Confirm Update
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </PanelLayout>
    );
}
