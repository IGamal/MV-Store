import { useEffect, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { translateResolution, translateReturnReason } from '@/lib/labels';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import {
    RotateCcw,
    ChevronRight,
    ChevronLeft,
    Clock,
    CheckCircle2,
    Truck,
    AlertCircle,
    Printer,
    HelpCircle,
    Store as StoreIcon,
    Package,
    ShieldCheck,
    MapPin,
    ArrowLeft,
    ArrowRight,
    PackageCheck,
    XCircle,
    Calendar,
    Send,
} from 'lucide-react';

interface ReturnItemData {
    id: number;
    quantity: number;
    price: string | number;
    subtotal: string | number;
    condition: string;
    reason_details?: string | null;
    order_item?: {
        product?: {
            id: number;
            name: Record<string, string>;
            slug: string;
            thumbnail?: string | null;
            sku?: string;
        };
    };
}

interface ReturnDetailsProps {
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
        proof_images?: string[] | null;
        requested_at?: string | null;
        reviewed_at?: string | null;
        shipped_at?: string | null;
        received_at?: string | null;
        completed_at?: string | null;
        created_at: string;
        order: {
            id: number;
            order_number: string;
            status: string;
            currency: string;
            total: string | number;
            created_at: string;
            delivered_at?: string | null;
            shipping_address?: any;
        };
        store?: {
            id: number;
            name: Record<string, string>;
            slug: string;
            logo?: string | null;
            email?: string | null;
            phone?: string | null;
            address?: string | null;
        };
        items: ReturnItemData[];
    };
}

