import { useState, useEffect } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { useCart } from '@/hooks/use-cart';
import { translatePaymentMethod, translateReturnReason, translateStatus } from '@/lib/labels';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Package,
    ChevronRight,
    ChevronLeft,
    Clock,
    CheckCircle2,
    Truck,
    AlertCircle,
    ArrowLeft,
    ArrowRight,
    MapPin,
    CreditCard,
    Store as StoreIcon,
    ShieldCheck,
    Receipt,
    RotateCcw,
    PackageCheck,
    ShieldAlert,
    Copy,
    Check,
    MessageSquare,
    Lock,
} from 'lucide-react';
import { toast } from 'sonner';

interface OrderItemData {
    id: number;
    order_id: number;
    store_id: number;
    product_id: number;
    product_name: Record<string, string>;
    price: string | number;
    quantity: number;
    vendor_earning: string | number;
    fulfillment_status: string;
    product?: {
        id: number;
        name: Record<string, string>;
        slug: string;
        thumbnail?: string | null;
        images?: Array<{
            id: number;
            product_id: number;
            image_path: string;
            is_primary: boolean;
        }>;
    };
    store?: {
        id: number;
        name: Record<string, string>;
        slug: string;
        logo?: string | null;
    };
}

interface TrackingMilestone {
    step: string;
    title: string;
    description: string;
    date: string | null;
    completed: boolean;
}

interface OrderDetailsProps {
    order: {
        id: number;
        order_number: string;
        status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'completed' | 'cancelled' | 'declined';
        currency: string;
        subtotal: string | number;
        tax: string | number;
        shipping_fee: string | number;
        discount: string | number;
        total: string | number;
        payment_method: string;
        payment_status: 'unpaid' | 'paid' | 'refunded';
        shipping_address: any;
        notes?: string | null;
        created_at: string;
        delivered_at?: string | null;
        is_eligible_for_return?: boolean;
        return_days_remaining?: number;
        delivery_date_formatted?: string | null;
        tracking_number?: string;
        shipping_carrier?: string;
        tracking_milestones?: TrackingMilestone[];
        items?: OrderItemData[];
        return_requests?: Array<{
            id: number;
            return_number: string;
            status: string;
            reason: string;
            refund_amount: string | number;
            created_at: string;
            items?: Array<{
                id: number;
                quantity: number;
                subtotal: string | number;
                order_item?: {
                    product?: {
                        name: Record<string, string>;
                        thumbnail?: string | null;
                    };
                };
            }>;
        }>;
        disputes?: Array<{
            id: number;
            dispute_number: string;
            status: string;
            reason: string;
            description: string;
            vendor_reply?: string | null;
            admin_resolution?: string | null;
            refund_amount?: string | number | null;
            store?: { name: Record<string, string> };
        }>;
    };
}

