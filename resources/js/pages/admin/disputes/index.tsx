import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    ShieldAlert,
    AlertTriangle,
    CheckCircle2,
    XCircle,
    Store as StoreIcon,
    DollarSign,
    User,
    Wallet,
    Loader2,
} from 'lucide-react';
import { toast } from 'sonner';

interface DisputeItem {
    id: number;
    dispute_number: string;
    order_id: number;
    store_id: number;
    user_id: number;
    reason: string;
    description: string;
    evidence_images?: string[];
    status: 'open' | 'vendor_replied' | 'escalated' | 'resolved_refund' | 'resolved_rejected' | 'closed';
    vendor_reply?: string | null;
    vendor_replied_at?: string | null;
    admin_resolution?: string | null;
    refund_amount?: string | number | null;
    created_at: string;
    order?: {
        id: number;
        order_number: string;
        total: string | number;
        currency: string;
        status: string;
    } | null;
    store?: {
        id: number;
        name: { en: string; ar: string } | string;
        slug: string;
        balance: string | number;
        user?: {
            id: number;
            name: string;
            email: string;
        } | null;
    } | null;
    user?: {
        id: number;
        name: string;
        email: string;
        wallet_balance?: string | number;
    } | null;
}

interface AdminDisputesProps {
    disputes: DisputeItem[];
    filters: {
        status: string;
    };
}