export default function CustomerReturnShow({ returnRequest }: ReturnDetailsProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();
    const ArrowIcon = isRtl ? ChevronLeft : ChevronRight;
    const BackIcon = isRtl ? ArrowRight : ArrowLeft;

    const [carrier, setCarrier] = useState(returnRequest.shipping_carrier || 'DHL Express');
    const [trackingNumber, setTrackingNumber] = useState(returnRequest.tracking_number || '');
    const [isSubmittingTracking, setIsSubmittingTracking] = useState(false);
    const [showSlipModal, setShowSlipModal] = useState(false);
    const [cancelModalOpen, setCancelModalOpen] = useState(false);
    const [isCancelling, setIsCancelling] = useState(false);

    useEffect(() => {
        setCarrier(returnRequest.shipping_carrier || 'DHL Express');
        setTrackingNumber(returnRequest.tracking_number || '');
        setShowSlipModal(false);
        setCancelModalOpen(false);
    }, [returnRequest.id, returnRequest.shipping_carrier, returnRequest.tracking_number]);

    const steps = [
        { key: 'pending', label: isRtl ? 'تم الطلب' : 'Requested', icon: Clock },
        { key: 'approved', label: isRtl ? 'معتمد' : 'Approved', icon: ShieldCheck },
        { key: 'in_transit', label: isRtl ? 'في الطريق' : 'In Transit', icon: Truck },
        { key: 'received', label: isRtl ? 'تم الاستلام' : 'Received', icon: PackageCheck },
        { key: 'completed', label: isRtl ? 'تم رد المبلغ' : 'Refunded', icon: CheckCircle2 },
    ];

    const currentStepIndex =
        returnRequest.status === 'completed'
            ? 4
            : returnRequest.status === 'received'
            ? 3
            : returnRequest.status === 'in_transit'
            ? 2
            : returnRequest.status === 'approved'
            ? 1
            : returnRequest.status === 'pending'
            ? 0
            : -1;

    const getStatusBadge = (status: ReturnDetailsProps['returnRequest']['status']) => {
        switch (status) {
            case 'completed':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                        <CheckCircle2 className="size-3.5" />
                        <span>{isRtl ? 'مكتمل ومسترد' : 'Completed & Refunded'}</span>
                    </Badge>
                );
            case 'approved':
                return (
                    <Badge variant="outline" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                        <ShieldCheck className="size-3.5" />
                        <span>{isRtl ? 'معتمد - في انتظار الشحن' : 'Approved - Awaiting Shipment'}</span>
                    </Badge>
                );
            case 'in_transit':
                return (
                    <Badge variant="outline" className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                        <Truck className="size-3.5" />
                        <span>{isRtl ? 'الطرد في الطريق' : 'Package In Transit'}</span>
                    </Badge>
                );
            case 'received':
                return (
                    <Badge variant="outline" className="bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                        <PackageCheck className="size-3.5" />
                        <span>{isRtl ? 'تم الاستلام والفحص' : 'Received & Inspected'}</span>
                    </Badge>
                );
            case 'rejected':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                        <XCircle className="size-3.5" />
                        <span>{isRtl ? 'مرفوض' : 'Rejected'}</span>
                    </Badge>
                );
            case 'cancelled':
                return (
                    <Badge variant="outline" className="bg-muted text-muted-foreground border-border/80 gap-1.5 px-3 py-1 text-xs font-bold">
                        <XCircle className="size-3.5" />
                        <span>{isRtl ? 'ملغي' : 'Cancelled'}</span>
                    </Badge>
                );
            default:
                return (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                        <Clock className="size-3.5" />
                        <span>{isRtl ? 'قيد مراجعة المتجر' : 'Pending Merchant Review'}</span>
                    </Badge>
                );
        }
    };

    const handleTrackingSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!trackingNumber.trim()) {
            toast.error(isRtl ? 'يرجى إدخال رقم تتبع صالح.' : 'Please enter a valid tracking number.');
            return;
        }

        setIsSubmittingTracking(true);
        router.post(
            `/returns/${returnRequest.return_number}/track`,
            {
                shipping_carrier: carrier,
                tracking_number: trackingNumber,
            },
            {
                preserveScroll: true,
                onError: (errors) => {
                    toast.error((Object.values(errors)[0] as string) || (isRtl ? 'تعذّر حفظ بيانات التتبع.' : 'Failed to save tracking details.'));
                },
                onFinish: () => setIsSubmittingTracking(false),
            }
        );
    };

    const handleCancel = () => {
        setCancelModalOpen(true);
    };

    const confirmCancel = () => {
        if (isCancelling) return;
        setIsCancelling(true);
        router.post(`/returns/${returnRequest.return_number}/cancel`, {}, {
            preserveScroll: true,
            onSuccess: () => setCancelModalOpen(false),
            onError: () => toast.error(isRtl ? 'تعذّر إلغاء طلب الإرجاع.' : 'Failed to cancel return request.'),
            onFinish: () => setIsCancelling(false),
        });
    };

    const storeName = returnRequest.store ? resolveBilingual(returnRequest.store.name, 'Merchant Store') : 'Merchant';
    const storeAddress = returnRequest.store?.address || 'MV-Store Central Returns Depot, Hub 4, Riyadh, Saudi Arabia';

    return (
        <StorefrontLayout>
            <Head title={`Return ${returnRequest.return_number} | MV-Store`} />

            {/* Breadcrumb Navigation */}
            <nav className="bg-muted/30 border-b border-border/60 py-3.5 text-xs">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center gap-2 text-muted-foreground">
                    <Link href="/" className="hover:text-foreground transition-colors font-medium">
                        {t('nav.home')}
                    </Link>
                    <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                    <Link href="/returns" className="hover:text-foreground transition-colors font-medium">
                        {t('returns.title')}
                    </Link>
                    <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                    <span className="font-semibold text-foreground font-mono">{returnRequest.return_number}</span>
                </div>
            </nav>

            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
                {/* Back button & Page title */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-border/60">
                    <div>
                        <Button variant="ghost" size="sm" asChild className="mb-2 -ms-2 rounded-full gap-1.5 text-xs text-muted-foreground hover:text-foreground">
                            <Link href="/returns">
                                <BackIcon className="size-3.5" />
                                <span>{t('returns.back_to_returns')}</span>
                            </Link>
                        </Button>
                        <div className="flex items-center gap-3 flex-wrap">
                            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground font-mono">
                                {returnRequest.return_number}
                            </h1>
                            {getStatusBadge(returnRequest.status)}
                        </div>
                        {returnRequest.order?.order_number && (
                            <p className="mt-1 text-xs text-muted-foreground">
                                {isRtl ? 'مرتبط بالطلب ' : 'Associated with Order '}
                                <Link
                                    href={`/orders/${returnRequest.order.order_number}`}
                                    className="font-mono font-semibold text-foreground hover:text-primary transition-colors underline"
                                >
                                    #{returnRequest.order.order_number}
                                </Link>{' '}
                                {isRtl ? ' • قُدم بتاريخ ' : ' • Requested on '}
                                {new Date(returnRequest.requested_at || returnRequest.created_at).toLocaleDateString(isRtl ? 'ar-EG' : undefined)}
                            </p>
                        )}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setShowSlipModal(true)}
                            className="rounded-full gap-1.5 text-xs cursor-pointer"
                        >
                            <Printer className="size-3.5" />
                            <span>{t('returns.print_slip')}</span>
                        </Button>

                        {returnRequest.status === 'pending' && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleCancel}
                                className="rounded-full gap-1.5 text-xs text-destructive hover:bg-destructive/10 border-destructive/30 cursor-pointer"
                            >
                                <XCircle className="size-3.5" />
                                <span>{t('returns.cancel_request')}</span>
                            </Button>
                        )}

                        <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="rounded-full gap-1.5 text-xs text-primary border-primary/30"
                        >
                            <Link href="/help">
                                <HelpCircle className="size-3.5" />
                                <span>{isRtl ? 'تحتاج مساعدة؟' : 'Need Help?'}</span>
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Progress Stepper (if not rejected / cancelled) */}
                {returnRequest.status !== 'cancelled' && returnRequest.status !== 'rejected' ? (
                    <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-2xs">
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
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
                    <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-4 text-xs sm:text-sm text-red-600 dark:text-red-400 flex items-center gap-3">
                        <AlertCircle className="size-5 shrink-0" />
                        <span>
                            {isRtl
                                ? `تم ${returnRequest.status === 'cancelled' ? 'إلغاء' : 'رفض'} طلب الإرجاع هذا.`
                                : `This return request has been ${returnRequest.status}.`}
                            {returnRequest.vendor_notes && ` ${isRtl ? 'سبب المتجر: ' : 'Merchant reason: '}"${returnRequest.vendor_notes}"`}
                        </span>
                    </div>
                )}

                {/* Shipping Instructions & Tracking Form (When Approved) */}
                {returnRequest.status === 'approved' && (
                    <div className="rounded-2xl border border-blue-500/30 bg-blue-500/5 p-6 shadow-xs space-y-4 text-start">
                        <div className="flex items-start gap-3.5">
                            <div className="size-10 rounded-xl bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                                <Truck className="size-5" />
                            </div>
                            <div className="space-y-1">
                                <h3 className="font-bold text-foreground text-sm sm:text-base">
                                    {isRtl ? 'تمت الموافقة على الإرجاع! الخطوات التالية لإعادة منتجك' : 'Return Approved! Next Steps to Return Your Item'}
                                </h3>
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                    {isRtl
                                        ? `تمت الموافقة على طلب إرجاعك من قِبل ${storeName}. يُرجى تغليف المنتج جيداً وإرفاق قسيمة الإرجاع وإرساله عبر شركة الشحن إلى العنوان أدناه.`
                                        : `Your return has been approved by ${storeName}. Please pack the item securely, attach the return slip, and dispatch via your preferred courier to the address below.`}
                                </p>
                            </div>
                        </div>

                        {/* Return Address Card */}
                        <div className="rounded-xl border border-border/80 bg-background/80 p-4 space-y-1 text-xs">
                            <div className="font-bold text-foreground flex items-center gap-1.5">
                                <MapPin className="size-3.5 text-primary" />
                                <span>{isRtl ? 'عنوان إعادة الشحن:' : 'Ship Return To:'}</span>
                            </div>
                            <div className="text-muted-foreground ps-5">
                                <div className="font-semibold text-foreground">{storeName} - {isRtl ? 'قسم الإرجاعات' : 'Returns Department'}</div>
                                <div>{storeAddress}</div>
                                {returnRequest.store?.phone && <div>{isRtl ? 'جهة الاتصال: ' : 'Contact: '}{returnRequest.store.phone}</div>}
                            </div>
                        </div>

                        {/* Enter Tracking Form */}
                        <form onSubmit={handleTrackingSubmit} className="pt-2 border-t border-border/60">
                            <h4 className="text-xs font-bold text-foreground mb-2">
                                {isRtl ? 'بمجرد الشحن، أدخل بيانات التتبع الخاصة بك:' : 'Once shipped, enter your return tracking details:'}
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                    <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                                        {isRtl ? 'شركة الشحن' : 'Shipping Carrier'}
                                    </label>
                                    <select
                                        value={carrier}
                                        onChange={(e) => setCarrier(e.target.value)}
                                        className="w-full text-xs rounded-xl border border-border bg-background px-3 py-2"
                                    >
                                        <option value="DHL Express">{isRtl ? 'دي إتش إل إكسبرس (DHL Express)' : 'DHL Express'}</option>
                                        <option value="FedEx">{isRtl ? 'فيديكس (FedEx)' : 'FedEx'}</option>
                                        <option value="Aramex">{isRtl ? 'أرامكس (Aramex)' : 'Aramex'}</option>
                                        <option value="SMSA Express">{isRtl ? 'سمسا إكسبرس (SMSA Express)' : 'SMSA Express'}</option>
                                        <option value="UPS">{isRtl ? 'يو بي إس (UPS)' : 'UPS'}</option>
                                        <option value="National Post">{isRtl ? 'البريد الوطني' : 'National Post'}</option>
                                        <option value="Other">{isRtl ? 'شركة أخرى' : 'Other Carrier'}</option>
                                    </select>
                                </div>
                                <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-end gap-2">
                                    <div className="flex-1 min-w-0">
                                        <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                                            {isRtl ? 'رقم التتبع / بوليصة الشحن' : 'Tracking Number / AWB'}
                                        </label>
                                        <Input
                                            dir="ltr"
                                            placeholder="e.g. 1234567890"
                                            value={trackingNumber}
                                            onChange={(e) => setTrackingNumber(e.target.value)}
                                            className="h-9 text-xs rounded-xl"
                                        />
                                    </div>
                                    <Button
                                        type="submit"
                                        disabled={isSubmittingTracking || !trackingNumber.trim()}
                                        size="sm"
                                        className="h-9 rounded-xl gap-1.5 text-xs font-semibold cursor-pointer shrink-0"
                                    >
                                        <Send className="size-3.5" />
                                        <span>{isSubmittingTracking ? (isRtl ? 'جاري الإرسال...' : 'Submitting...') : (isRtl ? 'إرسال بيانات التتبع' : 'Submit Tracking')}</span>
                                    </Button>
                                </div>
                            </div>
                        </form>
                    </div>
                )}

                {/* Tracking Info Alert (When In Transit) */}
                {returnRequest.status === 'in_transit' && (
                    <div className="rounded-2xl border border-purple-500/30 bg-purple-500/5 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-3">
                            <div className="size-9 rounded-xl bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                                <Truck className="size-4" />
                            </div>
                            <div className="text-start">
                                <span className="font-bold text-foreground">{isRtl ? 'الطرد في الطريق: ' : 'Package In Transit: '}</span>
                                <span className="text-muted-foreground">
                                    {isRtl
                                        ? `تم الشحن عبر ${returnRequest.shipping_carrier} • رقم التتبع #${returnRequest.tracking_number}`
                                        : `Shipped via ${returnRequest.shipping_carrier} • Tracking #${returnRequest.tracking_number}`}
                                </span>
                            </div>
                        </div>
                        <span className="text-[11px] text-muted-foreground font-medium">
                            {isRtl ? 'في انتظار التسليم لمستودع المتجر' : 'Awaiting delivery to merchant warehouse'}
                        </span>
                    </div>
                )}

                {/* Received & Completed Alerts */}
                {returnRequest.status === 'received' && (
                    <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/5 p-5 flex items-center gap-3 text-xs text-cyan-700 dark:text-cyan-300">
                        <PackageCheck className="size-5 shrink-0" />
                        <span>
                            {isRtl
                                ? `تم استلام الطرد في مركز الإرجاع في ${returnRequest.received_at ? new Date(returnRequest.received_at).toLocaleDateString(isRtl ? 'ar-EG' : undefined) : 'مؤخراً'}. جاري فحص المنتج.`
                                : `Package received at return facility on ${returnRequest.received_at ? new Date(returnRequest.received_at).toLocaleDateString() : 'recently'}. Item inspection is underway.`}
                        </span>
                    </div>
                )}

                {returnRequest.status === 'completed' && (
                    <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5 flex items-center gap-3 text-xs text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="size-5 shrink-0" />
                        <span>
                            {isRtl
                                ? `تم اكتمال الإرجاع وتم رد مبلغ ${format(returnRequest.refund_amount)} إلى حسابك.`
                                : `Return completed and refund of ${format(returnRequest.refund_amount)} was issued to your account.`}
                        </span>
                    </div>
                )}

                {/* 2-Column Details Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-start">
                    {/* Left 2 Columns: Returned Items & Notes */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs">
                            <h2 className="text-base font-bold text-foreground mb-4 flex items-center gap-2">
                                <Package className="size-5 text-primary" />
                                <span>{isRtl ? `العناصر المرتجعة (${returnRequest.items.length})` : `Returned Items (${returnRequest.items.length})`}</span>
                            </h2>

                            <div className="divide-y divide-border/60">
                                {returnRequest.items.map((item) => {
                                    const productName = item.order_item?.product?.name
                                        ? resolveBilingual(item.order_item.product.name, 'Product')
                                        : (isRtl ? 'المنتج' : 'Product');
                                    const thumb =
                                        item.order_item?.product?.thumbnail ||
                                        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&auto=format&fit=crop';

                                    return (
                                        <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex items-start gap-4">
                                            <div className="size-16 rounded-xl border border-border/70 bg-muted/30 overflow-hidden shrink-0">
                                                <img src={thumb} alt={productName} className="size-full object-cover" />
                                            </div>

                                            <div className="flex-1 min-w-0">
                                                <div className="font-bold text-foreground text-sm line-clamp-1">
                                                    {productName}
                                                </div>
                                                <div className="text-xs text-muted-foreground mt-1 flex items-center gap-2 flex-wrap">
                                                    <span>
                                                        {isRtl ? 'الحالة: ' : 'Condition: '}
                                                        <span className="font-medium text-foreground capitalize">
                                                            {item.condition === 'unopened'
                                                                ? (isRtl ? 'مغلق / لم يُفتح' : 'Unopened / Sealed')
                                                                : item.condition === 'opened_like_new'
                                                                ? (isRtl ? 'مفتوح كالجديد' : 'Opened (Like New)')
                                                                : item.condition === 'damaged'
                                                                ? (isRtl ? 'تالف / معيب' : 'Damaged / Defective')
                                                                : item.condition.replace(/_/g, ' ')}
                                                        </span>
                                                    </span>
                                                    <span>•</span>
                                                    <span>{isRtl ? 'الكمية المرتجعة: ' : 'Quantity returned: '}<span className="font-bold text-foreground">{item.quantity}</span></span>
                                                    <span>•</span>
                                                    <span>{isRtl ? 'سعر الوحدة: ' : 'Unit: '}{format(item.price)}</span>
                                                </div>
                                            </div>

                                            <div className="text-end font-bold text-sm text-foreground">
                                                {format(item.subtotal)}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Customer Explanation & Notes */}
                        <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
                            <h3 className="text-sm font-bold text-foreground">{isRtl ? 'تفاصيل الإرجاع' : 'Return Details'}</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                                <div>
                                    <span className="text-muted-foreground">{isRtl ? 'السبب:' : 'Reason:'}</span>
                                    <div className="font-semibold text-foreground capitalize mt-0.5">
                                        {translateReturnReason(returnRequest.reason, isRtl)}
                                    </div>
                                </div>
                                <div>
                                    <span className="text-muted-foreground">{isRtl ? 'الحل المفضل:' : 'Preferred Resolution:'}</span>
                                    <div className="font-semibold text-foreground capitalize mt-0.5">
                                        {translateResolution(returnRequest.preferred_resolution, isRtl)}
                                    </div>
                                </div>
                            </div>

                            {returnRequest.customer_notes && (
                                <div className="pt-3 border-t border-border/60 text-xs">
                                    <span className="text-muted-foreground font-semibold">{isRtl ? 'ملاحظات العميل:' : 'Customer Comments:'}</span>
                                    <p className="mt-1 text-foreground leading-relaxed bg-muted/30 p-3 rounded-xl border border-border/50">
                                        {returnRequest.customer_notes}
                                    </p>
                                </div>
                            )}

                            {returnRequest.vendor_notes && (
                                <div className="pt-3 border-t border-border/60 text-xs">
                                    <span className="text-primary font-semibold">{isRtl ? 'رد المتجر / التعليمات:' : 'Merchant Response / Instructions:'}</span>
                                    <p className="mt-1 text-foreground leading-relaxed bg-primary/5 p-3 rounded-xl border border-primary/20">
                                        {returnRequest.vendor_notes}
                                    </p>
                                </div>
                            )}

                            {/* Proof Photos Gallery */}
                            {returnRequest.proof_images && returnRequest.proof_images.length > 0 && (
                                <div className="pt-3 border-t border-border/60">
                                    <span className="text-xs text-muted-foreground font-semibold block mb-2">
                                        {isRtl ? 'الصور المرفقة:' : 'Attached Photos:'}
                                    </span>
                                    <div className="flex items-center gap-3 flex-wrap">
                                        {returnRequest.proof_images.map((src, i) => (
                                            <a
                                                key={i}
                                                href={src}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="size-20 rounded-xl border border-border overflow-hidden hover:opacity-90 transition-opacity"
                                            >
                                                <img src={src} alt="Proof" className="size-full object-cover" />
                                            </a>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right 1 Column: Summary Card */}
                    <div className="space-y-6">
                        <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
                            <h3 className="font-bold text-foreground text-base pb-3 border-b border-border/60">
                                {isRtl ? 'ملخص الإرجاع' : 'Return Summary'}
                            </h3>

                            <div className="space-y-3 text-xs">
                                <div className="flex justify-between text-muted-foreground">
                                    <span>{isRtl ? 'رقم الإرجاع:' : 'Return Number:'}</span>
                                    <span className="font-mono font-bold text-foreground">{returnRequest.return_number}</span>
                                </div>
                                <div className="flex justify-between text-muted-foreground">
                                    <span>{isRtl ? 'الطلب الأصلي:' : 'Original Order:'}</span>
                                    {returnRequest.order?.order_number ? (
                                        <Link
                                            href={`/orders/${returnRequest.order.order_number}`}
                                            className="font-mono font-bold text-primary underline"
                                        >
                                            #{returnRequest.order.order_number}
                                        </Link>
                                    ) : (
                                        <span>-</span>
                                    )}
                                </div>
                                <div className="flex justify-between text-muted-foreground">
                                    <span>{isRtl ? 'المتجر:' : 'Merchant:'}</span>
                                    <span className="font-semibold text-foreground">{storeName}</span>
                                </div>
                                <div className="flex justify-between text-muted-foreground">
                                    <span>{isRtl ? 'الحل:' : 'Resolution:'}</span>
                                    <span className="font-semibold text-foreground capitalize">
                                        {translateResolution(returnRequest.preferred_resolution, isRtl)}
                                    </span>
                                </div>
                            </div>

                            <div className="pt-4 border-t border-border/60 flex items-center justify-between">
                                <span className="font-bold text-sm text-foreground">
                                    {t('returns.refund_amount')}:
                                </span>
                                <span className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                                    {format(returnRequest.refund_amount)}
                                </span>
                            </div>

                            <div className="pt-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setShowSlipModal(true)}
                                    className="w-full rounded-xl gap-2 text-xs font-semibold cursor-pointer"
                                >
                                    <Printer className="size-3.5" />
                                    <span>{isRtl ? 'معاينة قسيمة الإرجاع' : 'View Return Slip'}</span>
                                </Button>
                            </div>
                        </div>

                        {/* Customer Support Card */}
                        <div className="rounded-2xl border border-border/80 bg-muted/30 p-5 space-y-3 text-xs text-start">
                            <div className="flex items-center gap-2 font-bold text-foreground">
                                <HelpCircle className="size-4 text-primary" />
                                <span>{isRtl ? 'هل لديك أسئلة حول هذا الإرجاع؟' : 'Have Questions About This Return?'}</span>
                            </div>
                            <p className="text-muted-foreground leading-relaxed text-[11px]">
                                {isRtl
                                    ? 'فريق خدمة العملاء متاح لمساعدتك في تتبع الإرجاعات، حل النزاعات، أو تسريع رد الأموال.'
                                    : 'Our customer service team is available 24/7 to help you track returns, resolve disputes, or accelerate refund processing.'}
                            </p>
                            <Button asChild size="sm" variant="secondary" className="w-full text-xs font-semibold rounded-xl cursor-pointer">
                                <Link href="/help">{isRtl ? 'التواصل مع خدمة العملاء' : 'Contact Customer Support'}</Link>
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Cancel Confirmation Modal */}
            <Dialog open={cancelModalOpen} onOpenChange={(open) => !isCancelling && setCancelModalOpen(open)}>
                <DialogContent className="sm:max-w-md print:hidden">
                    <DialogHeader>
                        <DialogTitle>{t('returns.cancel_request')}</DialogTitle>
                        <DialogDescription className="text-xs">
                            {isRtl
                                ? `هل أنت متأكد من رغبتك في إلغاء طلب الإرجاع #${returnRequest.return_number}؟`
                                : `Are you sure you want to cancel return request #${returnRequest.return_number}?`}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button type="button" variant="outline" disabled={isCancelling} onClick={() => setCancelModalOpen(false)} className="cursor-pointer">
                            {t('action.cancel')}
                        </Button>
                        <Button type="button" variant="destructive" disabled={isCancelling} onClick={confirmCancel} className="cursor-pointer font-bold">
                            {isCancelling ? (isRtl ? 'جاري الإلغاء...' : 'Cancelling...') : t('returns.cancel_request')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Printable Return Slip Modal */}
            <Dialog open={showSlipModal} onOpenChange={setShowSlipModal}>
                <DialogContent className="sm:max-w-lg rounded-2xl p-6 space-y-4">
                    <DialogHeader className="pb-3 border-b border-border/60 text-start">
                        <DialogTitle className="font-bold text-foreground text-base">
                            {isRtl ? 'قسيمة شحنة الإرجاع' : 'Return Packing Slip'}
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground font-mono">
                            {returnRequest.return_number}
                        </DialogDescription>
                    </DialogHeader>

                    {/* Barcode & Reference */}
                    <div className="p-4 bg-muted/40 rounded-xl border border-dashed border-border/80 text-center space-y-2">
                        <div className="text-2xl font-mono tracking-widest font-extrabold text-foreground">
                            ||| | | |||| | ||||| || |
                        </div>
                        <div className="font-mono text-xs font-bold text-foreground">
                            {returnRequest.return_number}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                            {isRtl ? 'ضع هذه القسيمة داخل طرد الإرجاع قبل إغلاقه.' : 'Place this slip inside your return package before sealing.'}
                        </div>
                    </div>

                    {/* Return Warehouse Address */}
                    <div className="space-y-1 text-xs text-start">
                        <div className="font-bold text-foreground">{isRtl ? 'وجهة الإرجاع:' : 'Return Destination:'}</div>
                        <div className="p-3 bg-muted/20 rounded-xl border border-border/60 text-muted-foreground">
                            <div className="font-semibold text-foreground">{storeName}</div>
                            <div>{storeAddress}</div>
                        </div>
                    </div>

                    {/* Item list */}
                    <div className="space-y-2 text-xs text-start">
                        <div className="font-bold text-foreground">{isRtl ? 'العناصر الموجودة في هذا الطرد:' : 'Items in this Package:'}</div>
                        <div className="divide-y divide-border/60 border border-border/60 rounded-xl p-3 bg-muted/20">
                            {returnRequest.items.map((i) => (
                                <div key={i.id} className="py-1.5 first:pt-0 last:pb-0 flex justify-between">
                                    <span>
                                        {i.quantity}x {i.order_item?.product?.name ? resolveBilingual(i.order_item.product.name, 'Product') : (isRtl ? 'عنصر' : 'Item')}
                                    </span>
                                    <span className="font-bold">{format(i.subtotal)}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <DialogFooter className="gap-2 pt-2 border-t border-border/60 print:hidden">
                        <Button type="button" variant="outline" size="sm" onClick={() => setShowSlipModal(false)} className="rounded-xl text-xs cursor-pointer">
                            {isRtl ? 'إغلاق' : 'Close'}
                        </Button>
                        <Button type="button" size="sm" onClick={() => window.print()} className="rounded-xl text-xs gap-1.5 font-semibold cursor-pointer">
                            <Printer className="size-3.5" />
                            <span>{isRtl ? 'طباعة القسيمة' : 'Print Slip'}</span>
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </StorefrontLayout>
    );
}
