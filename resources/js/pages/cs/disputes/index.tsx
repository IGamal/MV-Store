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
    ShieldAlert,
    AlertTriangle,
    CheckCircle2,
    XCircle,
    Store as StoreIcon,
    DollarSign,
    User,
    Wallet,
    Loader2,
    ExternalLink,
    ShoppingCart,
    MessageSquare,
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

interface CSDisputesProps {
    disputes: DisputeItem[];
    filters: {
        status: string;
    };
    selectedDisputeId?: number | null;
}

export default function CSDisputesIndex({ disputes = [], filters, selectedDisputeId }: CSDisputesProps) {
    const { resolveBilingual, isRtl } = useLocale();
    const { format, symbol } = useCurrency();
    const [selectedDispute, setSelectedDispute] = useState<DisputeItem | null>(null);
    const [resolutionAction, setResolutionAction] = useState<'refund_customer' | 'reject_dispute' | 'close'>('refund_customer');
    const [resolutionNotes, setResolutionNotes] = useState('');
    const [refundAmount, setRefundAmount] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const getDisputeReasonLabel = (reason: string) => {
        if (!isRtl || !reason) return reason;
        const lower = reason.toLowerCase();
        if (lower.includes('damaged') || lower.includes('defective')) {
            return 'المنتج تالف أو معيب';
        }
        if (lower.includes('missing') || lower.includes('accessories')) {
            return 'قطع أو ملحقات أساسية مفقودة';
        }
        if (lower.includes('wrong') || lower.includes('incorrect')) {
            return 'تم استلام منتج مختلف أو خاطئ';
        }
        if (lower.includes('not as described') || lower.includes('different from description')) {
            return 'المنتج غير مطابق للوصف والصور';
        }
        if (lower.includes('fake') || lower.includes('counterfeit')) {
            return 'منتج غير أصلي أو مقلد';
        }
        if (lower.includes('not received') || lower.includes('did not arrive') || lower.includes('never arrived')) {
            return 'لم يتم استلام الطلب / الشحنة لم تصل';
        }
        if (lower.includes('quality')) {
            return 'جودة المنتج رديئة أو غير مرضية';
        }
        return reason;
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
                setSelectedDispute(target);
                setResolutionAction(
                    target.status === 'resolved_rejected'
                        ? 'reject_dispute'
                        : target.status === 'closed'
                        ? 'close'
                        : 'refund_customer'
                );
                setResolutionNotes(target.admin_resolution || '');
                setRefundAmount(target.order?.total ? String(target.order.total) : '');
            }
        }
    }, [selectedDisputeId, disputes]);

    const handleFilter = (status: string) => {
        router.get('/cs/disputes', { status }, { preserveState: true, replace: true });
    };

    const isResolvedStatus = (status: string) => ['resolved_refund', 'resolved_rejected', 'closed'].includes(status);

    const handleResolveSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedDispute || isResolvedStatus(selectedDispute.status) || isSubmitting) return;
        if (!resolutionNotes.trim()) {
            toast.error(isRtl ? 'يرجى كتابة ملاحظات الوساطة لتوضيح أسباب القرار.' : 'Please specify mediation notes explaining the decision.');
            return;
        }
        if (resolutionAction === 'refund_customer' && (!refundAmount || Number(refundAmount) <= 0)) {
            toast.error(isRtl ? 'يرجى تحديد مبلغ استرداد صحيح أكبر من صفر.' : 'Please enter a valid refund amount greater than zero.');
            return;
        }

        setIsSubmitting(true);
        router.post(
            `/cs/disputes/${selectedDispute.id}/resolve`,
            {
                resolution: resolutionAction,
                admin_resolution: resolutionNotes,
                refund_amount: resolutionAction === 'refund_customer' ? Number(refundAmount) : null,
            },
            {
                preserveScroll: true,
                onSuccess: (p: any) => {
                    if (!p?.props?.flash?.error) {
                        toast.success(isRtl ? 'تم حل النزاع بنجاح.' : 'Dispute resolved successfully.');
                        setSelectedDispute(null);
                        setResolutionNotes('');
                        setRefundAmount('');
                    }
                },
                onError: (errs) => toast.error((Object.values(errs)[0] as string) || (isRtl ? 'فشل حل النزاع. يرجى المحاولة لاحقاً.' : 'Failed to resolve dispute.')),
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
                return <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-bold">{isRtl ? 'محلول (تم الاسترداد)' : 'Resolved (Refunded)'}</Badge>;
            case 'resolved_rejected':
            case 'closed':
                return <Badge variant="outline" className="bg-muted text-muted-foreground border-border font-bold">{isRtl ? 'مغلق / مرفوض' : 'Closed / Rejected'}</Badge>;
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    return (
        <PanelLayout variant="cs" title={isRtl ? 'الوساطة في النزاعات ومطالبات العملاء' : 'Customer Disputes & Claims'}>
            <Head title={isRtl ? 'الوساطة في النزاعات - مركز خدمة العملاء' : 'Disputes Mediation - Customer Service Center'} />

            <div className="space-y-6 max-w-7xl mx-auto pb-12">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2.5">
                            <ShieldAlert className="size-6 text-primary" />
                            <span>{isRtl ? 'نزاعات ومطالبات العملاء' : 'Customer Disputes & Claims'}</span>
                        </h1>
                        <p className="text-xs text-muted-foreground mt-1">
                            {isRtl
                                ? 'التوسط في النزاعات المصعدة بين العملاء ومتاجر البائعين، وإصدار المبالغ المستردة للمحفظة، أو تسوية المطالبات.'
                                : 'Mediate escalated disputes between customers and vendor stores, issue wallet refunds, or resolve customer claims.'}
                        </p>
                    </div>

                    <Button variant="outline" asChild className="rounded-xl font-bold text-xs gap-2">
                        <Link href="/cs/orders">
                            <ShoppingCart className="size-3.5" />
                            <span>{isRtl ? 'البحث عن الطلبات' : 'Lookup Orders'}</span>
                        </Link>
                    </Button>
                </div>

                {/* Filter Tabs */}
                <div className="flex flex-wrap items-center gap-2 border-b border-border/60 pb-3">
                    {[
                        { key: 'all', label: isRtl ? 'جميع النزاعات' : 'All Disputes' },
                        { key: 'open', label: isRtl ? 'مفتوح' : 'Open' },
                        { key: 'vendor_replied', label: isRtl ? 'رد البائع' : 'Vendor Replied' },
                        { key: 'escalated', label: isRtl ? 'مُصعّد' : 'Escalated' },
                        { key: 'resolved_refund', label: isRtl ? 'تم الاسترداد' : 'Refunded' },
                        { key: 'resolved_rejected', label: isRtl ? 'مرفوض' : 'Rejected' },
                        { key: 'closed', label: isRtl ? 'مغلق' : 'Closed' },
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
                                    <th className="py-3 px-4 text-end">{isRtl ? 'إجراء' : 'Action'}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {disputes.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-12 text-center text-muted-foreground">
                                            {isRtl ? 'لا توجد نزاعات تطابق معايير التصفية الحالية.' : 'No disputes matching current filter.'}
                                        </td>
                                    </tr>
                                ) : (
                                    disputes.map((disp) => {
                                        const storeName = disp.store?.name ? resolveBilingual(disp.store.name) : (isRtl ? 'المتجر' : 'Store');

                                        return (
                                            <tr key={disp.id} className="hover:bg-muted/20 transition-colors">
                                                <td className="py-3.5 px-4 font-mono font-bold text-foreground text-start">
                                                    #{disp.dispute_number}
                                                </td>

                                                <td className="py-3.5 px-4 text-start">
                                                    {disp.order?.order_number ? (
                                                        <Link
                                                            href={`/cs/orders/${disp.order.order_number}`}
                                                            className="font-bold text-primary hover:underline inline-flex items-center gap-1"
                                                        >
                                                            <span>{isRtl ? 'طلب #' : 'Order #'}{disp.order.order_number}</span>
                                                            <ExternalLink className="size-3" />
                                                        </Link>
                                                    ) : (
                                                        <span className="font-bold text-muted-foreground">
                                                            {isRtl ? 'طلب #' : 'Order #'}{disp.order_id}
                                                        </span>
                                                    )}
                                                    <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                                                        <StoreIcon className="size-3" />
                                                        <span>{storeName}</span>
                                                        {disp.order?.total && (
                                                            <>
                                                                <span>•</span>
                                                                <span className="font-semibold text-foreground">{format(disp.order.total)}</span>
                                                            </>
                                                        )}
                                                    </div>
                                                </td>

                                                <td className="py-3.5 px-4 text-start">
                                                    <div className="font-semibold text-foreground">
                                                        {disp.user?.name || (isRtl ? 'العميل' : 'Customer')}
                                                    </div>
                                                    <div className="text-[11px] text-muted-foreground">
                                                        {disp.user?.email}
                                                    </div>
                                                </td>

                                                <td className="py-3.5 px-4 max-w-sm text-start">
                                                    <div className="font-bold text-foreground">{getDisputeReasonLabel(disp.reason)}</div>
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
                                                        onClick={() => {
                                                            setSelectedDispute(disp);
                                                            setResolutionAction(
                                                                disp.status === 'resolved_rejected'
                                                                    ? 'reject_dispute'
                                                                    : disp.status === 'closed'
                                                                    ? 'close'
                                                                    : 'refund_customer'
                                                            );
                                                            setResolutionNotes(disp.admin_resolution || '');
                                                            setRefundAmount(disp.refund_amount ? String(disp.refund_amount) : (disp.order?.total ? String(disp.order.total) : ''));
                                                        }}
                                                        className="h-8 rounded-xl font-bold text-xs cursor-pointer"
                                                    >
                                                        {isResolvedStatus(disp.status)
                                                            ? (isRtl ? 'عرض القرار' : 'View Resolution')
                                                            : (isRtl ? 'التوسط والمراجعة' : 'Mediate & Review')}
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

                {/* Mediation / Detail Panel */}
                {selectedDispute && (
                    <div className="rounded-3xl border border-primary/30 bg-card p-6 shadow-lg space-y-6 animate-in fade-in duration-200">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-border/60 gap-3">
                            <div className="flex items-center gap-3">
                                <ShieldAlert className="size-6 text-primary" />
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h2 className="text-base font-black text-foreground">
                                            {isRtl ? `الوساطة في النزاع #${selectedDispute.dispute_number}` : `Mediate Dispute #${selectedDispute.dispute_number}`}
                                        </h2>
                                        {getStatusBadge(selectedDispute.status)}
                                    </div>
                                    <span className="text-xs text-muted-foreground">
                                        {isRtl ? 'تاريخ الإنشاء: ' : 'Created '}{new Date(selectedDispute.created_at).toLocaleString(isRtl ? 'ar-SA' : 'en-US')}
                                    </span>
                                </div>
                            </div>

                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setSelectedDispute(null)}
                                className="rounded-xl text-xs"
                            >
                                {isRtl ? 'إغلاق اللوحة' : 'Close Panel'}
                            </Button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Dispute Story & Evidence */}
                            <div className="space-y-4">
                                <div className="p-4 rounded-2xl bg-muted/30 border border-border/70 space-y-2">
                                    <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                        <User className="size-3.5 text-primary" />
                                        <span>{isRtl ? `مطالبة العميل (${selectedDispute.user?.name})` : `Customer Claim (${selectedDispute.user?.name})`}</span>
                                    </div>
                                    <div className="text-xs font-semibold text-primary">{getDisputeReasonLabel(selectedDispute.reason)}</div>
                                    <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line">
                                        {selectedDispute.description}
                                    </p>
                                    <div className="text-[11px] text-muted-foreground pt-1 border-t border-border/50 flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-1.5">
                                            <Wallet className="size-3 text-primary" />
                                            <span>{isRtl ? 'رصيد المحفظة: ' : 'Customer Wallet: '}<strong className="text-foreground">{format(selectedDispute.user?.wallet_balance || 0)}</strong></span>
                                        </div>
                                        {selectedDispute.order?.total && (
                                            <span className="font-semibold text-foreground">
                                                {isRtl ? 'إجمالي الطلب: ' : 'Order Total: '}{format(selectedDispute.order.total)}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {selectedDispute.vendor_reply && (
                                    <div className="p-4 rounded-2xl bg-blue-500/5 border border-blue-500/20 space-y-2">
                                        <div className="text-xs font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                                            <StoreIcon className="size-3.5" />
                                            <span>{isRtl ? `بيان البائع (${selectedDispute.store ? resolveBilingual(selectedDispute.store.name) : 'المتجر'})` : `Vendor Statement (${selectedDispute.store ? resolveBilingual(selectedDispute.store.name) : 'Store'})`}</span>
                                        </div>
                                        <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line">
                                            {selectedDispute.vendor_reply}
                                        </p>
                                        {selectedDispute.vendor_replied_at && (
                                            <span className="text-[10px] text-muted-foreground block">
                                                {isRtl ? 'تم الرد في ' : 'Replied on '}{new Date(selectedDispute.vendor_replied_at).toLocaleString(isRtl ? 'ar-SA' : 'en-US')}
                                            </span>
                                        )}
                                    </div>
                                )}

                                {selectedDispute.evidence_images && selectedDispute.evidence_images.length > 0 && (
                                    <div className="space-y-2">
                                        <span className="text-xs font-bold text-foreground">{isRtl ? 'الأدلة المرفقة من العميل' : 'Evidence Attached by Customer'}</span>
                                        <div className="flex flex-wrap gap-2">
                                            {selectedDispute.evidence_images.map((img, idx) => (
                                                <a
                                                    key={idx}
                                                    href={img}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="size-20 rounded-xl overflow-hidden border border-border hover:opacity-80 transition-opacity"
                                                >
                                                    <img src={img} alt="Evidence" className="size-full object-cover" />
                                                </a>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Resolution Action Form */}
                            {isResolvedStatus(selectedDispute.status) ? (
                                <div className="p-5 rounded-2xl bg-muted/30 border border-border/70 space-y-3 text-start">
                                    <div className="flex items-center gap-2 font-bold text-sm text-foreground">
                                        <CheckCircle2 className="size-4 text-emerald-600" />
                                        <span>{isRtl ? 'تم حسم هذا النزاع وإغلاقه' : 'Dispute Already Resolved & Closed'}</span>
                                    </div>
                                    {selectedDispute.refund_amount && Number(selectedDispute.refund_amount) > 0 && (
                                        <div className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
                                            {isRtl ? 'المبلغ المسترد: ' : 'Refund Issued: '}{format(selectedDispute.refund_amount)}
                                        </div>
                                    )}
                                    {selectedDispute.admin_resolution && (
                                        <div className="text-xs text-muted-foreground whitespace-pre-line bg-card p-3 rounded-xl border border-border/60">
                                            {selectedDispute.admin_resolution}
                                        </div>
                                    )}
                                </div>
                            ) : (
                            <form onSubmit={handleResolveSubmit} className="space-y-4">
                                <div className="space-y-2">
                                    <Label className="text-xs font-bold">{isRtl ? 'تحديد قرار الوساطة والحل' : 'Select Mediation Resolution'}</Label>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                        <label
                                            className={`p-3 rounded-2xl border text-xs font-semibold cursor-pointer text-center transition-all ${
                                                resolutionAction === 'refund_customer'
                                                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                                    : 'border-border/70 hover:bg-muted/40 text-muted-foreground'
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="action"
                                                value="refund_customer"
                                                checked={resolutionAction === 'refund_customer'}
                                                onChange={() => setResolutionAction('refund_customer')}
                                                className="hidden"
                                            />
                                            <CheckCircle2 className="size-4 mx-auto mb-1 text-emerald-600" />
                                            <span>{isRtl ? 'استرداد للعميل' : 'Refund Customer'}</span>
                                        </label>

                                        <label
                                            className={`p-3 rounded-2xl border text-xs font-semibold cursor-pointer text-center transition-all ${
                                                resolutionAction === 'reject_dispute'
                                                    ? 'border-destructive bg-destructive/10 text-destructive'
                                                    : 'border-border/70 hover:bg-muted/40 text-muted-foreground'
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="action"
                                                value="reject_dispute"
                                                checked={resolutionAction === 'reject_dispute'}
                                                onChange={() => setResolutionAction('reject_dispute')}
                                                className="hidden"
                                            />
                                            <XCircle className="size-4 mx-auto mb-1 text-destructive" />
                                            <span>{isRtl ? 'رفض المطالبة' : 'Reject Claim'}</span>
                                        </label>

                                        <label
                                            className={`p-3 rounded-2xl border text-xs font-semibold cursor-pointer text-center transition-all ${
                                                resolutionAction === 'close'
                                                    ? 'border-primary bg-primary/10 text-primary'
                                                    : 'border-border/70 hover:bg-muted/40 text-muted-foreground'
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="action"
                                                value="close"
                                                checked={resolutionAction === 'close'}
                                                onChange={() => setResolutionAction('close')}
                                                className="hidden"
                                            />
                                            <AlertTriangle className="size-4 mx-auto mb-1 text-primary" />
                                            <span>{isRtl ? 'إغلاق بدون إجراء' : 'Close Without Action'}</span>
                                        </label>
                                    </div>
                                </div>

                                {resolutionAction === 'refund_customer' && (
                                    <div className="space-y-1.5">
                                        <Label className="text-xs font-bold">
                                            {isRtl ? 'مبلغ الاسترداد لمحفظة العميل (USD $)' : 'Refund Amount to Customer Wallet (USD $)'}
                                        </Label>
                                        <div className="relative">
                                            <span className="size-4 absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-bold flex items-center justify-center">
                                                $
                                            </span>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                min="0.01"
                                                max={selectedDispute.order?.total ? String(selectedDispute.order.total) : undefined}
                                                value={refundAmount}
                                                onChange={(e) => setRefundAmount(e.target.value)}
                                                className="ps-9 h-10 rounded-xl text-xs font-mono"
                                                placeholder={String(selectedDispute.order?.total || '0.00')}
                                                required
                                            />
                                        </div>
                                        <p className="text-[10px] text-muted-foreground">
                                            {isRtl
                                                ? 'يتم إيداع المبلغ فوراً في محفظة العميل ويُخصم من رصيد متجر البائع.'
                                                : 'Credited immediately to customer wallet balance. Deducted from merchant store balance if sufficient.'}
                                            {selectedDispute.order?.total && ` (${isRtl ? 'الحد الأقصى: ' : 'Max: '}$${Number(selectedDispute.order.total).toFixed(2)} USD)`}
                                        </p>
                                    </div>
                                )}

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-bold">{isRtl ? 'ملاحظات الوساطة ومبررات القرار *' : 'Mediation Notes / Justification *'}</Label>
                                    <Textarea
                                        rows={3}
                                        value={resolutionNotes}
                                        onChange={(e) => setResolutionNotes(e.target.value)}
                                        placeholder={isRtl ? 'اشرح نتائج الوساطة وأسباب هذا القرار بالتفصيل...' : 'Explain the mediation findings and reason for this decision...'}
                                        className="rounded-xl text-xs"
                                        required
                                    />
                                </div>

                                <Button
                                    type="submit"
                                    disabled={isSubmitting || !resolutionNotes.trim()}
                                    className="w-full h-10 rounded-xl font-bold text-xs gap-2 cursor-pointer"
                                >
                                    {isSubmitting ? (
                                        <Loader2 className="size-4 animate-spin" />
                                    ) : (
                                        <CheckCircle2 className="size-4" />
                                    )}
                                    <span>{isRtl ? 'اعتماد وتطبيق قرار الوساطة' : 'Apply Resolution Decision'}</span>
                                </Button>
                            </form>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </PanelLayout>
    );
}
