import React, { useState, useEffect } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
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
    selectedDisputeId?: number | null;
}

export default function AdminDisputesIndex({ disputes = [], filters, selectedDisputeId }: AdminDisputesProps) {
    const { resolveBilingual, isRtl, t } = useLocale();
    const { format } = useCurrency();
    const [selectedDispute, setSelectedDispute] = useState<DisputeItem | null>(null);
    const [resolutionAction, setResolutionAction] = useState<'refund_customer' | 'reject_dispute' | 'close'>('refund_customer');
    const [resolutionNotes, setResolutionNotes] = useState('');
    const [refundAmount, setRefundAmount] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const isFinalizedDispute = (status?: string) =>
        status === 'resolved_refund' || status === 'resolved_rejected' || status === 'closed';

    const openDisputeModal = (disp: DisputeItem) => {
        setSelectedDispute(disp);
        setResolutionAction('refund_customer');
        setResolutionNotes(disp.admin_resolution || '');
        setRefundAmount(disp.order?.total ? String(disp.order.total) : '');
    };

    useEffect(() => {
        let targetId = selectedDisputeId;
        if (!targetId && typeof window !== 'undefined') {
            const urlParams = new URLSearchParams(window.location.search);
            const param = urlParams.get('dispute');
            if (param) targetId = Number(param);
        }

        if (targetId) {
            const target = disputes.find((d) => d.id === Number(targetId));
            if (target) {
                openDisputeModal(target);
            }
        }
    }, [selectedDisputeId, disputes]);

    const handleFilter = (status: string) => {
        router.get('/admin/disputes', { status }, { preserveState: true, replace: true });
    };

    const handleResolveSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedDispute || isFinalizedDispute(selectedDispute.status) || isSubmitting) return;
        if (!resolutionNotes.trim()) {
            toast.error(isRtl ? 'يرجى توضيح ملاحظات الوساطة لتبرير القرار.' : 'Please specify mediation notes explaining the decision.');
            return;
        }
        const numericRefund = Number(refundAmount || selectedDispute.order?.total || 0);
        if (resolutionAction === 'refund_customer' && (!Number.isFinite(numericRefund) || numericRefund <= 0)) {
            toast.error(isRtl ? 'يرجى إدخال مبلغ استرداد صالح أكبر من 0.' : 'Please enter a valid refund amount greater than 0.');
            return;
        }

        setIsSubmitting(true);
        router.patch(
            `/admin/disputes/${selectedDispute.id}/resolve`,
            {
                resolution: resolutionAction,
                admin_resolution: resolutionNotes,
                refund_amount: resolutionAction === 'refund_customer' ? numericRefund : null,
            },
            {
                preserveScroll: true,
                onSuccess: (page: any) => {
                    if (!page?.props?.flash?.error) {
                        toast.success(isRtl ? 'تم حل النزاع بنجاح.' : 'Dispute resolved successfully.');
                        setSelectedDispute(null);
                        setResolutionNotes('');
                        setRefundAmount('');
                    }
                },
                onError: () => toast.error(isRtl ? 'فشل حل النزاع.' : 'Failed to resolve dispute.'),
                onFinish: () => setIsSubmitting(false),
            }
        );
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'open':
                return <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20 font-bold">{isRtl ? 'مفتوح' : 'Open'}</Badge>;
            case 'vendor_replied':
                return <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/20 font-bold">{isRtl ? 'رد البائع' : 'Vendor Replied'}</Badge>;
            case 'escalated':
                return <Badge variant="outline" className="bg-purple-500/10 text-purple-600 border-purple-500/20 font-bold animate-pulse">{isRtl ? 'مُصعّد' : 'Escalated'}</Badge>;
            case 'resolved_refund':
                return <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-bold">{isRtl ? 'تم الحل (استرداد)' : 'Resolved (Refunded)'}</Badge>;
            case 'resolved_rejected':
            case 'closed':
                return <Badge variant="outline" className="bg-muted text-muted-foreground border-border font-bold">{isRtl ? 'مغلق / مرفوض' : 'Closed / Rejected'}</Badge>;
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    return (
        <PanelLayout variant="admin" title={isRtl ? 'نزاعات العملاء' : 'Customer Disputes'}>
            <Head title={isRtl ? 'الوساطة في النزاعات - لوحة الإدارة' : 'Disputes Mediation - Admin Console'} />

            <div className="space-y-6 max-w-7xl mx-auto pb-12">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <ShieldAlert className="size-6 text-primary" />
                            <span>{isRtl ? 'نزاعات ومطالبات العملاء' : 'Customer Disputes & Claims'}</span>
                        </h1>
                        <p className="text-xs text-muted-foreground mt-1">
                            {isRtl
                                ? 'الوساطة في النزاعات المصعدة بين المشترين والبائعين، وإصدار مبالغ الاسترداد لمحفظة العميل أو تثبيت قرارات التاجر.'
                                : 'Mediate escalated disputes between buyers and sellers, issue customer wallet refunds, or uphold vendor decisions.'}
                        </p>
                    </div>
                </div>

                {/* Filter Tabs */}
                <div className="flex flex-wrap items-center gap-2 border-b border-border/60 pb-3">
                    {[
                        { key: 'all', label: isRtl ? 'جميع النزاعات' : 'All Disputes' },
                        { key: 'open', label: isRtl ? 'مفتوحة' : 'Open' },
                        { key: 'vendor_replied', label: isRtl ? 'تم رد البائع' : 'Vendor Replied' },
                        { key: 'escalated', label: isRtl ? 'مصعدة للإدارة' : 'Escalated to Admin' },
                        { key: 'resolved_refund', label: isRtl ? 'تم الاسترداد' : 'Refunded' },
                        { key: 'resolved_rejected', label: isRtl ? 'مرفوضة' : 'Rejected' },
                        { key: 'closed', label: isRtl ? 'مغلقة' : 'Closed' },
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
                                    <th className="py-3 px-4 text-start">{isRtl ? 'رقم النزاع' : 'Dispute #'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'الطلب والمتجر' : 'Order & Store'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'العميل' : 'Customer'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'السبب والتفاصيل' : 'Reason & Details'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'الحالة' : 'Status'}</th>
                                    <th className="py-3 px-4 text-end">{isRtl ? 'الوساطة' : 'Mediation'}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {disputes.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-12 text-center text-muted-foreground">
                                            {isRtl ? 'لا توجد نزاعات تطابق التصفية الحالية.' : 'No disputes matching current filter.'}
                                        </td>
                                    </tr>
                                ) : (
                                    disputes.map((disp) => {
                                        const storeName = disp.store?.name ? resolveBilingual(disp.store.name) : (isRtl ? 'المتجر' : 'Store');

                                        return (
                                            <tr key={disp.id} className="hover:bg-muted/20 transition-colors">
                                                <td className="py-3.5 px-4 font-mono font-bold text-foreground">
                                                    #{disp.dispute_number}
                                                </td>

                                                <td className="py-3.5 px-4">
                                                    <div className="font-bold text-foreground">
                                                        {isRtl ? `طلب #${disp.order?.order_number || disp.order_id}` : `Order #${disp.order?.order_number || disp.order_id}`}
                                                    </div>
                                                    <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                                                        <StoreIcon className="size-3" />
                                                        <span>{storeName}</span>
                                                    </div>
                                                </td>

                                                <td className="py-3.5 px-4">
                                                    <div className="font-semibold text-foreground">
                                                        {disp.user?.name || (isRtl ? 'العميل' : 'Customer')}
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
                                                            {isRtl ? 'رد البائع: ' : 'Vendor Reply: '}{disp.vendor_reply}
                                                        </div>
                                                    )}
                                                </td>

                                                <td className="py-3.5 px-4 text-center">
                                                    {getStatusBadge(disp.status)}
                                                </td>

                                                <td className="py-3.5 px-4 text-end">
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="outline"
                                                        className="h-8 text-xs font-semibold cursor-pointer"
                                                        onClick={() => openDisputeModal(disp)}
                                                    >
                                                        {isFinalizedDispute(disp.status) ? (isRtl ? 'عرض التفاصيل' : 'View Details') : (isRtl ? 'وساطة / حل' : 'Mediate / Resolve')}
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
            <Dialog open={selectedDispute !== null} onOpenChange={(open) => { if (!open && !isSubmitting) setSelectedDispute(null); }}>
                <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
                    {selectedDispute && (
                        <>
                            <DialogHeader className="border-b border-border/60 pb-3">
                                <div className="flex flex-wrap items-center justify-between gap-2 pe-6">
                                    <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
                                        <ShieldAlert className="size-5 text-primary" />
                                        <span>{isRtl ? `الوساطة في النزاع #${selectedDispute.dispute_number}` : `Mediate Dispute #${selectedDispute.dispute_number}`}</span>
                                    </DialogTitle>
                                    {getStatusBadge(selectedDispute.status)}
                                </div>
                            </DialogHeader>

                            {/* Order & Claims Overview */}
                            <div className="space-y-2 text-xs bg-muted/40 p-3.5 rounded-xl border border-border/50">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pb-2 border-b border-border/40">
                                    <div>
                                        <span className="text-muted-foreground">{isRtl ? 'قيمة الطلب:' : 'Order Amount:'}</span>{' '}
                                        <strong className="text-foreground">{format(selectedDispute.order?.total || 0)}</strong>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">{isRtl ? 'رصيد المتجر:' : 'Store Balance:'}</span>{' '}
                                        <strong className="text-foreground">{format(selectedDispute.store?.balance || 0)}</strong>
                                    </div>
                                </div>
                                <div>
                                    <span className="text-muted-foreground font-semibold">{isRtl ? 'مطالبة العميل:' : 'Customer Claim:'}</span>
                                    <p className="mt-1 text-foreground whitespace-pre-wrap bg-background p-2.5 rounded-lg border border-border/40">
                                        {selectedDispute.description}
                                    </p>
                                </div>
                                {selectedDispute.vendor_reply && (
                                    <div>
                                        <span className="text-muted-foreground font-semibold">{isRtl ? 'رد البائع:' : 'Vendor Explanation:'}</span>
                                        <p className="mt-1 text-foreground whitespace-pre-wrap bg-blue-500/5 p-2.5 rounded-lg border border-blue-500/20">
                                            {selectedDispute.vendor_reply}
                                        </p>
                                    </div>
                                )}
                            </div>

                            {isFinalizedDispute(selectedDispute.status) ? (
                                <div className="space-y-3">
                                    <div className="p-3.5 rounded-xl bg-emerald-500/5 border border-emerald-500/20 text-xs space-y-1.5">
                                        <div className="font-bold text-foreground">
                                            {isRtl ? 'قرار الإدارة المعتمد' : 'Final Admin Decision'}
                                        </div>
                                        {selectedDispute.refund_amount && Number(selectedDispute.refund_amount) > 0 && (
                                            <div className="text-emerald-600 font-bold">
                                                {isRtl ? 'مبلغ الاسترداد:' : 'Refund Issued:'} {format(selectedDispute.refund_amount)}
                                            </div>
                                        )}
                                        <p className="text-muted-foreground whitespace-pre-wrap">
                                            {selectedDispute.admin_resolution || (isRtl ? 'لا توجد ملاحظات مسجلة.' : 'No resolution notes recorded.')}
                                        </p>
                                    </div>
                                    <div className="flex justify-end">
                                        <Button type="button" variant="outline" size="sm" onClick={() => setSelectedDispute(null)}>
                                            {isRtl ? 'إغلاق' : 'Close'}
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                /* Resolution Form */
                                <form onSubmit={handleResolveSubmit} className="space-y-4">
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">{isRtl ? 'نتيجة الوساطة' : 'Mediation Outcome'}</Label>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setResolutionAction('refund_customer')}
                                                className={`p-2.5 rounded-xl border text-xs font-bold text-center transition-all cursor-pointer ${
                                                    resolutionAction === 'refund_customer'
                                                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600'
                                                        : 'border-border/70 hover:bg-muted/40 text-muted-foreground'
                                                }`}
                                            >
                                                {isRtl ? 'استرداد للمحفظة' : 'Refund Wallet'}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setResolutionAction('reject_dispute')}
                                                className={`p-2.5 rounded-xl border text-xs font-bold text-center transition-all cursor-pointer ${
                                                    resolutionAction === 'reject_dispute'
                                                        ? 'border-red-500 bg-red-500/10 text-red-600'
                                                        : 'border-border/70 hover:bg-muted/40 text-muted-foreground'
                                                }`}
                                            >
                                                {isRtl ? 'رفض المطالبة' : 'Reject Claim'}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setResolutionAction('close')}
                                                className={`p-2.5 rounded-xl border text-xs font-bold text-center transition-all cursor-pointer ${
                                                    resolutionAction === 'close'
                                                        ? 'border-primary bg-primary/10 text-primary'
                                                        : 'border-border/70 hover:bg-muted/40 text-muted-foreground'
                                                }`}
                                            >
                                                {isRtl ? 'إغلاق القضية' : 'Close Case'}
                                            </button>
                                        </div>
                                    </div>

                                    {resolutionAction === 'refund_customer' && (
                                        <div className="space-y-1.5">
                                            <Label htmlFor="refund_amt" className="text-xs">
                                                {isRtl ? 'مبلغ الاسترداد (USD $) إلى محفظة العميل' : 'Refund Amount (USD $) to Customer Wallet'}
                                            </Label>
                                            <Input
                                                id="refund_amt"
                                                type="number"
                                                step="0.01"
                                                min="0.01"
                                                value={refundAmount}
                                                onChange={(e) => setRefundAmount(e.target.value)}
                                                className="h-9 text-xs"
                                                placeholder={String(selectedDispute.order?.total || '0.00')}
                                                required
                                            />
                                        </div>
                                    )}

                                    <div className="space-y-1.5">
                                        <Label htmlFor="adm_notes" className="text-xs">
                                            {isRtl ? 'ملاحظات الوساطة الإدارية (مطلوبة)' : 'Administrative Mediation Notes (Required)'}
                                        </Label>
                                        <Textarea
                                            id="adm_notes"
                                            rows={3}
                                            placeholder={isRtl ? 'وضح أسباب القرار وتوجيهات التعامل للمشتري والبائع...' : 'Explain reasoning and instructions for both buyer and seller...'}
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
                                            {isRtl ? 'إلغاء' : 'Cancel'}
                                        </Button>
                                        <Button
                                            type="submit"
                                            size="sm"
                                            disabled={isSubmitting}
                                            className="font-bold cursor-pointer"
                                        >
                                            {isSubmitting && <Loader2 className="size-3.5 animate-spin me-1.5" />}
                                            <span>{isRtl ? 'اعتماد القرار' : 'Finalize Decision'}</span>
                                        </Button>
                                    </div>
                                </form>
                            )}
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </PanelLayout>
    );
}
