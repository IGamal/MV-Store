import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { translatePaymentMethod, translatePayoutKey } from '@/lib/labels';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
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
    const { resolveBilingual, isRtl, t } = useLocale();
    const { format } = useCurrency();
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

    const openActionModal = (payout: PayoutItem, action: 'completed' | 'rejected' | 'processing') => {
        setActionModal({ payout, action });
        setTransactionRef('');
        setAdminNotes('');
    };

    const handleStatusSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!actionModal.payout || !actionModal.action || isSubmitting) return;

        if (actionModal.action === 'rejected' && !adminNotes.trim()) {
            toast.error(isRtl ? 'يرجى تحديد سبب الرفض للتاجر.' : 'Please specify a rejection reason for the vendor.');
            return;
        }

        const currentAction = actionModal.action;
        setIsSubmitting(true);
        router.patch(
            `/admin/payouts/${actionModal.payout.id}/status`,
            {
                status: currentAction,
                transaction_reference: transactionRef,
                admin_notes: adminNotes,
            },
            {
                preserveScroll: true,
                onSuccess: (page: any) => {
                    if (!page?.props?.flash?.error) {
                        toast.success(
                            currentAction === 'completed'
                                ? (isRtl ? 'تم تحديد الدفعة كمكتملة بنجاح.' : 'Payout marked as completed successfully.')
                                : currentAction === 'rejected'
                                ? (isRtl ? 'تم رفض الدفعة وإعادة المبلغ إلى رصيد التاجر.' : 'Payout rejected and funds returned to vendor balance.')
                                : (isRtl ? 'تم تحديث حالة الدفعة إلى قيد المعالجة.' : 'Payout status updated to processing.')
                        );
                        setActionModal({ payout: null, action: null });
                        setTransactionRef('');
                        setAdminNotes('');
                    }
                },
                onError: () => {
                    toast.error(isRtl ? 'فشل تحديث حالة الدفعة. يرجى المحاولة مرة أخرى.' : 'Failed to update payout status. Please try again.');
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
                        <Clock className="size-3" /> {isRtl ? 'قيد الانتظار' : 'Pending'}
                    </Badge>
                );
            case 'processing':
                return (
                    <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/20 font-bold gap-1">
                        <Loader2 className="size-3 animate-spin" /> {isRtl ? 'قيد المعالجة' : 'Processing'}
                    </Badge>
                );
            case 'completed':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-bold gap-1">
                        <CheckCircle2 className="size-3" /> {isRtl ? 'مكتمل' : 'Completed'}
                    </Badge>
                );
            case 'rejected':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 border-red-500/20 font-bold gap-1">
                        <XCircle className="size-3" /> {isRtl ? 'مرفوض' : 'Rejected'}
                    </Badge>
                );
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    return (
        <PanelLayout variant="admin" title={isRtl ? 'مدفوعات التجار' : 'Vendor Payouts'}>
            <Head title={isRtl ? 'مدفوعات التجار - لوحة الإدارة' : 'Vendor Payouts - Admin Console'} />

            <div className="space-y-6 max-w-7xl mx-auto pb-12">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <DollarSign className="size-6 text-primary" />
                            <span>{isRtl ? 'طلبات سحب أرباح التجار' : 'Vendor Payout Requests'}</span>
                        </h1>
                        <p className="text-xs text-muted-foreground mt-1">
                            {isRtl
                                ? 'مراجعة طلبات سحب أرباح التجار والموافقة عليها، وتسجيل معرّفات التحويلات، وإدارة أرصدة المتاجر.'
                                : 'Review and approve vendor fund withdrawals, log transaction IDs, and manage seller balances.'}
                        </p>
                    </div>
                </div>

                {/* Metric Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
                        <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                            <span>{isRtl ? 'إجمالي المبالغ المصروفة' : 'Total Disbursed'}</span>
                            <CheckCircle2 className="size-4 text-emerald-500" />
                        </div>
                        <div className="text-2xl font-bold text-foreground mt-2">
                            {format(stats.totalPaidOut || 0)}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">
                            {stats.completedCount} {isRtl ? 'عمليات سحب مكتملة' : 'payouts successfully completed'}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
                        <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                            <span>{isRtl ? 'المبالغ قيد الانتظار' : 'Pending Payouts Amount'}</span>
                            <Clock className="size-4 text-amber-500" />
                        </div>
                        <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-2">
                            {format(stats.pendingAmount || 0)}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">
                            {stats.pendingCount} {isRtl ? 'طلبات سحب بانتظار المراجعة' : 'withdrawal requests awaiting review'}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
                        <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                            <span>{isRtl ? 'قائمة الانتظار' : 'Pending Queue'}</span>
                            <Filter className="size-4 text-primary" />
                        </div>
                        <div className="text-2xl font-bold text-foreground mt-2">
                            {stats.pendingCount}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">{isRtl ? 'يتطلب إجراء من المسؤول' : 'Action required by administrator'}</p>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
                        <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                            <span>{isRtl ? 'الطلبات المنفذة' : 'Disbursed Requests'}</span>
                            <CreditCard className="size-4 text-blue-500" />
                        </div>
                        <div className="text-2xl font-bold text-foreground mt-2">
                            {stats.completedCount}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">{isRtl ? 'إجمالي المعاملات المكتملة' : 'Lifetime fulfilled transactions'}</p>
                    </div>
                </div>

                {/* Filter Tabs */}
                <div className="flex flex-wrap items-center gap-2 border-b border-border/60 pb-3">
                    {[
                        { key: 'all', label: isRtl ? 'جميع المدفوعات' : 'All Payouts' },
                        { key: 'pending', label: isRtl ? `قيد الانتظار (${stats.pendingCount})` : `Pending (${stats.pendingCount})` },
                        { key: 'processing', label: isRtl ? 'قيد المعالجة' : 'In Processing' },
                        { key: 'completed', label: isRtl ? 'مكتملة' : 'Completed' },
                        { key: 'rejected', label: isRtl ? 'مرفوضة / مستردة' : 'Rejected / Refunded' },
                    ].map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => handleFilter(tab.key)}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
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
                                    <th className="py-3 px-4 text-start">{isRtl ? 'المعرّف والتاريخ' : 'ID & Date'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'المتجر والتاجر' : 'Storefront & Vendor'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'الطريقة' : 'Method'}</th>
                                    <th className="py-3 px-4 text-end">{isRtl ? 'المبلغ' : 'Amount'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'بيانات المستلم' : 'Recipient Details'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'الحالة' : 'Status'}</th>
                                    <th className="py-3 px-4 text-end">{isRtl ? 'الإجراءات' : 'Actions'}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {payouts.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="text-center py-12 text-muted-foreground">
                                            <DollarSign className="size-8 mx-auto mb-2 opacity-40" />
                                            <p className="font-medium">{isRtl ? 'لا توجد طلبات سحب تطابق هذه التصفية.' : 'No payout requests found matching this filter.'}</p>
                                        </td>
                                    </tr>
                                ) : (
                                    payouts.map((payout) => {
                                        const storeName = payout.store?.name
                                            ? resolveBilingual(payout.store.name)
                                            : (isRtl ? 'متجر غير معروف' : 'Unknown Store');

                                        return (
                                            <tr key={payout.id} className="hover:bg-muted/20 transition-colors">
                                                <td className="py-3.5 px-4 font-mono">
                                                    <div className="font-bold text-foreground">#{payout.id}</div>
                                                    <div className="text-[11px] text-muted-foreground">
                                                        {new Date(payout.created_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')}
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
                                                            <span className="font-bold text-foreground">{isRtl ? `متجر #${payout.store_id}` : `Store #${payout.store_id}`}</span>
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
                                                        {translatePaymentMethod(payout.payment_method, isRtl)}
                                                    </span>
                                                </td>

                                                <td className="py-3.5 px-4 text-end">
                                                    <div className="font-extrabold text-foreground text-sm">
                                                        {format(payout.amount)}
                                                    </div>
                                                </td>

                                                <td className="py-3.5 px-4 max-w-xs">
                                                    <div className="text-[11px] space-y-0.5 bg-muted/40 p-2 rounded-lg border border-border/40 font-mono">
                                                        {payout.payout_details && typeof payout.payout_details === 'object' ? (
                                                            Object.entries(payout.payout_details).map(([k, v]) => (
                                                                <div key={k} className="truncate">
                                                                    <span className="text-muted-foreground capitalize">{translatePayoutKey(k, isRtl)}:</span>{' '}
                                                                    <span className="font-semibold text-foreground" dir="ltr">{String(v)}</span>
                                                                </div>
                                                            ))
                                                        ) : (
                                                            <span className="text-muted-foreground">{isRtl ? 'لم تتوفر بيانات' : 'None provided'}</span>
                                                        )}
                                                    </div>
                                                    {payout.transaction_reference && (
                                                        <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 font-semibold flex items-center gap-1">
                                                            <span>{isRtl ? 'مرجع التحويل:' : 'Tx Ref:'}</span>
                                                            <span className="font-mono" dir="ltr">{payout.transaction_reference}</span>
                                                        </div>
                                                    )}
                                                    {payout.admin_notes && (
                                                        <div className="text-[10px] text-muted-foreground mt-0.5 italic">
                                                            {isRtl ? 'ملاحظة: ' : 'Note: '}{payout.admin_notes}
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
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="outline"
                                                                    className="h-8 text-xs border-blue-500/30 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                                                                    onClick={() => openActionModal(payout, 'processing')}
                                                                >
                                                                    {isRtl ? 'معالجة' : 'Process'}
                                                                </Button>
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                                                                    onClick={() => openActionModal(payout, 'completed')}
                                                                >
                                                                    {isRtl ? 'إكمال' : 'Complete'}
                                                                </Button>
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="destructive"
                                                                    className="h-8 text-xs cursor-pointer"
                                                                    onClick={() => openActionModal(payout, 'rejected')}
                                                                >
                                                                    {isRtl ? 'رفض' : 'Reject'}
                                                                </Button>
                                                            </>
                                                        )}

                                                        {payout.status === 'processing' && (
                                                            <>
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                                                                    onClick={() => openActionModal(payout, 'completed')}
                                                                >
                                                                    {isRtl ? 'إكمال' : 'Complete'}
                                                                </Button>
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="destructive"
                                                                    className="h-8 text-xs cursor-pointer"
                                                                    onClick={() => openActionModal(payout, 'rejected')}
                                                                >
                                                                    {isRtl ? 'رفض' : 'Reject'}
                                                                </Button>
                                                            </>
                                                        )}

                                                        {(payout.status === 'completed' || payout.status === 'rejected') && (
                                                            <span className="text-[11px] text-muted-foreground font-mono">
                                                                {payout.processed_at ? new Date(payout.processed_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US') : (isRtl ? 'تمت التسوية' : 'Settled')}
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
            <Dialog open={Boolean(actionModal.action && actionModal.payout)} onOpenChange={(open) => { if (!open && !isSubmitting) setActionModal({ payout: null, action: null }); }}>
                <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
                    {actionModal.action && actionModal.payout && (
                        <>
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2 text-base font-bold text-foreground">
                                {actionModal.action === 'completed' ? (
                                    <CheckCircle2 className="size-5 text-emerald-500" />
                                ) : actionModal.action === 'rejected' ? (
                                    <AlertCircle className="size-5 text-red-500" />
                                ) : (
                                    <Clock className="size-5 text-blue-500" />
                                )}
                                <span>
                                    {actionModal.action === 'completed' && (isRtl ? 'تحديد الدفعة كمكتملة' : 'Mark Payout as Completed')}
                                    {actionModal.action === 'rejected' && (isRtl ? 'رفض الدفعة وإعادة الرصيد للمتجر' : 'Reject Payout & Refund Store')}
                                    {actionModal.action === 'processing' && (isRtl ? 'تحويل حالة الدفعة إلى قيد المعالجة' : 'Mark Payout as Processing')}
                                </span>
                            </DialogTitle>
                        </DialogHeader>

                        <p className="text-xs text-muted-foreground">
                            {actionModal.action === 'completed' &&
                                (isRtl
                                    ? `تسجيل تفاصيل المعاملة لطلب السحب #${actionModal.payout.id} (${format(actionModal.payout.amount)}).`
                                    : `Record transaction details for withdrawal request #${actionModal.payout.id} (${format(actionModal.payout.amount)}).`)}
                            {actionModal.action === 'rejected' &&
                                (isRtl
                                    ? `رفض طلب السحب #${actionModal.payout.id}. سيتم إرجاع مبلغ ${format(actionModal.payout.amount)} إلى رصيد متجر التاجر تلقائياً.`
                                    : `Reject withdrawal #${actionModal.payout.id}. The amount of ${format(actionModal.payout.amount)} will be refunded back to the vendor's storefront balance automatically.`)}
                            {actionModal.action === 'processing' &&
                                (isRtl
                                    ? `نقل طلب السحب #${actionModal.payout.id} إلى حالة قيد المعالجة ريثما يكتمل التحويل البنكي.`
                                    : `Move payout #${actionModal.payout.id} to Processing state while bank transfer or transaction clears.`)}
                        </p>

                        <form onSubmit={handleStatusSubmit} className="space-y-4">
                            {actionModal.action === 'completed' && (
                                <div className="space-y-1.5">
                                    <Label htmlFor="tx-ref" className="text-xs">
                                        {isRtl ? 'رقم مرجع التحويل البنكي / البوابة (اختياري)' : 'Bank / Gate Reference ID (Optional)'}
                                    </Label>
                                    <Input
                                        id="tx-ref"
                                        dir="ltr"
                                        placeholder={isRtl ? 'مثال: TXN-984028472 أو رقم الحوالة' : 'e.g. TXN-984028472 or Wire Ref'}
                                        value={transactionRef}
                                        onChange={(e) => setTransactionRef(e.target.value)}
                                        className="h-9 text-xs font-mono"
                                    />
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <Label htmlFor="notes" className="text-xs">
                                    {actionModal.action === 'rejected' ? (isRtl ? 'سبب الرفض (مطلوب)' : 'Rejection Reason (Required)') : (isRtl ? 'ملاحظات المسؤول (اختياري)' : 'Admin Notes (Optional)')}
                                </Label>
                                <textarea
                                    id="notes"
                                    rows={3}
                                    placeholder={
                                        actionModal.action === 'rejected'
                                            ? (isRtl ? 'وضح أسباب تعذر تنفيذ عملية السحب...' : 'Explain why this withdrawal cannot be processed...')
                                            : (isRtl ? 'أضف أي ملاحظات مرجعية لهذه المعاملة...' : 'Add any reference notes for this transaction...')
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
                                    {isRtl ? 'إلغاء' : 'Cancel'}
                                </Button>
                                <Button
                                    type="submit"
                                    size="sm"
                                    disabled={isSubmitting}
                                    className={
                                        actionModal.action === 'rejected'
                                            ? 'bg-red-600 hover:bg-red-700 text-white cursor-pointer'
                                            : 'bg-primary text-primary-foreground cursor-pointer'
                                    }
                                >
                                    {isSubmitting && <Loader2 className="size-3.5 animate-spin me-1.5" />}
                                    <span>{isRtl ? 'تأكيد التحديث' : 'Confirm Update'}</span>
                                </Button>
                            </div>
                        </form>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </PanelLayout>
    );
}
