import React, { useState, useEffect, useRef } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
    AlertTriangle,
    ShieldAlert,
    Clock,
    CheckCircle2,
    XCircle,
    Store as StoreIcon,
    ShoppingCart,
    Send,
    Eye,
} from 'lucide-react';
import { toast } from 'sonner';

interface DisputeItem {
    id: number;
    dispute_number: string;
    order_id: number;
    store_id: number;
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
        status: string;
    } | null;
    store?: {
        id: number;
        name: { en: string; ar: string } | string;
        slug: string;
    } | null;
    user?: {
        id: number;
        name: string;
        email: string;
    } | null;
}

interface VendorDisputesProps {
    disputes: DisputeItem[];
    selectedDisputeId?: number | null;
}

export default function VendorDisputesIndex({ disputes = [], selectedDisputeId }: VendorDisputesProps) {
    const { resolveBilingual, isRtl } = useLocale();
    const { format } = useCurrency();
    const [selectedDispute, setSelectedDispute] = useState<DisputeItem | null>(null);
    const initializedSelectionRef = useRef(false);
    const replyForm = useForm({
        vendor_reply: '',
    });

    useEffect(() => {
        if (initializedSelectionRef.current) return;
        let targetId = selectedDisputeId;
        if (!targetId && typeof window !== 'undefined') {
            const urlParams = new URLSearchParams(window.location.search);
            const param = urlParams.get('dispute');
            if (param) targetId = Number(param);
        }

        if (targetId) {
            const target = disputes.find((d) => d.id === Number(targetId));
            if (target) {
                initializedSelectionRef.current = true;
                setSelectedDispute(target);
                replyForm.setData('vendor_reply', target.vendor_reply || '');
            }
        }
    }, [selectedDisputeId, disputes]);

    const isResolvedDispute = (status: string) => ['resolved_refund', 'resolved_rejected', 'closed'].includes(status);

    const getDisputeReasonLabel = (reason: string) => {
        if (!isRtl) return reason;
        const lower = reason.toLowerCase().replace(/_/g, ' ');
        if (lower.includes('damaged') || lower.includes('defective')) {
            return 'استلام منتج تالف أو به عيب مصنعي';
        }
        if (lower.includes('missing') || lower.includes('accessories')) {
            return 'قطع أو ملحقات أساسية مفقودة';
        }
        if (lower.includes('not received') || lower.includes('never arrived')) {
            return 'لم يتم استلام الشحنة إطلاقاً';
        }
        if (lower.includes('wrong item') || lower.includes('different item')) {
            return 'تم استلام منتج مختلف تماماً';
        }
        return reason;
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'open':
                return (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20 font-bold gap-1">
                        <AlertTriangle className="size-3" /> {isRtl ? 'بانتظار الرد' : 'Awaiting Response'}
                    </Badge>
                );
            case 'vendor_replied':
                return (
                    <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/20 font-bold gap-1">
                        <CheckCircle2 className="size-3" /> {isRtl ? 'تم إرسال الرد' : 'Response Submitted'}
                    </Badge>
                );
            case 'escalated':
                return (
                    <Badge variant="outline" className="bg-purple-500/10 text-purple-600 border-purple-500/20 font-bold gap-1">
                        <ShieldAlert className="size-3" /> {isRtl ? 'تم التصعيد للإدارة' : 'Escalated to Admin'}
                    </Badge>
                );
            case 'resolved_refund':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-bold gap-1">
                        <CheckCircle2 className="size-3" /> {isRtl ? 'تم الحل (استرداد المبلغ)' : 'Resolved (Refund Issued)'}
                    </Badge>
                );
            case 'resolved_rejected':
            case 'closed':
                return (
                    <Badge variant="outline" className="bg-muted text-muted-foreground border-border font-bold gap-1">
                        <XCircle className="size-3" /> {isRtl ? 'مغلق' : 'Closed'}
                    </Badge>
                );
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    const handleReplySubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedDispute || isResolvedDispute(selectedDispute.status) || !replyForm.data.vendor_reply.trim()) return;

        replyForm.post(`/vendor/disputes/${selectedDispute.id}/reply`, {
            preserveScroll: true,
            onSuccess: (p: any) => {
                if (!p?.props?.flash?.error) {
                    toast.success(isRtl ? 'تم تسجيل توضيحك بنجاح.' : 'Your explanation has been recorded.');
                    setSelectedDispute(null);
                    replyForm.reset();
                }
            },
            onError: () => {
                toast.error(isRtl ? 'تعذّر إرسال الرد. يرجى المحاولة مرة أخرى.' : 'Failed to submit reply.');
            },
        });
    };

    return (
        <PanelLayout variant="vendor" title={isRtl ? 'نزاعات ومطالبات الطلبات' : 'Order Disputes'}>
            <Head title={isRtl ? 'نزاعات الطلبات والشكاوى - بوابة التاجر' : 'Disputes & Escalations - Vendor Portal'} />

            <div className="space-y-6 max-w-6xl mx-auto pb-12">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <ShieldAlert className="size-6 text-primary" />
                            <span>{isRtl ? 'نزاعات ومطالبات الطلبات' : 'Order Disputes & Claims'}</span>
                        </h1>
                        <p className="text-xs text-muted-foreground mt-1">
                            {isRtl
                                ? 'مراجعة المطالبات المقدمة من العملاء بخصوص الطلبات المفقودة أو التالفة أو المتأخرة وتقديم ردود المتجر.'
                                : 'Review claims filed by customers regarding missing, defective, or delayed orders and provide responses.'}
                        </p>
                    </div>
                </div>

                {/* Disputes List */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-start">
                            <thead className="bg-muted/40 border-b border-border/60 text-muted-foreground font-semibold uppercase text-[11px]">
                                <tr>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'رقم النزاع' : 'Dispute #'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'الطلب والمتجر' : 'Order & Store'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'العميل' : 'Customer'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'السبب والتفاصيل' : 'Reason'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'الحالة' : 'Status'}</th>
                                    <th className="py-3 px-4 text-end">{isRtl ? 'الإجراء' : 'Action'}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {disputes.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-12 text-center text-muted-foreground">
                                            <ShieldAlert className="size-8 mx-auto mb-2 opacity-30" />
                                            <p className="font-medium">
                                                {isRtl
                                                    ? 'لا توجد نزاعات طلبات مسجلة حالياً. سجل إنجاز وتسليم متميز!'
                                                    : 'No order disputes logged. Excellent fulfillment record!'}
                                            </p>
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
                                                    <div className="flex flex-col gap-0.5">
                                                        <span className="font-bold text-foreground">
                                                            {isRtl ? `طلب #${disp.order?.order_number || disp.order_id}` : `Order #${disp.order?.order_number || disp.order_id}`}
                                                        </span>
                                                        <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                                                            <StoreIcon className="size-3" />
                                                            {storeName}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td className="py-3.5 px-4">
                                                    <div className="font-semibold text-foreground">
                                                        {disp.user?.name || (isRtl ? 'العميل' : 'Customer')}
                                                    </div>
                                                    <div className="text-[11px] text-muted-foreground">
                                                        {disp.user?.email || '—'}
                                                    </div>
                                                </td>

                                                <td className="py-3.5 px-4 max-w-xs">
                                                    <div className="font-bold text-foreground truncate">
                                                        {getDisputeReasonLabel(disp.reason)}
                                                    </div>
                                                    <div className="text-[11px] text-muted-foreground truncate">
                                                        {disp.description}
                                                    </div>
                                                </td>

                                                <td className="py-3.5 px-4 text-center">
                                                    {getStatusBadge(disp.status)}
                                                </td>

                                                <td className="py-3.5 px-4 text-end">
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="h-7 text-xs font-semibold gap-1"
                                                        onClick={() => {
                                                            setSelectedDispute(disp);
                                                            replyForm.setData('vendor_reply', disp.vendor_reply || '');
                                                        }}
                                                    >
                                                        <Eye className="size-3.5" />
                                                        <span>
                                                            {disp.vendor_reply
                                                                ? (isRtl ? 'عرض / تعديل الرد' : 'View / Edit Reply')
                                                                : (isRtl ? 'تقديم الرد' : 'Respond')}
                                                        </span>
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

            {/* Respond to Dispute Modal */}
            {selectedDispute && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
                    <div className="bg-card w-full max-w-lg rounded-2xl border border-border shadow-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-border/60 pb-3">
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <ShieldAlert className="size-5 text-primary" />
                                <span>{isRtl ? `نزاع #${selectedDispute.dispute_number}` : `Dispute #${selectedDispute.dispute_number}`}</span>
                            </h2>
                            {getStatusBadge(selectedDispute.status)}
                        </div>

                        <div className="space-y-2 text-xs bg-muted/40 p-3.5 rounded-xl border border-border/50">
                            <div>
                                <span className="text-muted-foreground">{isRtl ? 'سبب العميل:' : 'Customer Reason:'}</span>{' '}
                                <strong className="text-foreground">{getDisputeReasonLabel(selectedDispute.reason)}</strong>
                            </div>
                            <div>
                                <span className="text-muted-foreground">{isRtl ? 'إفادة وبيان العميل:' : 'Customer Statement:'}</span>
                                <p className="mt-1 text-foreground whitespace-pre-wrap bg-background p-2.5 rounded-lg border border-border/40">
                                    {selectedDispute.description}
                                </p>
                            </div>
                                                            {selectedDispute.evidence_images && selectedDispute.evidence_images.length > 0 && (
                                <div className="pt-2 border-t border-border/50 space-y-1.5">
                                    <span className="text-muted-foreground block">{isRtl ? 'الأدلة المرفقة:' : 'Attached Evidence:'}</span>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedDispute.evidence_images.map((src, i) => (
                                            <a
                                                key={i}
                                                href={src}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="size-16 rounded-lg border border-border overflow-hidden hover:opacity-85 transition-opacity"
                                            >
                                                <img src={src} alt="Evidence" className="size-full object-cover" />
                                            </a>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {selectedDispute.admin_resolution && (
                                <div className="pt-2 border-t border-border/50 text-emerald-600 dark:text-emerald-400 font-semibold space-y-1">
                                    <div>
                                        <span>{isRtl ? 'قرار وتسوية الإدارة: ' : 'Administrator Resolution: '}</span>
                                        <span>{selectedDispute.admin_resolution}</span>
                                    </div>
                                    {selectedDispute.refund_amount && Number(selectedDispute.refund_amount) > 0 && (
                                        <div>
                                            {isRtl ? 'المبلغ المسترد: ' : 'Refund Amount: '}{format(selectedDispute.refund_amount)}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {isResolvedDispute(selectedDispute.status) ? (
                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/50 text-xs text-muted-foreground">
                                <span>{isRtl ? 'تم إغلاق هذا النزاع ولا يمكن تعديل الرد.' : 'This dispute is closed and responses are locked.'}</span>
                                <Button type="button" variant="outline" size="sm" onClick={() => setSelectedDispute(null)}>
                                    {isRtl ? 'إغلاق' : 'Close'}
                                </Button>
                            </div>
                        ) : (
                        <form onSubmit={handleReplySubmit} className="space-y-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="vendor_reply" className="text-xs">
                                    {isRtl
                                        ? 'توضيحك ورد متجرك الموجه للعميل والإدارة'
                                        : 'Your Explanation / Response to Customer & Administrator'}
                                </Label>
                                <Textarea
                                    id="vendor_reply"
                                    rows={4}
                                    placeholder={
                                        isRtl
                                            ? 'اشرح حالة الشحن، إثبات التسليم، عرض استبدال أو ملاحظات التسوية...'
                                            : 'Explain shipment status, delivery proof, replacement offer, or resolution notes...'
                                    }
                                    value={replyForm.data.vendor_reply}
                                    onChange={(e) => replyForm.setData('vendor_reply', e.target.value)}
                                    required
                                    className="text-xs"
                                />
                                {replyForm.errors.vendor_reply && (
                                    <p className="text-[11px] text-destructive">{replyForm.errors.vendor_reply}</p>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        replyForm.clearErrors();
                                        setSelectedDispute(null);
                                    }}
                                >
                                    {isRtl ? 'إلغاء' : 'Cancel'}
                                </Button>
                                <Button
                                    type="submit"
                                    size="sm"
                                    disabled={replyForm.processing}
                                    className="font-bold gap-1.5"
                                >
                                    <Send className="size-3.5" />
                                    <span>
                                        {replyForm.processing
                                            ? (isRtl ? 'جاري الإرسال...' : 'Submitting...')
                                            : (isRtl ? 'حفظ وإرسال الرد' : 'Save & Submit Reply')}
                                    </span>
                                </Button>
                            </div>
                        </form>
                        )}
                    </div>
                </div>
            )}
        </PanelLayout>
    );
}
