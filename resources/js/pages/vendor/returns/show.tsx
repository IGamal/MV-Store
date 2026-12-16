import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    RotateCcw,
    ArrowLeft,
    ArrowRight,
    User,
    Store as StoreIcon,
    ShoppingCart,
    MapPin,
    Package,
    Clock,
    CheckCircle2,
    XCircle,
    Truck,
    PackageCheck,
    DollarSign,
    ExternalLink,
    AlertCircle,
    FileText,
    Loader2,
} from 'lucide-react';

interface VendorReturnShowProps {
    returnRequest: {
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
        proof_images?: string[] | null;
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
            email?: string | null;
            phone?: string | null;
        } | null;
        order?: {
            id: number;
            order_number: string;
            status: string;
            currency: string;
            subtotal: string | number;
            shipping_fee: string | number;
            discount?: string | number;
            discount_amount?: string | number;
            total: string | number;
            created_at: string;
            shipping_address?: {
                full_name?: string;
                phone?: string;
                street?: string;
                city?: string;
                state?: string;
                country?: string;
            } | null;
        } | null;
        items: Array<{
            id: number;
            quantity: number;
            price: string | number;
            subtotal: string | number;
            condition: string;
            order_item?: {
                id: number;
                product?: {
                    id: number;
                    name: { en: string; ar: string } | string;
                    slug: string;
                    thumbnail?: string | null;
                    sku?: string;
                    price?: string | number;
                } | null;
            } | null;
        }>;
    };
}