export default function OrderShow({ order }: OrderDetailsProps) {
    const page = usePage();
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();
    const { clearCart } = useCart();
    const ArrowIcon = isRtl ? ChevronLeft : ChevronRight;
    const BackIcon = isRtl ? ArrowRight : ArrowLeft;

    useEffect(() => {
        const flashSuccess = (page.props as any)?.flash?.payment_success;
        const hasQuerySuccess = typeof window !== 'undefined' && Boolean(new URLSearchParams(window.location.search).get('payment_success'));
        if (flashSuccess || hasQuerySuccess) {
            clearCart();
        }
    }, [clearCart, page.props]);

    const [disputeModalOpen, setDisputeModalOpen] = useState(false);
    const [disputeReason, setDisputeReason] = useState('Item Damaged or Defective');
    const [disputeDesc, setDisputeDesc] = useState('');
    const [disputeStoreId, setDisputeStoreId] = useState<string>(
        order.items && order.items[0] ? String(order.items[0].store_id) : ''
    );
    const [isSubmittingDispute, setIsSubmittingDispute] = useState(false);
    const [isEscalatingDispute, setIsEscalatingDispute] = useState(false);
    const [isPayingStripe, setIsPayingStripe] = useState(false);

    useEffect(() => {
        setDisputeStoreId(order.items && order.items[0] ? String(order.items[0].store_id) : '');
        setDisputeModalOpen(false);
        setDisputeDesc('');
    }, [order.id, order.items]);

    // Order tracking state
    const [trackingModalOpen, setTrackingModalOpen] = useState(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            return params.get('track') === '1';
        }
        return false;
    });
    const [copiedTracking, setCopiedTracking] = useState(false);

    const handleCopyTracking = async () => {
        if (!trackingNumber || !navigator?.clipboard?.writeText) return;
        try {
            await navigator.clipboard.writeText(trackingNumber);
            setCopiedTracking(true);
            toast.success(isRtl ? `تم نسخ رقم التتبع ${trackingNumber} إلى الحافظة` : `Tracking number ${trackingNumber} copied to clipboard`);
            setTimeout(() => setCopiedTracking(false), 2000);
        } catch {
            toast.error(isRtl ? 'تعذّر نسخ رمز التتبع.' : 'Could not copy tracking number.');
        }
    };

    const createdDate = new Date(order.created_at).toLocaleDateString(isRtl ? 'ar-EG' : undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });

    // Delivered & fulfillment calculations
    const items = order.items || [];
    const totalCount = items.length;
    const deliveredCount = items.filter((it) => it.fulfillment_status === 'delivered').length;
    const allDelivered = totalCount > 0 && deliveredCount === totalCount;
    const isPartiallyDelivered = !allDelivered && deliveredCount > 0 && order.status !== 'delivered';
    const isFullyDelivered = order.status === 'delivered' || order.status === 'completed' || allDelivered;

    const shippedCount = items.filter((it) => it.fulfillment_status === 'shipped' || it.fulfillment_status === 'delivered').length;
    const allShipped = totalCount > 0 && shippedCount === totalCount;
    const isPartiallyShipped = !allShipped && shippedCount > 0 && order.status !== 'shipped' && !isFullyDelivered;

    const statusBadge = (status: string) => {
        if (isFullyDelivered) {
            return (
                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                    <PackageCheck className="size-3.5" />
                    <span>{isRtl ? 'تم التوصيل' : 'Delivered'}</span>
                </Badge>
            );
        }

        if (isPartiallyDelivered) {
            return (
                <Badge variant="outline" className="bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                    <PackageCheck className="size-3.5" />
                    <span>{isRtl ? `تم توصيل جزء (${deliveredCount}/${totalCount})` : `Partially Delivered (${deliveredCount}/${totalCount})`}</span>
                </Badge>
            );
        }

        if (isPartiallyShipped) {
            return (
                <Badge variant="outline" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                    <Truck className="size-3.5" />
                    <span>{isRtl ? `تم شحن جزء (${shippedCount}/${totalCount})` : `Partially Shipped (${shippedCount}/${totalCount})`}</span>
                </Badge>
            );
        }

        switch (status) {
            case 'completed':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                        <CheckCircle2 className="size-3.5" />
                        <span>{isRtl ? 'مكتمل' : 'Completed'}</span>
                    </Badge>
                );
            case 'shipped':
                return (
                    <Badge variant="outline" className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                        <Truck className="size-3.5" />
                        <span>{isRtl ? 'تم الشحن' : 'Shipped'}</span>
                    </Badge>
                );
            case 'processing':
                return (
                    <Badge variant="outline" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                        <Package className="size-3.5" />
                        <span>{isRtl ? 'قيد المعالجة' : 'Processing'}</span>
                    </Badge>
                );
            case 'cancelled':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                        <AlertCircle className="size-3.5" />
                        <span>{isRtl ? 'ملغي' : 'Cancelled'}</span>
                    </Badge>
                );
            case 'declined':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                        <AlertCircle className="size-3.5" />
                        <span>{isRtl ? 'مرفوض' : 'Declined'}</span>
                    </Badge>
                );
            default:
                return (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                        <Clock className="size-3.5" />
                        <span>{isRtl ? 'قيد الانتظار' : 'Pending'}</span>
                    </Badge>
                );
        }
    };

    const itemStatusBadge = (status: string) => {
        switch (status) {
            case 'delivered':
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold px-2 py-0.5 border border-emerald-500/20">
                        <CheckCircle2 className="size-3" />
                        {isRtl ? 'تم التوصيل' : 'Delivered'}
                    </span>
                );
            case 'shipped':
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/10 text-purple-700 dark:text-purple-300 text-[11px] font-semibold px-2 py-0.5 border border-purple-500/20">
                        <Truck className="size-3" />
                        {isRtl ? 'تم الشحن' : 'Shipped'}
                    </span>
                );
            case 'processing':
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 text-blue-700 dark:text-blue-300 text-[11px] font-semibold px-2 py-0.5 border border-blue-500/20">
                        <Package className="size-3" />
                        {isRtl ? 'قيد المعالجة' : 'Processing'}
                    </span>
                );
            case 'cancelled':
            case 'declined':
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 text-red-700 dark:text-red-300 text-[11px] font-semibold px-2 py-0.5 border border-red-500/20">
                        <AlertCircle className="size-3" />
                        {isRtl ? (status === 'declined' ? 'مرفوض' : 'ملغي') : status}
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 text-[11px] font-semibold px-2 py-0.5 border border-amber-500/20">
                        <Clock className="size-3" />
                        {isRtl ? 'قيد الانتظار' : 'Pending'}
                    </span>
                );
        }
    };

    // Stepper logic
    const steps = [
        { key: 'pending', label: isRtl ? 'تم تقديم الطلب' : 'Order Placed', icon: Clock },
        {
            key: 'processing',
            label: isPartiallyShipped
                ? (isRtl ? `قيد المعالجة (${shippedCount}/${totalCount} تم إرسالها)` : `Processing (${shippedCount}/${totalCount} Dispatched)`)
                : (isRtl ? 'قيد المعالجة' : 'Processing'),
            icon: isPartiallyShipped ? Truck : Package,
        },
        { key: 'shipped', label: isRtl ? 'تم شحن الكل' : 'All Shipped', icon: Truck },
        { key: 'delivered', label: isRtl ? 'تم التوصيل' : 'Delivered', icon: PackageCheck },
    ];

    const currentStepIndex = isFullyDelivered
        ? 3
        : order.status === 'shipped'
        ? 2
        : (order.status === 'processing' || isPartiallyShipped)
        ? 1
        : (order.status === 'cancelled' || order.status === 'declined')
        ? -1
        : 0;

    const isTerminatedOrder = order.status === 'cancelled' || order.status === 'declined';
    const activeReturnRequests = (order.return_requests || []).filter((r) => r.status !== 'cancelled');
    const uniqueDisputeStores = Array.from(
        new Map((order.items || []).map((item) => [item.store_id, item])).values()
    );

    const shipping = order.shipping_address || {};
    const trackingNumber = order.tracking_number || null;
    const shippingCarrier = order.shipping_carrier || null;
    const hasTracking = Boolean(trackingNumber && (order.status === 'shipped' || order.status === 'delivered' || order.status === 'completed' || isPartiallyShipped));
    const milestones = order.tracking_milestones || [];

    return (
        <StorefrontLayout>
            <Head title={`${isRtl ? 'الطلب' : 'Order'} ${order.order_number} | MV-Store`} />

            {/* Breadcrumb Navigation */}
            <nav className="bg-muted/30 border-b border-border/60 py-3.5 text-xs">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center gap-2 text-muted-foreground">
                    <Link href="/" className="hover:text-foreground transition-colors font-medium">
                        {t('nav.home')}
                    </Link>
                    <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                    <Link href="/orders" className="hover:text-foreground transition-colors font-medium">
                        {t('orders.title')}
                    </Link>
                    <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                    <span className="font-semibold text-foreground font-mono">{order.order_number}</span>
                </div>
            </nav>

            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
                {/* Back button & Page title */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-border/60">
                    <div>
                        <Button variant="ghost" size="sm" asChild className="mb-2 -ms-2 rounded-full gap-1.5 text-xs text-muted-foreground hover:text-foreground">
                            <Link href="/orders">
                                <BackIcon className="size-3.5" />
                                <span>{t('orders.back_to_orders')}</span>
                            </Link>
                        </Button>
                        <div className="flex items-center gap-3 flex-wrap">
                            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground font-mono">
                                {order.order_number}
                            </h1>
                            {statusBadge(order.status)}
                            {activeReturnRequests.length > 0 && (
                                <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                                    <RotateCcw className="size-3.5" />
                                    <span>
                                        {activeReturnRequests.some(r => r.status === 'completed')
                                            ? (isRtl ? 'تم الإرجاع' : 'Returned')
                                            : (isRtl ? 'تم طلب إرجاع' : 'Return Requested')}
                                    </span>
                                </Badge>
                            )}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                            {t('orders.date')}: {createdDate}
                        </p>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-2 flex-wrap">
                        {/* Prominent Track Order Button */}
                        <Button
                            variant={hasTracking ? "default" : "outline"}
                            size="sm"
                            onClick={() => setTrackingModalOpen(true)}
                            className="rounded-full gap-1.5 text-xs font-bold shadow-xs cursor-pointer"
                        >
                            <Truck className="size-3.5" />
                            <span>
                                {hasTracking
                                    ? (isRtl ? 'تتبع الشحنة' : 'Track Order')
                                    : (isRtl ? 'حالة التوصيل' : 'Delivery Status')}
                            </span>
                        </Button>

                        <Button variant="outline" size="sm" asChild className="rounded-full gap-1.5 text-xs">
                            <a href={`/orders/${order.order_number}/invoice`} target="_blank" rel="noopener noreferrer">
                                <Receipt className="size-3.5" />
                                <span>{isRtl ? 'الفاتورة الرسمية' : 'Official Invoice'}</span>
                            </a>
                        </Button>

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDisputeModalOpen(true)}
                            className="rounded-full gap-1.5 text-xs text-amber-600 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/10 cursor-pointer"
                        >
                            <ShieldAlert className="size-3.5" />
                            <span>{isRtl ? 'تقديم نزاع / مطالبة' : 'File Claim / Dispute'}</span>
                        </Button>
                    </div>
                </div>

                {/* Active Dispute Information Card */}
                {order.disputes && order.disputes.length > 0 && (
                    <div className="my-6 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 space-y-3">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 font-bold text-amber-700 dark:text-amber-300 text-sm">
                                <ShieldAlert className="size-5" />
                                <span>
                                    {isRtl ? `نزاع #${order.disputes[0].dispute_number}` : `Dispute #${order.disputes[0].dispute_number}`}
                                </span>
                            </div>
                            <Badge variant="outline" className="uppercase text-[10px] font-bold">
                                {order.disputes[0].status.replace('_', ' ')}
                            </Badge>
                        </div>
                        <p className="text-xs text-foreground/90">
                            {isRtl ? 'السبب:' : 'Reason:'} <strong>{order.disputes[0].reason}</strong> – {order.disputes[0].description}
                        </p>
                        {order.disputes[0].vendor_reply && (
                            <div className="p-3 rounded-xl bg-card border border-border/60 text-xs">
                                <span className="font-semibold text-foreground">{isRtl ? 'رد المتجر: ' : 'Merchant Response: '}</span>
                                <span className="text-muted-foreground">{order.disputes[0].vendor_reply}</span>
                            </div>
                        )}
                        {order.disputes[0].admin_resolution && (
                            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
                                <span>{isRtl ? `قرار الإدارة: ${order.disputes[0].admin_resolution}` : `Administration Decision: ${order.disputes[0].admin_resolution}`}</span>
                                {order.disputes[0].refund_amount && (
                                    <span>
                                        {isRtl
                                            ? ` • تم استرداد ${format(order.disputes[0].refund_amount)} إلى المحفظة.`
                                            : ` • ${format(order.disputes[0].refund_amount)} refunded to wallet.`}
                                    </span>
                                )}
                            </div>
                        )}
                        {!['escalated', 'resolved_refund', 'resolved_rejected', 'closed'].includes(order.disputes[0].status) && !order.disputes[0].admin_resolution && (
                            <div className="pt-2 flex justify-end">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={isEscalatingDispute}
                                    onClick={() => {
                                        if (isEscalatingDispute) return;
                                        setIsEscalatingDispute(true);
                                        router.post(`/disputes/${order.disputes![0].id}/escalate`, {}, {
                                            preserveScroll: true,
                                            onSuccess: (p: any) => {
                                                if (!p?.props?.flash?.error) {
                                                    toast.success(isRtl ? 'تم تصعيد النزاع إلى الإدارة.' : 'Dispute escalated to administration.');
                                                }
                                            },
                                            onError: () => toast.error(isRtl ? 'تعذّر تصعيد النزاع.' : 'Failed to escalate dispute.'),
                                            onFinish: () => setIsEscalatingDispute(false),
                                        });
                                    }}
                                    className="text-xs h-7 text-purple-600 border-purple-500/30 hover:bg-purple-500/10 cursor-pointer"
                                >
                                    {isEscalatingDispute ? (isRtl ? 'جاري التصعيد...' : 'Escalating...') : (isRtl ? 'تصعيد إلى إدارة المنصة' : 'Escalate to Platform Admin')}
                                </Button>
                            </div>
                        )}
                    </div>
                )}

                {/* Status Timeline Stepper (if not cancelled/declined) */}
                {!isTerminatedOrder ? (
                    <div className="my-8 rounded-2xl border border-border/70 bg-card p-6 shadow-2xs">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {steps.map((step, idx) => {
                                const isPassed = idx <= currentStepIndex;
                                const isCurrent = idx === currentStepIndex;
                                const StepIcon = step.icon;

                                return (
                                    <div key={step.key} className="flex flex-col items-center text-center">
                                        <div
                                            className={`size-10 rounded-full flex items-center justify-center font-bold text-xs transition-colors mb-2 ${
                                                isPassed
                                                    ? 'bg-primary text-primary-foreground shadow-xs'
                                                    : 'bg-muted text-muted-foreground'
                                            } ${isCurrent ? 'ring-4 ring-primary/20' : ''}`}
                                        >
                                            <StepIcon className="size-4" />
                                        </div>
                                        <span className={`text-xs font-semibold ${isPassed ? 'text-foreground' : 'text-muted-foreground'}`}>
                                            {step.label}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ) : (
                    <div className="my-8 rounded-2xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-600 dark:text-red-400 flex items-center gap-3">
                        <AlertCircle className="size-5 shrink-0" />
                        <span>
                            {order.status === 'declined'
                                ? (isRtl ? 'تم رفض هذا الطلب. سيتم رد أي مبالغ مدفوعة إلى وسيلة الدفع الأصلية.' : 'This order was declined. Any charged amounts will be refunded to your original payment method.')
                                : (isRtl ? 'تم إلغاء هذا الطلب. سيتم رد أي مبالغ مدفوعة إلى طريقة الدفع الأصلية الخاصة بك.' : 'This order was cancelled. Any charged amounts will be refunded to your original payment method.')}
                        </span>
                    </div>
                )}

                {/* Live Shipment & Tracking Card */}
                {!isTerminatedOrder && (
                    <div className="my-8 rounded-2xl border border-primary/20 bg-gradient-to-br from-card via-card to-primary/5 p-5 sm:p-6 shadow-xs space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/60">
                            <div className="flex items-center gap-2.5">
                                <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                    <Truck className="size-5" />
                                </div>
                                <div className="text-start">
                                    <div className="flex items-center gap-2">
                                        <h3 className="font-bold text-foreground text-sm sm:text-base">
                                            {isRtl ? 'حالة الشحنة وشركة التوصيل' : 'Shipment & Courier Status'}
                                        </h3>
                                        {hasTracking && shippingCarrier ? (
                                            <Badge variant="outline" className="text-[11px] font-semibold bg-primary/10 text-primary border-primary/20">
                                                {shippingCarrier}
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline" className="text-[11px] font-medium bg-muted/50 text-muted-foreground border-border/70">
                                                {isRtl ? 'في انتظار تعيين شركة التوصيل' : 'Awaiting Courier Dispatch'}
                                            </Badge>
                                        )}
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        {isFullyDelivered
                                            ? (isRtl ? 'تم تسليم الطرد بنجاح واستلامه.' : 'Package successfully delivered and handed over.')
                                            : isPartiallyShipped
                                            ? (isRtl
                                                ? `تم إرسال جزء من طلبك (${shippedCount} من أصل ${totalCount} عناصر) مع ${shippingCarrier || 'شركة التوصيل'}. جاري تحضير باقي العناصر من قبل المتاجر المعنية.`
                                                : `Part of your order (${shippedCount} of ${totalCount} items) has been dispatched with ${shippingCarrier || 'courier'}. The remaining items are being prepared by their respective merchant.`)
                                            : order.status === 'shipped'
                                            ? (isRtl
                                                ? (shippingCarrier ? `في الطريق مع ${shippingCarrier}.` : 'الشحنة في الطريق مع شركة الشحن اللوجستية.')
                                                : (shippingCarrier ? `In transit with ${shippingCarrier}.` : 'In transit with assigned logistics courier.'))
                                            : order.status === 'processing'
                                            ? (isRtl ? 'قبل المتجر الطلب وجاري تجهيز البضائع وتغليفها. سيتم إصدار بوليصة الشحن عند تسليم الطرد لشركة الشحن.' : 'Merchant has accepted the order and is packing goods. Courier waybill will be generated upon dispatch.')
                                            : (isRtl ? 'تم تقديم الطلب. سيقوم المتجر بتأكيد العناصر وإصدار بوليصة الشحن فور الإرسال.' : 'Order placed. Merchant will verify lines and generate courier waybill upon dispatch.')}
                                    </p>
                                </div>
                            </div>

                            {/* Tracking Number, Copy & Live Tracker Link */}
                            {hasTracking && trackingNumber ? (
                                <div className="flex items-center gap-2 flex-wrap">
                                    <div className="text-xs bg-muted/60 border border-border/80 px-3 py-1.5 rounded-lg font-mono font-bold text-foreground">
                                        {trackingNumber}
                                    </div>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={handleCopyTracking}
                                        className="h-8 gap-1.5 text-xs rounded-lg cursor-pointer"
                                        title={isRtl ? 'نسخ رقم التتبع' : 'Copy tracking number'}
                                    >
                                        {copiedTracking ? (
                                            <>
                                                <Check className="size-3.5 text-emerald-600" />
                                                <span className="text-emerald-600 font-semibold">{isRtl ? 'تم النسخ' : 'Copied'}</span>
                                            </>
                                        ) : (
                                            <>
                                                <Copy className="size-3.5" />
                                                <span>{isRtl ? 'نسخ' : 'Copy'}</span>
                                            </>
                                        )}
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        asChild
                                        className="h-8 gap-1.5 text-xs rounded-lg border-primary/40 text-primary hover:bg-primary/10"
                                    >
                                        <Link href={`/track/${encodeURIComponent(trackingNumber)}`}>
                                            <Truck className="size-3.5" />
                                            <span>{t('nav.track')}</span>
                                        </Link>
                                    </Button>
                                </div>
                            ) : (
                                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground bg-muted/40 border border-dashed border-border/80 px-3 py-1.5 rounded-lg">
                                    <Clock className="size-3 text-amber-500" />
                                    <span>{isRtl ? 'بوليصة الشحن والتتبع قيد الانتظار' : 'Waybill & Tracking Pending'}</span>
                                </div>
                            )}
                        </div>

                        {/* Milestones Flow */}
                        {milestones.length > 0 && (
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2">
                                {milestones.map((m, idx) => {
                                    return (
                                        <div
                                            key={idx}
                                            className={`relative p-3 rounded-xl border transition-colors ${
                                                m.completed
                                                    ? 'bg-card border-primary/30 shadow-2xs'
                                                    : 'bg-muted/30 border-border/50 opacity-60'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 mb-1.5">
                                                <div
                                                    className={`size-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                                                        m.completed
                                                            ? 'bg-primary text-primary-foreground'
                                                            : 'bg-muted text-muted-foreground'
                                                    }`}
                                                >
                                                    {m.completed ? <Check className="size-3" /> : idx + 1}
                                                </div>
                                                <span className="font-semibold text-xs text-foreground line-clamp-1">
                                                    {m.title}
                                                </span>
                                            </div>
                                            <p className="text-[11px] text-muted-foreground line-clamp-2">
                                                {m.description}
                                            </p>
                                            {m.date && (
                                                <div className="mt-2 text-[10px] font-mono text-primary font-medium">
                                                    {m.date}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}

                {/* 30-Day Return Eligibility Banner */}
                {isFullyDelivered && order.is_eligible_for_return && activeReturnRequests.length === 0 && (
                    <div className="my-6 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-3.5">
                            <div className="size-10 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                                <RotateCcw className="size-5" />
                            </div>
                            <div className="text-start">
                                <div className="flex items-center gap-2">
                                    <h3 className="font-bold text-foreground text-sm sm:base">
                                        {t('returns.policy_card_title')}
                                    </h3>
                                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300">
                                        {order.return_days_remaining} {t('returns.days_left')}
                                    </span>
                                </div>
                                <p className="text-xs text-muted-foreground mt-1 max-w-xl">
                                    {isRtl ? (
                                        <>
                                            تم تسليم هذا الطلب في{' '}
                                            <span className="font-medium text-foreground">
                                                {order.delivered_at ? new Date(order.delivered_at).toLocaleDateString(isRtl ? 'ar-EG' : undefined) : 'مؤخراً'}
                                            </span>
                                            . طلبك مشمول بضمان 30 يوماً لإرجاع أو استبدال العناصر المؤهلة.
                                        </>
                                    ) : (
                                        <>
                                            This order was delivered on{' '}
                                            <span className="font-medium text-foreground">
                                                {order.delivered_at ? new Date(order.delivered_at).toLocaleDateString() : 'recent date'}
                                            </span>
                                            . You are covered under our 30-day guarantee to return or exchange eligible items.
                                        </>
                                    )}
                                </p>
                            </div>
                        </div>

                        <Button asChild size="default" className="rounded-full gap-2 shadow-xs shrink-0 bg-primary text-primary-foreground font-semibold hover:bg-primary/90">
                            <Link href={`/orders/${order.order_number}/return`}>
                                <RotateCcw className="size-4" />
                                <span>{t('returns.request_return')}</span>
                            </Link>
                        </Button>
                    </div>
                )}

                {/* Return Window Closed Notice */}
                {isFullyDelivered && !order.is_eligible_for_return && (
                    <div className="my-6 rounded-2xl border border-border/70 bg-muted/30 p-4 text-xs text-muted-foreground flex items-center gap-2.5">
                        <RotateCcw className="size-4 text-muted-foreground/60 shrink-0" />
                        <span>
                            {isRtl
                                ? `انتهت فترة الإرجاع الممتدة لـ 30 يوماً لهذا الطلب. تم التسليم في ${order.delivered_at ? new Date(order.delivered_at).toLocaleDateString('ar-EG') : 'غير محدد'}.`
                                : `The 30-day return window for this order has expired. Delivered on ${order.delivered_at ? new Date(order.delivered_at).toLocaleDateString() : 'N/A'}.`}
                        </span>
                    </div>
                )}

                {/* Active or Past Return Requests Section for this Order */}
                {order.return_requests && order.return_requests.length > 0 && (
                    <div className="my-6 rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-xs space-y-3">
                        <div className="flex items-center justify-between pb-3 border-b border-border/60">
                            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                                <RotateCcw className="size-4 text-primary" />
                                <span>
                                    {isRtl
                                        ? `طلبات الإرجاع لهذا الطلب (${order.return_requests.length})`
                                        : `Return Requests for This Order (${order.return_requests.length})`}
                                </span>
                            </h3>
                            <Button variant="ghost" size="sm" asChild className="h-7 text-xs text-primary gap-1">
                                <Link href="/returns">
                                    <span>{isRtl ? 'جميع الإرجاعات' : 'All Returns'}</span>
                                    <ArrowIcon className="size-3" />
                                </Link>
                            </Button>
                        </div>

                        <div className="divide-y divide-border/60">
                            {order.return_requests.map((ret) => (
                                <div key={ret.id} className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div className="text-start">
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono font-bold text-xs text-foreground" dir="ltr">
                                                {ret.return_number}
                                            </span>
                                            <Badge variant="outline" className="text-[10px] uppercase font-bold px-2 py-0.5">
                                                {translateStatus(ret.status, isRtl)}
                                            </Badge>
                                        </div>
                                        <div className="text-xs text-muted-foreground mt-1">
                                            {isRtl ? 'المبلغ المسترد: ' : 'Refund: '}
                                            <span className="font-bold text-foreground">{format(ret.refund_amount)}</span>
                                            {ret.reason && <span className="capitalize"> • {translateReturnReason(ret.reason, isRtl)}</span>}
                                        </div>
                                    </div>

                                    <Button variant="outline" size="sm" asChild className="rounded-full text-xs gap-1.5 h-8">
                                        <Link href={`/returns/${ret.return_number}`}>
                                            <Package className="size-3.5" />
                                            <span>{isRtl ? 'تتبع الإرجاع' : 'Track Return'}</span>
                                            <ArrowIcon className="size-3" />
                                        </Link>
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* 2-Column Details Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left 2 Cols: Order Items */}
                    <div className="lg:col-span-2 space-y-4">
                        <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs">
                            <h2 className="text-base font-bold text-foreground mb-4 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Package className="size-5 text-primary" />
                                    <span>{t('orders.items')} ({items.length})</span>
                                </div>
                                {isFullyDelivered && (
                                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                                        {isRtl ? 'تم تسليم جميع العناصر' : 'All Items Delivered'}
                                    </span>
                                )}
                            </h2>

                            <div className="divide-y divide-border/60">
                                {items.map((item) => {
                                    const productName = resolveBilingual(item.product_name, 'Product');
                                    const storeName = item.store ? resolveBilingual(item.store.name, 'Store') : null;

                                    // Reliable thumbnail resolution: direct thumbnail or primary image or first image
                                    const thumb =
                                        item.product?.thumbnail ||
                                        item.product?.images?.find(i => i.is_primary)?.image_path ||
                                        item.product?.images?.[0]?.image_path;

                                    const productHref = item.product?.slug
                                        ? `/products/${item.product.slug}`
                                        : item.product_id
                                            ? `/products/${item.product_id}`
                                            : null;

                                    return (
                                        <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex items-start gap-4">
                                            {productHref ? (
                                                <Link
                                                    href={productHref}
                                                    className="size-16 sm:size-20 rounded-xl border border-border/70 bg-muted/30 overflow-hidden shrink-0 flex items-center justify-center hover:opacity-80 transition-opacity"
                                                >
                                                    {thumb ? (
                                                        <img
                                                            src={thumb}
                                                            alt={productName}
                                                            className="size-full object-cover"
                                                        />
                                                    ) : (
                                                        <Package className="size-7 text-muted-foreground/60" />
                                                    )}
                                                </Link>
                                            ) : (
                                                <div className="size-16 sm:size-20 rounded-xl border border-border/70 bg-muted/30 overflow-hidden shrink-0 flex items-center justify-center">
                                                    {thumb ? (
                                                        <img
                                                            src={thumb}
                                                            alt={productName}
                                                            className="size-full object-cover"
                                                        />
                                                    ) : (
                                                        <Package className="size-7 text-muted-foreground/60" />
                                                    )}
                                                </div>
                                            )}

                                            <div className="flex-1 min-w-0 text-start">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    {productHref ? (
                                                        <Link
                                                            href={productHref}
                                                            className="font-bold text-foreground hover:text-primary transition-colors text-sm line-clamp-1"
                                                        >
                                                            {productName}
                                                        </Link>
                                                    ) : (
                                                        <span className="font-bold text-foreground text-sm line-clamp-1">
                                                            {productName}
                                                        </span>
                                                    )}
                                                    {itemStatusBadge(item.fulfillment_status)}
                                                </div>

                                                {storeName && (
                                                    <div className="mt-1 flex items-center gap-2 flex-wrap text-xs text-muted-foreground">
                                                        <div className="flex items-center gap-1.5">
                                                            <StoreIcon className="size-3 text-muted-foreground/80" />
                                                            <span>{storeName}</span>
                                                        </div>
                                                        {item.store_id && (
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                asChild
                                                                className="h-6 px-2 text-[10px] rounded-lg font-bold text-primary border-primary/25 hover:bg-primary/10 gap-1"
                                                            >
                                                                <Link
                                                                    href={`/stores/${item.store_id}/chat`}
                                                                    method="post"
                                                                    data={{
                                                                        order_id: order.id,
                                                                        subject: isRtl ? `استفسار حول الطلب #${order.order_number}` : `Inquiry on Order #${order.order_number}`,
                                                                        message: isRtl
                                                                            ? `مرحباً، لدي استفسار بخصوص طلبي #${order.order_number} (${resolveBilingual(item.product_name)}).`
                                                                            : `Hello, I have an inquiry regarding my order #${order.order_number} (${resolveBilingual(item.product_name)}).`,
                                                                    }}
                                                                    as="button"
                                                                >
                                                                    <MessageSquare className="size-2.5" />
                                                                    <span>{isRtl ? 'محادثة المتجر' : 'Chat with Vendor'}</span>
                                                                </Link>
                                                            </Button>
                                                        )}
                                                    </div>
                                                )}

                                                <div className="mt-2 text-xs text-muted-foreground">
                                                    <span>{format(item.price)} × {item.quantity}</span>
                                                </div>
                                            </div>

                                            <div className="text-end font-bold text-foreground text-sm">
                                                {format(Number(item.price) * item.quantity)}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Customer Notes */}
                        {order.notes && (
                            <div className="rounded-2xl border border-border/80 bg-card p-5 text-xs text-muted-foreground text-start">
                                <span className="font-bold text-foreground block mb-1">
                                    {isRtl ? 'ملاحظات الطلب:' : 'Order Notes:'}
                                </span>
                                {order.notes}
                            </div>
                        )}
                    </div>

                    {/* Right 1 Col: Summary & Address */}
                    <div className="space-y-6">
                        {/* Financial Breakdown */}
                        <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-3.5">
                            <h2 className="text-base font-bold text-foreground pb-2 border-b border-border/60 text-start">
                                {t('orders.order_details')}
                            </h2>

                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>{t('orders.subtotal')}</span>
                                <span className="font-semibold text-foreground">{format(order.subtotal)}</span>
                            </div>

                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>{t('orders.shipping')}</span>
                                <span className="font-semibold text-foreground">
                                    {Number(order.shipping_fee) === 0 ? (isRtl ? 'مجاناً' : 'Free') : format(order.shipping_fee)}
                                </span>
                            </div>

                            {Number(order.discount) > 0 && (
                                <div className="flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                                    <span>{t('orders.discount')}</span>
                                    <span>-{format(order.discount)}</span>
                                </div>
                            )}

                            {Number(order.tax) > 0 && (
                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                    <span>{t('orders.tax')}</span>
                                    <span className="font-semibold text-foreground">{format(order.tax)}</span>
                                </div>
                            )}

                            <div className="pt-3 border-t border-border/60 flex items-center justify-between font-extrabold text-base text-foreground">
                                <span>{t('orders.total')}</span>
                                <span className="text-primary">{format(order.total)}</span>
                            </div>
                        </div>

                        {/* Shipping Address */}
                        <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs text-start">
                            <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                                <MapPin className="size-4 text-primary" />
                                <span>{t('orders.shipping_address')}</span>
                            </h3>

                            <div className="text-xs text-muted-foreground space-y-1">
                                <p className="font-bold text-foreground">{shipping.full_name || (isRtl ? 'العميل' : 'Customer')}</p>
                                <p>{shipping.phone}</p>
                                <p>{shipping.street_address}</p>
                                <p>
                                    {[shipping.district, shipping.city, shipping.country]
                                        .filter(Boolean)
                                        .join(', ')}
                                </p>
                                {shipping.postal_code && <p className="font-mono">{shipping.postal_code}</p>}
                            </div>
                        </div>

                        {/* Payment Info */}
                        <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs text-start">
                            <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                                <CreditCard className="size-4 text-primary" />
                                <span>{t('orders.payment_info')}</span>
                            </h3>

                            <div className="flex items-center justify-between text-xs">
                                <span className="text-muted-foreground">{t('orders.payment_method')}:</span>
                                <span className="font-semibold text-foreground capitalize">
                                    {translatePaymentMethod(order.payment_method, isRtl) || (isRtl ? 'الدفع عند الاستلام' : 'Cash On Delivery')}
                                </span>
                            </div>

                            <div className="mt-2 flex items-center justify-between text-xs">
                                <span className="text-muted-foreground">{t('orders.payment_status')}:</span>
                                <span className="font-semibold text-foreground capitalize">
                                    {order.payment_status === 'paid' ? (isRtl ? 'مدفوع' : 'paid') : order.payment_status === 'refunded' ? (isRtl ? 'مسترجع' : 'refunded') : (isRtl ? 'غير مدفوع' : 'unpaid')}
                                </span>
                            </div>

                            {order.payment_status === 'unpaid' && !isTerminatedOrder && (
                                <div className="mt-4 pt-3 border-t border-border/60">
                                    <Button
                                        type="button"
                                        disabled={isPayingStripe}
                                        onClick={() => {
                                            if (isPayingStripe) return;
                                            setIsPayingStripe(true);
                                            router.post(`/orders/${order.order_number}/pay`, {}, {
                                                onError: () => toast.error(isRtl ? 'تعذّر بدء الدفع عبر Stripe.' : 'Failed to initiate Stripe payment.'),
                                                onFinish: () => setIsPayingStripe(false),
                                            });
                                        }}
                                        size="sm"
                                        className="w-full rounded-xl text-xs font-bold gap-1.5 shadow-sm bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
                                    >
                                        <Lock className="size-3.5" />
                                        <span>{isPayingStripe ? (isRtl ? 'جاري التحويل...' : 'Redirecting...') : `${isRtl ? 'دفع الآن عبر Stripe' : 'Pay Now via Stripe'} (${format(order.total)})`}</span>
                                    </Button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Interactive Track Order Dialog */}
            <Dialog open={trackingModalOpen} onOpenChange={setTrackingModalOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-base font-bold text-start">
                            <Truck className="size-5 text-primary" />
                            <span>{isRtl ? 'تتبع الطلب المباشر' : 'Live Order Tracking'}</span>
                        </DialogTitle>
                        <DialogDescription className="text-xs text-start">
                            {isRtl
                                ? `تفاصيل التتبع وحالة شركة الشحن للطلب #${order.order_number}`
                                : `Tracking details and courier status for Order #${order.order_number}`}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-2">
                        {/* Carrier & Tracking Bar */}
                        <div className="rounded-xl border border-border/70 bg-muted/30 p-4 space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="text-xs text-muted-foreground">
                                    {isRtl ? 'شركة الشحن' : 'Shipping Courier'}
                                </span>
                                <span className="text-xs font-bold text-foreground">
                                    {hasTracking && shippingCarrier
                                        ? shippingCarrier
                                        : (isRtl ? 'في انتظار تعيين شركة الشحن' : 'Awaiting Courier Assignment')}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-xs text-muted-foreground">
                                    {isRtl ? 'رمز التتبع' : 'Tracking Code'}
                                </span>
                                <div className="flex items-center gap-2">
                                    {hasTracking && trackingNumber ? (
                                        <>
                                            <span className="font-mono text-xs font-bold text-foreground" dir="ltr">{trackingNumber}</span>
                                            <button
                                                type="button"
                                                onClick={handleCopyTracking}
                                                className="text-primary hover:text-primary/80 transition-colors cursor-pointer"
                                                title={isRtl ? 'نسخ رمز التتبع' : 'Copy tracking code'}
                                            >
                                                {copiedTracking ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                                            </button>
                                        </>
                                    ) : (
                                        <span className="text-xs text-muted-foreground italic">
                                            {isRtl ? 'سيتم تعيينه فور قيام المتجر بإرسال الطرد' : 'Will be assigned once vendor dispatches parcel'}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="flex items-center justify-between pt-1 border-t border-border/60 text-xs">
                                <span className="text-muted-foreground">{isRtl ? 'الحالة الحالية' : 'Current Status'}</span>
                                <span className="font-bold text-primary capitalize">
                                    {isFullyDelivered ? translateStatus('delivered', isRtl) : translateStatus(order.status, isRtl)}
                                </span>
                            </div>
                        </div>

                        {/* Chronological Milestones Timeline */}
                        <div className="space-y-3 pt-2">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground text-start">
                                {isRtl ? 'رحلة التوصيل' : 'Delivery Journey'}
                            </h4>
                            <div className="space-y-4">
                                {milestones.map((m, idx) => (
                                    <div key={idx} className="flex items-start gap-3 relative">
                                        {idx !== milestones.length - 1 && (
                                            <div
                                                className={`absolute start-3.5 top-7 bottom-0 w-0.5 -ms-px ${
                                                    m.completed ? 'bg-primary' : 'bg-border'
                                                }`}
                                            />
                                        )}
                                        <div
                                            className={`size-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                                                m.completed
                                                    ? 'bg-primary text-primary-foreground shadow-xs'
                                                    : 'bg-muted text-muted-foreground'
                                            }`}
                                        >
                                            {m.completed ? <Check className="size-3.5" /> : idx + 1}
                                        </div>
                                        <div className="flex-1 min-w-0 text-start">
                                            <div className="flex items-center justify-between gap-2">
                                                <h5 className={`text-xs font-bold ${m.completed ? 'text-foreground' : 'text-muted-foreground'}`}>
                                                    {m.title}
                                                </h5>
                                                {m.date && (
                                                    <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                                                        {m.date}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-[11px] text-muted-foreground mt-0.5">
                                                {m.description}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Delivery Address summary */}
                        <div className="rounded-xl border border-border/60 p-3 text-xs text-muted-foreground bg-card text-start">
                            <span className="font-semibold text-foreground block mb-0.5">
                                {isRtl ? 'عنوان الوجهة:' : 'Destination Address:'}
                            </span>
                            <span>{shipping.street_address}, {[shipping.city, shipping.country].filter(Boolean).join(', ')}</span>
                        </div>
                    </div>

                    <DialogFooter className="gap-2">
                        {hasTracking && trackingNumber && (
                            <Button
                                size="sm"
                                asChild
                                className="rounded-full text-xs gap-1.5"
                            >
                                <Link href={`/track/${encodeURIComponent(trackingNumber)}`}>
                                    <Truck className="size-3.5" />
                                    <span>{isRtl ? 'صفحة تتبع الشحنة الكاملة' : 'Full Tracking Page'}</span>
                                </Link>
                            </Button>
                        )}
                        <Button
                            variant="outline"
                            onClick={() => setTrackingModalOpen(false)}
                            className="rounded-full text-xs cursor-pointer"
                        >
                            {isRtl ? 'إغلاق' : 'Close'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* File Dispute Modal */}
            <Dialog open={disputeModalOpen} onOpenChange={setDisputeModalOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-start">
                            <ShieldAlert className="size-5 text-amber-500" />
                            <span>{isRtl ? 'تقديم نزاع / مطالبة بالطلب' : 'File Order Dispute / Claim'}</span>
                        </DialogTitle>
                        <DialogDescription className="text-xs text-start">
                            {isRtl
                                ? `إرسال مطالبة رسمية بخصوص الطلب #${order.order_number}. ستتاح للمتجر فرصة الحل قبل وساطة الإدارة.`
                                : `Submit a formal claim for Order #${order.order_number}. The merchant will be given an opportunity to resolve before administrative mediation.`}
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (!disputeDesc.trim() || isSubmittingDispute) return;

                            setIsSubmittingDispute(true);
                            router.post(
                                `/orders/${order.id}/disputes`,
                                {
                                    store_id: disputeStoreId || (order.items?.[0]?.store_id),
                                    reason: disputeReason,
                                    description: disputeDesc,
                                },
                                {
                                    preserveScroll: true,
                                    onSuccess: (p: any) => {
                                        if (!p?.props?.flash?.error) {
                                            setDisputeModalOpen(false);
                                            setDisputeDesc('');
                                            toast.success(isRtl ? 'تم تسجيل النزاع بنجاح.' : 'Dispute logged successfully.');
                                        }
                                    },
                                    onError: () => toast.error(isRtl ? 'فشل تسجيل النزاع.' : 'Failed to log dispute.'),
                                    onFinish: () => setIsSubmittingDispute(false),
                                }
                            );
                        }}
                        className="space-y-4 pt-2"
                    >
                        <div className="space-y-1.5 text-start">
                            <Label className="text-xs">{isRtl ? 'سبب المطالبة' : 'Claim Reason'}</Label>
                            <select
                                value={disputeReason}
                                onChange={(e) => setDisputeReason(e.target.value)}
                                className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-xs"
                            >
                                <option value="Item Damaged or Defective">
                                    {isRtl ? 'المنتج تالف أو به عيب مصنعي' : 'Item Damaged or Defective'}
                                </option>
                                <option value="Item Not Received / Delayed">
                                    {isRtl ? 'لم يتم استلام المنتج / تأخر التسليم' : 'Item Not Received / Delayed'}
                                </option>
                                <option value="Significantly Not as Described">
                                    {isRtl ? 'المنتج يختلف جوهرياً عن الوصف' : 'Significantly Not as Described'}
                                </option>
                                <option value="Missing Parts or Accessories">
                                    {isRtl ? 'ملحقات أو أجزاء مفقودة' : 'Missing Parts or Accessories'}
                                </option>
                                <option value="Other Fulfillment Issue">
                                    {isRtl ? 'مشكلة تنفيذية أخرى' : 'Other Fulfillment Issue'}
                                </option>
                            </select>
                        </div>

                        {uniqueDisputeStores.length > 1 && (
                            <div className="space-y-1.5 text-start">
                                <Label className="text-xs">{isRtl ? 'متجر البائع' : 'Merchant Storefront'}</Label>
                                <select
                                    value={disputeStoreId}
                                    onChange={(e) => setDisputeStoreId(e.target.value)}
                                    className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-xs"
                                >
                                    {uniqueDisputeStores.map((item) => (
                                        <option key={item.store_id} value={item.store_id}>
                                            {item.store ? resolveBilingual(item.store.name) : `Store #${item.store_id}`}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div className="space-y-1.5 text-start">
                            <Label htmlFor="disp_desc" className="text-xs">
                                {isRtl ? 'بيان بالواقعة والحل المطلوب' : 'Statement of Fact & Requested Resolution'}
                            </Label>
                            <Textarea
                                id="disp_desc"
                                rows={4}
                                placeholder={isRtl ? 'صف ما حدث، حالة الطرد، وما هو الحل الذي ترغب به...' : 'Describe what occurred, package condition, and what resolution you require...'}
                                value={disputeDesc}
                                onChange={(e) => setDisputeDesc(e.target.value)}
                                required
                                className="text-xs"
                            />
                        </div>

                        <DialogFooter className="gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                disabled={isSubmittingDispute}
                                onClick={() => setDisputeModalOpen(false)}
                                className="cursor-pointer"
                            >
                                {isRtl ? 'إلغاء' : 'Cancel'}
                            </Button>
                            <Button
                                type="submit"
                                disabled={isSubmittingDispute || !disputeDesc.trim()}
                                className="font-bold cursor-pointer"
                            >
                                {isSubmittingDispute
                                    ? (isRtl ? 'جاري الإرسال...' : 'Submitting...')
                                    : (isRtl ? 'إرسال المطالبة' : 'Submit Claim')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </StorefrontLayout>
    );
}