export default function AdminDisputesIndex({ disputes = [], filters }: AdminDisputesProps) {
    const { resolveBilingual } = useLocale();
    const [selectedDispute, setSelectedDispute] = useState<DisputeItem | null>(null);
    const [resolutionAction, setResolutionAction] = useState<'refund_customer' | 'reject_dispute' | 'close'>('refund_customer');
    const [resolutionNotes, setResolutionNotes] = useState('');
    const [refundAmount, setRefundAmount] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleFilter = (status: string) => {
        router.get('/admin/disputes', { status }, { preserveState: true, replace: true });
    };

    const handleResolveSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedDispute || !resolutionNotes.trim()) {
            toast.error('Please specify mediation notes explaining the decision.');
            return;
        }

        setIsSubmitting(true);
        router.patch(
            `/admin/disputes/${selectedDispute.id}/resolve`,
            {
                resolution: resolutionAction,
                admin_resolution: resolutionNotes,
                refund_amount: resolutionAction === 'refund_customer' ? (refundAmount || selectedDispute.order?.total) : null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success('Dispute resolved successfully.');
                    setSelectedDispute(null);
                    setResolutionNotes('');
                    setRefundAmount('');
                },
                onError: () => toast.error('Failed to resolve dispute.'),
                onFinish: () => setIsSubmitting(false),
            }
        );
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'open':
                return <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20 font-bold">Open</Badge>;
            case 'vendor_replied':
                return <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/20 font-bold">Vendor Replied</Badge>;
            case 'escalated':
                return <Badge variant="outline" className="bg-purple-500/10 text-purple-600 border-purple-500/20 font-bold animate-pulse">Escalated</Badge>;
            case 'resolved_refund':
                return <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-bold">Resolved (Refunded)</Badge>;
            case 'resolved_rejected':
            case 'closed':
                return <Badge variant="outline" className="bg-muted text-muted-foreground border-border font-bold">Closed / Rejected</Badge>;
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    return (
        <PanelLayout variant="admin" title="Customer Disputes">
            <Head title="Disputes Mediation - Admin Console" />

            <div className="space-y-6 max-w-7xl mx-auto pb-12">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <ShieldAlert className="size-6 text-primary" />
                            <span>Customer Disputes & Claims</span>
                        </h1>
                        <p className="text-xs text-muted-foreground mt-1">
                            Mediate escalated disputes between buyers and sellers, issue customer wallet refunds, or uphold vendor decisions.
                        </p>
                    </div>
                </div>

                {/* Filter Tabs */}
                <div className="flex flex-wrap items-center gap-2 border-b border-border/60 pb-3">
                    {[
                        { key: 'all', label: 'All Disputes' },
                        { key: 'open', label: 'Open' },
                        { key: 'vendor_replied', label: 'Vendor Replied' },
                        { key: 'escalated', label: 'Escalated to Admin' },
                        { key: 'resolved_refund', label: 'Refunded' },
                        { key: 'closed', label: 'Closed' },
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

                {/* Disputes Table */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-start">
                            <thead className="bg-muted/40 border-b border-border/60 text-muted-foreground font-semibold uppercase text-[11px]">
                                <tr>
                                    <th className="py-3 px-4 text-start">Dispute #</th>
                                    <th className="py-3 px-4 text-start">Order & Store</th>
                                    <th className="py-3 px-4 text-start">Customer</th>
                                    <th className="py-3 px-4 text-start">Reason & Details</th>
                                    <th className="py-3 px-4 text-center">Status</th>
                                    <th className="py-3 px-4 text-end">Mediation</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {disputes.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-12 text-center text-muted-foreground">
                                            No disputes matching current filter.
                                        </td>
                                    </tr>
                                ) : (
                                    disputes.map((disp) => {
                                        const storeName = disp.store?.name ? resolveBilingual(disp.store.name) : 'Store';

                                        return (
                                            <tr key={disp.id} className="hover:bg-muted/20 transition-colors">
                                                <td className="py-3.5 px-4 font-mono font-bold text-foreground">
                                                    #{disp.dispute_number}
                                                </td>

                                                <td className="py-3.5 px-4">
                                                    <div className="font-bold text-foreground">
                                                        Order #{disp.order?.order_number || disp.order_id}
                                                    </div>
                                                    <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                                                        <StoreIcon className="size-3" />
                                                        <span>{storeName}</span>
                                                    </div>
                                                </td>

                                                <td className="py-3.5 px-4">
                                                    <div className="font-semibold text-foreground">
                                                        {disp.user?.name || 'Customer'}
                                                    </div>
                                                    <div className="text-[11px] text-muted-foreground">
                                                        {disp.user?.email}
                                                    </div>
                                                </td>

                                                <td className="py-3.5 px-4 max-w-sm">
                                                    <div className="font-bold text-foreground">{disp.reason}</div>
                                                    <p className="text-[11px] text-muted-foreground truncate">{disp.description}</p>
                                                    {disp.vendor_reply && (
                                                        <div className="text-[11px] text-blue-600 dark:text-blue-400 mt-1 italic truncate">
                                                            Vendor Reply: {disp.vendor_reply}
                                                        </div>
                                                    )}
                                                </td>

                                                <td className="py-3.5 px-4 text-center">
                                                    {getStatusBadge(disp.status)}
                                                </td>

                                                <td className="py-3.5 px-4 text-end">
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="h-7 text-xs font-semibold"
                                                        onClick={() => {
                                                            setSelectedDispute(disp);
                                                            setResolutionNotes(disp.admin_resolution || '');
                                                            setRefundAmount(disp.order?.total ? String(disp.order.total) : '');
                                                        }}
                                                    >
                                                        {disp.resolved_at ? 'View Details' : 'Mediate / Resolve'}
                                                    </Button>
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

            {/* Mediation Modal */}
            {selectedDispute && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
                    <div className="bg-card w-full max-w-lg rounded-2xl border border-border shadow-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-border/60 pb-3">
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <ShieldAlert className="size-5 text-primary" />
                                <span>Mediate Dispute #{selectedDispute.dispute_number}</span>
                            </h2>
                            {getStatusBadge(selectedDispute.status)}
                        </div>

                        {/* Order & Claims Overview */}
                        <div className="space-y-2 text-xs bg-muted/40 p-3.5 rounded-xl border border-border/50">
                            <div className="grid grid-cols-2 gap-2 pb-2 border-b border-border/40">
                                <div>
                                    <span className="text-muted-foreground">Order Amount:</span>{' '}
                                    <strong className="text-foreground">${Number(selectedDispute.order?.total || 0).toFixed(2)}</strong>
                                </div>
                                <div>
                                    <span className="text-muted-foreground">Store Balance:</span>{' '}
                                    <strong className="text-foreground">${Number(selectedDispute.store?.balance || 0).toFixed(2)}</strong>
                                </div>
                            </div>
                            <div>
                                <span className="text-muted-foreground font-semibold">Customer Claim:</span>
                                <p className="mt-1 text-foreground whitespace-pre-wrap bg-background p-2.5 rounded-lg border border-border/40">
                                    {selectedDispute.description}
                                </p>
                            </div>
                            {selectedDispute.vendor_reply && (
                                <div>
                                    <span className="text-muted-foreground font-semibold">Vendor Explanation:</span>
                                    <p className="mt-1 text-foreground whitespace-pre-wrap bg-blue-500/5 p-2.5 rounded-lg border border-blue-500/20">
                                        {selectedDispute.vendor_reply}
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Resolution Form */}
                        <form onSubmit={handleResolveSubmit} className="space-y-4">
                            <div className="space-y-1.5">
                                <Label className="text-xs">Mediation Outcome</Label>
                                <div className="grid grid-cols-3 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setResolutionAction('refund_customer')}
                                        className={`p-2.5 rounded-xl border text-xs font-bold text-center transition-all ${
                                            resolutionAction === 'refund_customer'
                                                ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600'
                                                : 'border-border/70 hover:bg-muted/40 text-muted-foreground'
                                        }`}
                                    >
                                        Refund Wallet
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setResolutionAction('reject_dispute')}
                                        className={`p-2.5 rounded-xl border text-xs font-bold text-center transition-all ${
                                            resolutionAction === 'reject_dispute'
                                                ? 'border-red-500 bg-red-500/10 text-red-600'
                                                : 'border-border/70 hover:bg-muted/40 text-muted-foreground'
                                        }`}
                                    >
                                        Reject Claim
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setResolutionAction('close')}
                                        className={`p-2.5 rounded-xl border text-xs font-bold text-center transition-all ${
                                            resolutionAction === 'close'
                                                ? 'border-primary bg-primary/10 text-primary'
                                                : 'border-border/70 hover:bg-muted/40 text-muted-foreground'
                                        }`}
                                    >
                                        Close Case
                                    </button>
                                </div>
                            </div>

                            {resolutionAction === 'refund_customer' && (
                                <div className="space-y-1.5">
                                    <Label htmlFor="refund_amt" className="text-xs">
                                        Refund Amount ($) to Customer Wallet
                                    </Label>
                                    <Input
                                        id="refund_amt"
                                        type="number"
                                        step="0.01"
                                        value={refundAmount}
                                        onChange={(e) => setRefundAmount(e.target.value)}
                                        className="h-9 text-xs"
                                        placeholder={String(selectedDispute.order?.total || '0.00')}
                                    />
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <Label htmlFor="adm_notes" className="text-xs">
                                    Administrative Mediation Notes (Required)
                                </Label>
                                <Textarea
                                    id="adm_notes"
                                    rows={3}
                                    placeholder="Explain reasoning and instructions for both buyer and seller..."
                                    value={resolutionNotes}
                                    onChange={(e) => setResolutionNotes(e.target.value)}
                                    required
                                    className="text-xs"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={isSubmitting}
                                    onClick={() => setSelectedDispute(null)}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    size="sm"
                                    disabled={isSubmitting}
                                    className="font-bold"
                                >
                                    {isSubmitting && <Loader2 className="size-3.5 animate-spin mr-1.5" />}
                                    Finalize Decision
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </PanelLayout>
    );
}