export default function VendorReturnShow({ returnRequest }: VendorReturnShowProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();
    const [actionModal, setActionModal] = useState<'approve' | 'reject' | 'complete' | null>(null);
    const [vendorNotes, setVendorNotes] = useState(returnRequest.vendor_notes || '');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isReceiving, setIsReceiving] = useState(false);
    const [confirmReceiveOpen, setConfirmReceiveOpen] = useState(false);
    const [noteError, setNoteError] = useState<string | null>(null);

    const openActionModal = (type: 'approve' | 'reject' | 'complete') => {
        setNoteError(null);
        setVendorNotes('');
        setActionModal(type);
    };

    const handleApprove = () => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        setNoteError(null);
        router.patch(`/vendor/returns/${returnRequest.id}/approve`, {
            vendor_notes: vendorNotes || (isRtl ? 'تم قبول طلب الإرجاع من قبل المتجر.' : 'Return request approved by vendor.'),
        }, {
            preserveScroll: true,
            onSuccess: (p: any) => {
                if (!p?.props?.flash?.error) setActionModal(null);
            },
            onError: (errs) => {
                const msg = (Object.values(errs)[0] as string) || (isRtl ? 'تعذّر قبول طلب الإرجاع.' : 'Failed to approve return request.');
                setNoteError(msg);
                toast.error(msg);
            },
            onFinish: () => setIsSubmitting(false),
        });
    };

    const handleReject = () => {
        if (!vendorNotes.trim()) {
            const msg = isRtl ? 'يرجى تقديم سبب رفض طلب الإرجاع.' : 'Please provide a reason for rejecting the return.';
            setNoteError(msg);
            toast.error(msg);
            return;
        }
        if (isSubmitting) return;
        setIsSubmitting(true);
        setNoteError(null);
        router.patch(`/vendor/returns/${returnRequest.id}/reject`, {
            vendor_notes: vendorNotes,
        }, {
            preserveScroll: true,
            onSuccess: (p: any) => {
                if (!p?.props?.flash?.error) setActionModal(null);
            },
            onError: (errs) => {
                const msg = (Object.values(errs)[0] as string) || (isRtl ? 'تعذّر رفض طلب الإرجاع.' : 'Failed to reject return request.');
                setNoteError(msg);
                toast.error(msg);
            },
            onFinish: () => setIsSubmitting(false),
        });
    };

    const handleReceive = () => {
        setConfirmReceiveOpen(true);
    };

    const confirmReceive = () => {
        if (isReceiving) return;
        setIsReceiving(true);
        router.patch(`/vendor/returns/${returnRequest.id}/receive`, {}, {
            preserveScroll: true,
            onSuccess: () => setConfirmReceiveOpen(false),
            onError: () => toast.error(isRtl ? 'تعذّر تأكيد الاستلام.' : 'Failed to mark package received.'),
            onFinish: () => setIsReceiving(false),
        });
    };

    const handleComplete = () => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        setNoteError(null);
        router.patch(`/vendor/returns/${returnRequest.id}/complete`, {
            vendor_notes: vendorNotes || (isRtl ? 'تم قبول الإرجاع والموافقة على استرداد المبلغ.' : 'Return accepted and refund approved.'),
        }, {
            preserveScroll: true,
            onSuccess: (p: any) => {
                if (!p?.props?.flash?.error) setActionModal(null);
            },
            onError: (errs) => {
                const msg = (Object.values(errs)[0] as string) || (isRtl ? 'تعذّر إكمال الإرجاع.' : 'Failed to complete return.');
                setNoteError(msg);
                toast.error(msg);
            },
            onFinish: () => setIsSubmitting(false),
        });
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'pending':
                return (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 gap-1.5 py-1 px-3">
                        <Clock className="size-3.5" />
                        <span className="font-bold">{isRtl ? 'قيد المراجعة' : 'Pending Review'}</span>
                    </Badge>
                );
            case 'approved':
                return (
                    <Badge variant="outline" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 gap-1.5 py-1 px-3">
                        <CheckCircle2 className="size-3.5" />
                        <span className="font-bold">{isRtl ? 'مقبول' : 'Approved'}</span>
                    </Badge>
                );
            case 'in_transit':
                return (
                    <Badge variant="outline" className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20 gap-1.5 py-1 px-3">
                        <Truck className="size-3.5" />
                        <span className="font-bold">{isRtl ? 'قيد الشحن' : 'In Transit'}</span>
                    </Badge>
                );
            case 'received':
                return (
                    <Badge variant="outline" className="bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20 gap-1.5 py-1 px-3">
                        <PackageCheck className="size-3.5" />
                        <span className="font-bold">{isRtl ? 'تم الاستلام في المنشأة' : 'Received at Facility'}</span>
                    </Badge>
                );
            case 'completed':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 gap-1.5 py-1 px-3">
                        <DollarSign className="size-3.5" />
                        <span className="font-bold">{isRtl ? 'مكتمل ومسترد' : 'Completed & Refunded'}</span>
                    </Badge>
                );
            case 'rejected':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20 gap-1.5 py-1 px-3">
                        <XCircle className="size-3.5" />
                        <span className="font-bold">{isRtl ? 'مرفوض' : 'Rejected'}</span>
                    </Badge>
                );
            case 'cancelled':
                return (
                    <Badge variant="outline" className="bg-muted text-muted-foreground border-border/80 gap-1.5 py-1 px-3">
                        <XCircle className="size-3.5" />
                        <span className="font-bold">{isRtl ? 'ملغي' : 'Cancelled'}</span>
                    </Badge>
                );
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    const getReasonLabel = (reason: string) => {
        if (!isRtl) return (reason || '').replace(/_/g, ' ');
        const r = (reason || '').toLowerCase().replace(/_/g, ' ');
        if (r.includes('damaged') || r.includes('defective')) return 'تالف أو به عيب مصنعي';
        if (r.includes('wrong')) return 'استلام منتج خاطئ';
        if (r.includes('missing parts')) return 'أجزاء أو ملحقات مفقودة';
        if (r.includes('quality')) return 'الجودة دون المتوقع';
        if (r.includes('other')) return 'سبب آخر';
        if (r.includes('not as described')) return 'غير مطابق للوصف والصور';
        if (r.includes('changed mind') || r.includes('no longer needed')) return 'تراجع عن الشراء';
        return (reason || '').replace(/_/g, ' ');
    };

    const getResolutionLabel = (resolution: string) => {
        if (!isRtl) return (resolution || '').replace(/_/g, ' ');
        const res = (resolution || '').toLowerCase().replace(/_/g, ' ');
        if (res.includes('refund')) return 'استرداد المبلغ';
        if (res.includes('replacement') || res.includes('exchange')) return 'استبدال المنتج';
        if (res.includes('store credit')) return 'رصيد متجر';
        return (resolution || '').replace(/_/g, ' ');
    };

    const getConditionLabel = (condition: string) => {
        if (!isRtl) return (condition || '').replace(/_/g, ' ');
        const c = (condition || '').toLowerCase();
        if (c === 'new' || c === 'unopened') return 'مغلق / جديد (غير مستخدم)';
        if (c === 'opened' || c === 'opened_like_new') return 'مفتوح كالجديد';
        if (c === 'damaged') return 'تالف';
        if (c === 'defective') return 'معيب';
        return (condition || '').replace(/_/g, ' ');
    };

    const getOrderStatusLabel = (status: string) => {
        if (!isRtl) return status;
        const s = status.toLowerCase();
        if (s === 'pending') return 'قيد الانتظار';
        if (s === 'processing') return 'قيد التجهيز';
        if (s === 'shipped') return 'تم الشحن';
        if (s === 'delivered') return 'تم التسليم';
        if (s === 'completed') return 'مكتمل';
        if (s === 'cancelled') return 'ملغي';
        if (s === 'refunded') return 'مسترد';
        return status;
    };

    return (
        <PanelLayout variant="vendor" title={isRtl ? `طلب إرجاع #${returnRequest.return_number}` : `Return #${returnRequest.return_number}`}>
            <Head title={isRtl ? `طلب إرجاع #${returnRequest.return_number} - بوابة التاجر` : `Return #${returnRequest.return_number} - Vendor Portal`} />

            <div className="space-y-6 max-w-6xl mx-auto pb-12">
                {/* Header & Quick Action Buttons */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <Link
                                href="/vendor/returns"
                                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-medium transition-colors"
                            >
                                {isRtl ? <ArrowRight className="size-3.5" /> : <ArrowLeft className="size-3.5" />}
                                <span>{isRtl ? 'العودة للمرتجعات' : 'Back to Returns'}</span>
                            </Link>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                                <RotateCcw className="size-6 text-primary" />
                                <span>{isRtl ? `طلب إرجاع #${returnRequest.return_number}` : `Return #${returnRequest.return_number}`}</span>
                            </h1>
                            {getStatusBadge(returnRequest.status)}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {isRtl
                                ? `مقدم من العميل بتاريخ ${new Date(returnRequest.requested_at || returnRequest.created_at).toLocaleString()}`
                                : `Requested by customer on ${new Date(returnRequest.requested_at || returnRequest.created_at).toLocaleString()}`}
                        </p>
                    </div>

                    {/* Action buttons */}
                    <div className="flex flex-wrap items-center gap-2">
                        {returnRequest.status === 'pending' && (
                            <>
                                <Button
                                    type="button"
                                    onClick={() => openActionModal('approve')}
                                    className="gap-1.5 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                                >
                                    <CheckCircle2 className="size-4" />
                                    <span>{isRtl ? 'قبول الطلب' : 'Approve Request'}</span>
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => openActionModal('reject')}
                                    className="gap-1.5 font-semibold text-destructive border-destructive/30 hover:bg-destructive/10"
                                >
                                    <XCircle className="size-4" />
                                    <span>{isRtl ? 'رفض' : 'Reject'}</span>
                                </Button>
                            </>
                        )}

                        {(returnRequest.status === 'approved' || returnRequest.status === 'in_transit') && (
                            <Button
                                type="button"
                                onClick={handleReceive}
                                className="gap-1.5 font-semibold bg-cyan-600 hover:bg-cyan-700 text-white"
                            >
                                <PackageCheck className="size-4" />
                                <span>{isRtl ? 'تأكيد استلام الطرد' : 'Mark Package Received'}</span>
                            </Button>
                        )}

                        {returnRequest.status === 'received' && (
                            <Button
                                type="button"
                                onClick={() => openActionModal('complete')}
                                className="gap-1.5 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                            >
                                <DollarSign className="size-4" />
                                <span>{isRtl ? 'إكمال وصرف الاسترداد' : 'Complete & Authorize Refund'}</span>
                            </Button>
                        )}
                    </div>
                </div>

                {/* 3-Column Info Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Customer Info */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-3">
                        <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                            <User className="size-4 text-primary" />
                            <span>{isRtl ? 'بيانات العميل' : 'Customer Information'}</span>
                        </div>
                        <div className="text-xs space-y-1.5 text-muted-foreground">
                            <div>
                                <span className="font-semibold text-foreground">{isRtl ? 'الاسم:' : 'Name:'}</span> {returnRequest.user?.name || (isRtl ? 'العميل' : 'Customer')}
                            </div>
                            <div>
                                <span className="font-semibold text-foreground">{isRtl ? 'البريد الإلكتروني:' : 'Email:'}</span> {returnRequest.user?.email || '—'}
                            </div>
                            {returnRequest.user?.phone && (
                                <div>
                                    <span className="font-semibold text-foreground">{isRtl ? 'الهاتف:' : 'Phone:'}</span>{' '}
                                    <span dir="ltr" className="inline-block">{returnRequest.user.phone}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Storefront Info */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-3">
                        <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                            <StoreIcon className="size-4 text-primary" />
                            <span>{isRtl ? 'المتجر المعني' : 'Target Storefront'}</span>
                        </div>
                        <div className="text-xs space-y-1.5 text-muted-foreground">
                            {returnRequest.store ? (
                                <>
                                    <div className="font-semibold text-foreground flex items-center gap-1.5">
                                        <Link
                                            href={`/stores/${returnRequest.store.slug}`}
                                            className="text-primary hover:underline inline-flex items-center gap-1"
                                        >
                                            <span>
                                                {typeof returnRequest.store.name === 'object'
                                                    ? resolveBilingual(returnRequest.store.name)
                                                    : returnRequest.store.name}
                                            </span>
                                            <ExternalLink className="size-3 text-muted-foreground" />
                                        </Link>
                                    </div>
                                    <div className="text-[11px] text-muted-foreground/80">
                                        Slug: {returnRequest.store.slug}
                                    </div>
                                </>
                            ) : (
                                <div>{isRtl ? 'متجرك' : 'Your Store'}</div>
                            )}
                        </div>
                    </div>

                    {/* Associated Order */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-3">
                        <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                            <ShoppingCart className="size-4 text-primary" />
                            <span>{isRtl ? 'الطلب المرتبط' : 'Linked Order'}</span>
                        </div>
                        <div className="text-xs space-y-1.5">
                            {returnRequest.order ? (
                                <>
                                    <div className="flex justify-between items-center">
                                        <span className="text-muted-foreground">{isRtl ? 'رقم الطلب:' : 'Order #:'}</span>
                                        <Link
                                            href={`/vendor/orders/${returnRequest.order.order_number}`}
                                            className="font-mono font-bold text-primary hover:underline inline-flex items-center gap-1"
                                        >
                                            <span>#{returnRequest.order.order_number}</span>
                                            <ExternalLink className="size-3" />
                                        </Link>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">{isRtl ? 'الحالة:' : 'Status:'}</span>
                                        <span className="font-medium text-foreground uppercase">{getOrderStatusLabel(returnRequest.order.status)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">{isRtl ? 'إجمالي الطلب:' : 'Order Total:'}</span>
                                        <span className="font-bold text-foreground">{format(returnRequest.order.total)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">{isRtl ? 'التاريخ:' : 'Date:'}</span>
                                        <span className="text-muted-foreground">{new Date(returnRequest.order.created_at).toLocaleDateString(isRtl ? 'ar-EG' : 'en-US')}</span>
                                    </div>
                                </>
                            ) : (
                                <span className="text-muted-foreground italic">{isRtl ? 'تفاصيل الطلب غير متوفرة' : 'Order details unavailable'}</span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Return Details Card */}
                <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 shadow-xs space-y-4">
                    <h2 className="text-base font-bold text-foreground flex items-center gap-2 pb-2 border-b border-border/60">
                        <FileText className="size-4 text-primary" />
                        <span>{isRtl ? 'مواصفات وسبب الإرجاع' : 'Return Specifications & Reasoning'}</span>
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                        <div className="bg-muted/30 p-3 rounded-xl border border-border/50">
                            <div className="text-muted-foreground">{isRtl ? 'السبب' : 'Reason'}</div>
                            <div className="font-bold text-foreground text-sm capitalize mt-0.5">
                                {getReasonLabel(returnRequest.reason)}
                            </div>
                        </div>

                        <div className="bg-muted/30 p-3 rounded-xl border border-border/50">
                            <div className="text-muted-foreground">{isRtl ? 'الحل المطلوب' : 'Requested Resolution'}</div>
                            <div className="font-bold text-foreground text-sm capitalize mt-0.5">
                                {getResolutionLabel(returnRequest.preferred_resolution)}
                            </div>
                        </div>

                        <div className="bg-muted/30 p-3 rounded-xl border border-border/50">
                            <div className="text-muted-foreground">{isRtl ? 'مبلغ المطالبة' : 'Claim Amount'}</div>
                            <div className="font-bold text-emerald-600 dark:text-emerald-400 text-sm mt-0.5">
                                {format(returnRequest.refund_amount)}
                            </div>
                        </div>

                        <div className="bg-muted/30 p-3 rounded-xl border border-border/50">
                            <div className="text-muted-foreground">{isRtl ? 'رقم التتبع' : 'Tracking Number'}</div>
                            <div className="font-mono font-bold text-foreground text-sm mt-0.5">
                                {returnRequest.tracking_number ? (
                                    <span>{returnRequest.tracking_number} {returnRequest.shipping_carrier ? `(${returnRequest.shipping_carrier})` : ''}</span>
                                ) : (
                                    <span className="text-muted-foreground font-normal italic">
                                        {isRtl ? 'بانتظار شحن العميل' : 'Pending customer shipment'}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Notes Breakdown */}
                    <div className="space-y-3 pt-2">
                        {returnRequest.customer_notes && (
                            <div className="p-3.5 rounded-xl bg-muted/40 border border-border/60 text-xs">
                                <span className="font-bold text-foreground">{isRtl ? 'ملاحظات العميل:' : 'Customer Notes:'}</span>{' '}
                                <span className="text-muted-foreground">{returnRequest.customer_notes}</span>
                            </div>
                        )}

                        {returnRequest.vendor_notes && (
                            <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-700 dark:text-blue-300">
                                <span className="font-bold">{isRtl ? 'ملاحظات متجرك:' : 'Your Store Notes:'}</span>{' '}
                                <span>{returnRequest.vendor_notes}</span>
                            </div>
                        )}

                        {returnRequest.admin_notes && (
                            <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs text-purple-700 dark:text-purple-300">
                                <span className="font-bold">{isRtl ? 'ملاحظات إدارة المنصة:' : 'Marketplace Admin Notes:'}</span>{' '}
                                <span>{returnRequest.admin_notes}</span>
                            </div>
                        )}

                        {returnRequest.proof_images && returnRequest.proof_images.length > 0 && (
                            <div className="pt-2 space-y-2">
                                <span className="text-xs font-bold text-foreground block">
                                    {isRtl ? 'صور الإثبات المرفقة من العميل:' : 'Customer Proof Photos:'}
                                </span>
                                <div className="flex flex-wrap gap-2.5">
                                    {returnRequest.proof_images.map((src, idx) => (
                                        <a
                                            key={idx}
                                            href={src}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="size-20 rounded-xl border border-border overflow-hidden hover:opacity-85 transition-opacity"
                                        >
                                            <img src={src} alt="Return proof" className="size-full object-cover" />
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Returned Merchandise Table */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <div className="p-4 sm:p-5 border-b border-border/60">
                        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                            <Package className="size-4 text-primary" />
                            <span>{isRtl ? `المنتجات المرتجعة (${returnRequest.items.length})` : `Returned Merchandise Items (${returnRequest.items.length})`}</span>
                        </h2>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-start">
                            <thead className="bg-muted/40 border-b border-border/60 text-muted-foreground font-semibold uppercase text-[11px]">
                                <tr>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'المنتج' : 'Product Item'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'الحالة' : 'Condition'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'الكمية' : 'Qty'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'سعر الوحدة' : 'Unit Price'}</th>
                                    <th className="py-3 px-4 text-end">{isRtl ? 'الإجمالي' : 'Line Subtotal'}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {returnRequest.items.map((it) => {
                                    const prod = it.order_item?.product;
                                    const productName = prod?.name
                                        ? (typeof prod.name === 'object' ? resolveBilingual(prod.name) : prod.name)
                                        : (isRtl ? 'منتج' : 'Product');

                                    return (
                                        <tr key={it.id} className="hover:bg-muted/20 transition-colors">
                                            <td className="py-3.5 px-4">
                                                <div className="flex items-center gap-3">
                                                    {prod?.thumbnail ? (
                                                        <img
                                                            src={prod.thumbnail}
                                                            alt={productName}
                                                            className="size-10 rounded-lg object-cover border border-border/60 shrink-0"
                                                        />
                                                    ) : (
                                                        <div className="size-10 rounded-lg bg-muted flex items-center justify-center shrink-0 border border-border/60">
                                                            <Package className="size-5 text-muted-foreground" />
                                                        </div>
                                                    )}
                                                    <div>
                                                        {prod?.slug ? (
                                                            <Link
                                                                href={`/products/${prod.slug}`}
                                                                className="font-bold text-foreground hover:text-primary hover:underline inline-flex items-center gap-1 group"
                                                            >
                                                                <span>{productName}</span>
                                                                <ExternalLink className="size-3 text-muted-foreground group-hover:text-primary transition-colors" />
                                                            </Link>
                                                        ) : (
                                                            <span className="font-bold text-foreground">{productName}</span>
                                                        )}
                                                        <div className="text-[11px] text-muted-foreground">
                                                            {isRtl ? 'رمز المنتج (SKU):' : 'SKU:'} {prod?.sku || (isRtl ? 'غير متوفر' : 'N/A')}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4 text-center">
                                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-muted text-foreground border border-border">
                                                    {getConditionLabel(it.condition)}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-center font-bold">
                                                {it.quantity}
                                            </td>
                                            <td className="py-3.5 px-4 text-center font-medium">
                                                {format(it.price)}
                                            </td>
                                            <td className="py-3.5 px-4 text-end font-bold text-emerald-600 dark:text-emerald-400">
                                                {format(it.subtotal)}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Vendor Action Dialog */}
            <Dialog open={!!actionModal} onOpenChange={(open) => !open && setActionModal(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            {actionModal === 'approve' && (isRtl ? `الموافقة على طلب الإرجاع #${returnRequest.return_number}` : `Approve Return #${returnRequest.return_number}`)}
                            {actionModal === 'reject' && (isRtl ? `رفض طلب الإرجاع #${returnRequest.return_number}` : `Reject Return #${returnRequest.return_number}`)}
                            {actionModal === 'complete' && (isRtl ? `إكمال وصرف استرداد #${returnRequest.return_number}` : `Complete & Authorize Refund #${returnRequest.return_number}`)}
                        </DialogTitle>
                        <DialogDescription>
                            {actionModal === 'approve' && (isRtl ? 'الموافقة على طلب الإرجاع حتى يتمكن العميل من شحن البضاعة لمتجرك.' : 'Approve this return request so the customer can ship the merchandise back to your store.')}
                            {actionModal === 'reject' && (isRtl ? 'يرجى توضيح سبب رفض طلب الإرجاع للعميل والإدارة.' : 'Please state the reason for rejecting this return request.')}
                            {actionModal === 'complete' && (isRtl ? 'تأكيد وصول المنتجات بحالة مقبولة وصرف الاسترداد لمحفظة العميل.' : 'Confirm that items have arrived in acceptable condition and authorize the refund.')}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-3 pt-2">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground">
                                {actionModal === 'reject'
                                    ? (isRtl ? 'سبب الرفض *' : 'Reason for Rejection *')
                                    : (isRtl ? 'ملاحظات التاجر / تعليمات الشحن للعميل (اختياري)' : 'Vendor Notes / Instructions for Customer (Optional)')}
                            </label>
                            <Textarea
                                rows={3}
                                value={vendorNotes}
                                onChange={(e) => setVendorNotes(e.target.value)}
                                placeholder={
                                    actionModal === 'reject'
                                        ? (isRtl ? 'المرتجع لا يطابق سياسة وشروط المتجر...' : 'Return does not meet store conditions...')
                                        : (isRtl ? 'اكتب عنوان الشحن أو أي إرشادات للفحص...' : 'Provide shipping address or remarks...')
                                }
                            />
                            {noteError && (
                                <p className="text-[11px] text-destructive mt-1">{noteError}</p>
                            )}
                        </div>
                    </div>

                    <DialogFooter className="pt-2">
                        <Button type="button" variant="outline" disabled={isSubmitting} onClick={() => setActionModal(null)}>
                            {isRtl ? 'إلغاء' : 'Cancel'}
                        </Button>
                        {actionModal === 'approve' && (
                            <Button
                                disabled={isSubmitting}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-60 gap-1.5"
                                onClick={handleApprove}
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
                        {actionModal === 'reject' && (
                            <Button
                                variant="destructive"
                                disabled={isSubmitting}
                                className="bg-red-600 hover:bg-red-700 text-white disabled:opacity-60 font-semibold shadow-xs gap-1.5"
                                onClick={handleReject}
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
                        {actionModal === 'complete' && (
                            <Button
                                disabled={isSubmitting}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-60 gap-1.5"
                                onClick={handleComplete}
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="size-3.5 animate-spin" />
                                        <span>{isRtl ? 'جاري المعالجة...' : 'Processing...'}</span>
                                    </>
                                ) : (
                                    <span>{isRtl ? 'إكمال وصرف الاسترداد' : 'Complete Return & Refund'}</span>
                                )}
                            </Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Receive Confirmation Dialog */}
            <Dialog open={confirmReceiveOpen} onOpenChange={(open) => !isReceiving && setConfirmReceiveOpen(open)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{isRtl ? 'تأكيد استلام شحنة المرتجع' : 'Confirm Return Shipment Received'}</DialogTitle>
                        <DialogDescription className="text-xs">
                            {isRtl ? 'هل تؤكد استلام شحنة المرتجع في مستودع متجرك؟' : 'Confirm return shipment has been received at your store facility?'}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button type="button" variant="outline" disabled={isReceiving} onClick={() => setConfirmReceiveOpen(false)}>
                            {isRtl ? 'إلغاء' : 'Cancel'}
                        </Button>
                        <Button type="button" disabled={isReceiving} onClick={confirmReceive} className="bg-cyan-600 hover:bg-cyan-700 text-white">
                            {isReceiving ? (isRtl ? 'جاري التأكيد...' : 'Confirming...') : (isRtl ? 'تأكيد الاستلام' : 'Confirm Receipt')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </PanelLayout>
    );
}
