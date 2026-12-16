import React from 'react';
import { Head, Link, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { toast } from 'sonner';
import { translateCarrierService } from '@/lib/labels';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
    ShoppingCart,
    ArrowLeft,
    ArrowRight,
    User,
    MapPin,
    Package,
    Store as StoreIcon,
    Clock,
    Truck,
    Lock,
    CheckCircle2,
    XCircle,
    ExternalLink,
    RotateCcw,
    DollarSign,
    PackageCheck,
    Loader2,
} from 'lucide-react';

interface OrderShipmentItem {
    id: number;
    carrier: string;
    carrier_service: string;
    tracking_number: string;
    awb_number: string;
    status: string;
    weight_kg: number | string;
    tracking_history?: Array<{
        status: string;
        description: string;
        location?: string;
        timestamp: string;
    }> | null;
    estimated_delivery_at?: string | null;
    shipped_at?: string | null;
    created_at: string;
}

interface VendorOrderShowProps {
    order: {
        id: number;
        order_number: string;
        status: string;
        currency: string;
        created_at: string;
        delivered_at?: string | null;
        user?: {
            id: number;
            name: string;
            email: string;
            phone?: string | null;
        } | null;
        shipping_address?: {
            id?: number;
            full_name?: string;
            phone?: string;
            street?: string;
            street_address?: string;
            address?: string;
            address_line1?: string;
            city?: string;
            state?: string;
            country?: string;
            postal_code?: string;
        } | null;
        items: Array<{
            id: number;
            product_name: { en: string; ar: string } | string;
            price: string | number;
            quantity: number;
            vendor_earning: string | number;
            fulfillment_status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'declined' | 'refunded';
            product?: {
                id: number;
                name: { en: string; ar: string } | string;
                slug: string;
                sku: string;
                price: string | number;
                thumbnail?: string | null;
            } | null;
            store?: {
                id: number;
                name: { en: string; ar: string } | string;
                slug: string;
            } | null;
        }>;
        return_requests?: Array<{
            id: number;
            return_number: string;
            status: string;
            reason: string;
            refund_amount: string | number;
            requested_at?: string;
            created_at: string;
        }>;
    };
    shipments?: OrderShipmentItem[];
}

export default function VendorOrderShow({ order, shipments = [] }: VendorOrderShowProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();
    const [processingItem, setProcessingItem] = React.useState<{ id: number; action: string } | null>(null);
    const [isDeliveringAll, setIsDeliveringAll] = React.useState(false);
    const [isAcceptingAll, setIsAcceptingAll] = React.useState(false);
    const [showShipmentModal, setShowShipmentModal] = React.useState(false);
    const [selectedCarrier, setSelectedCarrier] = React.useState('aramex');
    const [packageWeight, setPackageWeight] = React.useState('1.5');
    const [isGeneratingShipment, setIsGeneratingShipment] = React.useState(false);

    const isOrderAccepted = order.status !== 'pending' && order.items.some(
        (it) => it.fulfillment_status === 'processing' || it.fulfillment_status === 'shipped' || it.fulfillment_status === 'delivered'
    );

    const activeShipment = shipments.find((s) => s.status !== 'cancelled');
    const hasActiveShipment = Boolean(activeShipment);
    const anyBulkOrItemBusy = isAcceptingAll || isDeliveringAll || processingItem !== null;

    const handleCreateShipment = (e: React.FormEvent) => {
        e.preventDefault();
        if (!isOrderAccepted || hasActiveShipment || isGeneratingShipment) return;
        setIsGeneratingShipment(true);
        router.post(`/vendor/orders/${order.order_number}/shipment`, {
            carrier: selectedCarrier,
            weight_kg: parseFloat(packageWeight) || 1.5,
        }, {
            preserveScroll: true,
            onSuccess: (p: any) => {
                if (!p?.props?.flash?.error) {
                    setShowShipmentModal(false);
                }
            },
            onError: (errs) => toast.error((Object.values(errs)[0] as string) || (isRtl ? 'تعذّر إنشاء بوليصة الشحن.' : 'Failed to generate shipment label.')),
            onFinish: () => setIsGeneratingShipment(false),
        });
    };

    const handleSimulateStatus = (shipmentId: number, nextStatus: string) => {
        router.patch(`/vendor/orders/shipments/${shipmentId}/simulate`, {
            status: nextStatus,
        }, {
            preserveScroll: true,
            onError: () => toast.error(isRtl ? 'تعذّر تحديث حالة الشحنة.' : 'Failed to simulate shipment status.'),
        });
    };

    const acceptAllItems = () => {
        if (anyBulkOrItemBusy) return;
        setIsAcceptingAll(true);
        router.patch(`/vendor/orders/${order.id}/accept-all`, {}, {
            preserveScroll: true,
            onError: () => toast.error(isRtl ? 'تعذّر قبول جميع العناصر.' : 'Failed to accept all items.'),
            onFinish: () => setIsAcceptingAll(false),
        });
    };

    const deliverAllItems = () => {
        if (anyBulkOrItemBusy) return;
        setIsDeliveringAll(true);
        router.patch(`/vendor/orders/${order.id}/deliver-all`, {}, {
            preserveScroll: true,
            onError: () => toast.error(isRtl ? 'تعذّر تسليم جميع العناصر.' : 'Failed to deliver all items.'),
            onFinish: () => setIsDeliveringAll(false),
        });
    };

    const updateStatus = (itemId: number, action: 'accept' | 'decline' | 'ship' | 'deliver') => {
        if (anyBulkOrItemBusy) return;
        setProcessingItem({ id: itemId, action });
        router.patch(`/vendor/orders/${itemId}/${action}`, {}, {
            preserveScroll: true,
            onError: () => toast.error(isRtl ? 'تعذّر تحديث حالة العنصر.' : 'Failed to update item status.'),
            onFinish: () => setProcessingItem(null),
        });
    };

    const totalVendorEarnings = order.items.reduce((acc, it) => acc + Number(it.vendor_earning || 0), 0);
    const totalItemsRevenue = order.items.reduce((acc, it) => acc + Number(it.price) * it.quantity, 0);

    const getOrderStatusLabel = (status: string) => {
        if (!isRtl) return status;
        switch (status) {
            case 'pending': return 'قيد الانتظار';
            case 'processing': return 'قيد التجهيز والمعالجة';
            case 'shipped': return 'تم الشحن';
            case 'delivered': return 'تم التسليم';
            case 'completed': return 'مكتمل';
            case 'refunded': return 'مسترجع';
            case 'declined': return 'مرفوض';
            case 'cancelled': return 'ملغي';
            default: return status;
        }
    };

    const getShipmentStatusLabel = (status: string) => {
        if (!isRtl) return status.replace(/_/g, ' ');
        switch (status) {
            case 'label_created': return 'تم إنشاء البوليصة';
            case 'picked_up': return 'تم الاستلام من المتجر';
            case 'in_transit': return 'قيد النقل';
            case 'out_for_delivery': return 'خرج للتسليم';
            case 'delivered': return 'تم التسليم بنجاح';
            case 'failed_attempt': return 'تعذر التسليم';
            case 'cancelled': return 'ملغي';
            default: return status.replace(/_/g, ' ');
        }
    };

    const getReturnStatusLabel = (status: string) => {
        if (!isRtl) return status;
        switch (status) {
            case 'pending': return 'قيد المراجعة';
            case 'approved': return 'مقبول';
            case 'in_transit': return 'قيد الشحن';
            case 'received': return 'تم الاستلام';
            case 'completed': return 'مكتمل';
            case 'rejected': return 'مرفوض';
            case 'cancelled': return 'ملغي';
            default: return status;
        }
    };

    const getReturnReasonLabel = (reason: string) => {
        if (!isRtl) return reason.replace(/_/g, ' ');
        const lower = reason.toLowerCase().replace(/_/g, ' ');
        if (lower.includes('damaged') || lower.includes('defective')) return 'تالف أو به عيب مصنعي';
        if (lower.includes('wrong')) return 'استلام منتج خاطئ';
        if (lower.includes('not as described')) return 'غير مطابق للوصف والصور';
        if (lower.includes('changed mind') || lower.includes('no longer needed')) return 'تراجع عن الشراء';
        return reason.replace(/_/g, ' ');
    };

    const getFulfillmentBadge = (status: string) => {
        switch (status) {
            case 'pending':
                return (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 gap-1">
                        <Clock className="size-3" />
                        <span>{isRtl ? 'قيد الانتظار' : 'Pending'}</span>
                    </Badge>
                );
            case 'processing':
                return (
                    <Badge variant="outline" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 gap-1">
                        <Package className="size-3" />
                        <span>{isRtl ? 'قيد التجهيز' : 'Processing'}</span>
                    </Badge>
                );
            case 'shipped':
                return (
                    <Badge variant="outline" className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20 gap-1">
                        <Truck className="size-3" />
                        <span>{isRtl ? 'تم الشحن' : 'Shipped'}</span>
                    </Badge>
                );
            case 'delivered':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 gap-1">
                        <CheckCircle2 className="size-3" />
                        <span>{isRtl ? 'تم التسليم' : 'Delivered'}</span>
                    </Badge>
                );
            case 'refunded':
                return (
                    <Badge variant="outline" className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20 gap-1">
                        <RotateCcw className="size-3" />
                        <span>{isRtl ? 'مسترجع' : 'Refunded'}</span>
                    </Badge>
                );
            case 'cancelled':
            case 'declined':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20 gap-1">
                        <XCircle className="size-3" />
                        <span className="capitalize">{status === 'declined' ? (isRtl ? 'مرفوض' : 'Declined') : (isRtl ? 'ملغي' : 'Cancelled')}</span>
                    </Badge>
                );
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    return (
        <PanelLayout variant="vendor" title={isRtl ? `طلب #${order.order_number}` : `Order #${order.order_number}`}>
            <Head title={isRtl ? `طلب #${order.order_number} - بوابة التاجر` : `Order #${order.order_number} - Vendor Portal`} />

            <div className="space-y-6 max-w-6xl mx-auto pb-12">
                {/* Header & Back link */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <Link
                                href="/vendor/orders"
                                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-medium transition-colors"
                            >
                                {isRtl ? <ArrowRight className="size-3.5" /> : <ArrowLeft className="size-3.5" />}
                                <span>{isRtl ? 'العودة لطلبات العملاء' : 'Back to Customer Orders'}</span>
                            </Link>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                                <ShoppingCart className="size-6 text-primary" />
                                <span>{isRtl ? `طلب #${order.order_number}` : `Order #${order.order_number}`}</span>
                            </h1>
                            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 uppercase">
                                {isRtl ? `حالة الطلب العامة: ${getOrderStatusLabel(order.status)}` : `Overall Order: ${order.status}`}
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {isRtl
                                ? `مقدم من العميل بتاريخ ${new Date(order.created_at).toLocaleString('ar-EG')}`
                                : `Placed by customer on ${new Date(order.created_at).toLocaleString()}`}
                        </p>
                    </div>
                    <Button variant="outline" size="sm" asChild className="gap-1.5 text-xs font-semibold shrink-0 self-start sm:self-auto">
                        <a href={`/vendor/orders/${order.order_number}/packing-slip`} target="_blank" rel="noopener noreferrer">
                            <Package className="size-3.5 text-primary" />
                            <span>{isRtl ? 'قسيمة التعبئة' : 'Packing Slip'}</span>
                            <ExternalLink className="size-3 text-muted-foreground" />
                        </a>
                    </Button>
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
                                <span className="font-semibold text-foreground">{isRtl ? 'الاسم:' : 'Name:'}</span> {order.user?.name || (isRtl ? 'العميل' : 'Customer')}
                            </div>
                            <div>
                                <span className="font-semibold text-foreground">{isRtl ? 'البريد الإلكتروني:' : 'Email:'}</span> {order.user?.email || '—'}
                            </div>
                            {order.user?.phone && (
                                <div>
                                    <span className="font-semibold text-foreground">{isRtl ? 'الهاتف:' : 'Phone:'}</span>{' '}
                                    <span dir="ltr" className="inline-block">{order.user.phone}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Shipping Address */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-3">
                        <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                            <MapPin className="size-4 text-primary" />
                            <span>{isRtl ? 'وجهة ومكان التسليم' : 'Delivery Destination'}</span>
                        </div>
                        <div className="text-xs space-y-1 text-muted-foreground">
                            {order.shipping_address ? (
                                <>
                                    <div className="font-semibold text-foreground">
                                        {order.shipping_address.full_name || order.user?.name}
                                    </div>
                                    <div>{order.shipping_address.street_address || order.shipping_address.street || order.shipping_address.address_line1 || order.shipping_address.address}</div>
                                    <div>
                                        {[order.shipping_address.city, order.shipping_address.state, order.shipping_address.postal_code].filter(Boolean).join(', ')}
                                    </div>
                                    <div>{order.shipping_address.country}</div>
                                    {order.shipping_address.phone && (
                                        <div className="pt-1 text-[11px]">{isRtl ? 'الهاتف:' : 'Phone:'} <span dir="ltr" className="inline-block">{order.shipping_address.phone}</span></div>
                                    )}
                                </>
                            ) : (
                                <span className="text-muted-foreground italic">
                                    {isRtl ? 'تسليم قياسي أو رقمي للمتجر' : 'Standard digital / store fulfillment'}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Financial Summary */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-3">
                        <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                            <DollarSign className="size-4 text-primary" />
                            <span>{isRtl ? 'ملخص مستحقات التاجر' : 'Vendor Payout Summary'}</span>
                        </div>
                        <div className="text-xs space-y-1.5">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">{isRtl ? 'إجمالي منتجات المتجر:' : 'Store Items Gross:'}</span>
                                <span className="font-medium text-foreground">{format(totalItemsRevenue)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">{isRtl ? 'عدد المنتجات:' : 'Items Count:'}</span>
                                <span className="font-medium text-foreground">
                                    {isRtl ? `${order.items.length} منتج` : `${order.items.length} product(s)`}
                                </span>
                            </div>
                            <div className="flex justify-between font-bold text-sm pt-2 border-t border-border/80 text-foreground">
                                <span>{isRtl ? 'صافي مستحقاتك:' : 'Your Net Payout:'}</span>
                                <span className="text-emerald-600 dark:text-emerald-400">{format(totalVendorEarnings)}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Automated Courier Logistics & Shipping Labels (Feature 3) */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <div className="p-4 sm:p-5 border-b border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <Truck className="size-4 text-primary" />
                                <span>{isRtl ? `لوجستيات الشحن وبوالص الشحن الجوي (${shipments.length})` : `Courier Logistics & Air Waybills (${shipments.length})`}</span>
                            </h2>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                {isRtl
                                    ? 'إرسال الشحنات تلقائياً عبر شركات الشحن (أرامكس، دي إتش إل، فيديكس، سمسا)، طباعة الباركود، والتتبع اللحظي.'
                                    : 'Automated carrier dispatch (Aramex, DHL, FedEx, SMSA), printable barcodes, and live tracking webhooks.'}
                            </p>
                        </div>

                        {hasActiveShipment && activeShipment ? (
                            <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 py-1.5 px-3 text-xs font-semibold gap-1.5 shrink-0">
                                <CheckCircle2 className="size-3.5" />
                                <span>{isRtl ? `تم إصدار البوليصة (${activeShipment.carrier?.toUpperCase()})` : `Waybill Generated (${activeShipment.carrier?.toUpperCase()})`}</span>
                            </Badge>
                        ) : (
                            <div
                                className={!isOrderAccepted ? 'cursor-not-allowed' : undefined}
                                title={!isOrderAccepted ? (isRtl ? 'يرجى قبول منتجات الطلب أولاً قبل إنشاء بوليصة الشحن.' : 'Please accept the order items first before generating courier waybill.') : undefined}
                            >
                                <Button
                                    size="sm"
                                    disabled={!isOrderAccepted}
                                    onClick={() => {
                                        if (isOrderAccepted) setShowShipmentModal(true);
                                    }}
                                    className={cn(
                                        'gap-1.5 font-semibold transition-all duration-200',
                                        isOrderAccepted
                                            ? 'bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs cursor-pointer opacity-100'
                                            : 'opacity-35 bg-muted/60 text-muted-foreground border border-border/40 pointer-events-none select-none shadow-none'
                                    )}
                                >
                                    {!isOrderAccepted ? <Lock className="size-3.5 opacity-70" /> : <Truck className="size-3.5" />}
                                    <span>{isRtl ? 'إنشاء بوليصة شحن وملصق' : 'Generate Courier Waybill & Label'}</span>
                                </Button>
                            </div>
                        )}
                    </div>

                    {shipments.length === 0 ? (
                        <div className="p-6 text-center text-xs text-muted-foreground">
                            <Truck className="size-8 mx-auto mb-2 opacity-30 text-primary" />
                            {!isOrderAccepted ? (
                                <>
                                    <p className="font-semibold text-foreground text-sm">
                                        {isRtl ? 'لم يتم قبول منتجات الطلب بعد.' : 'Order items have not been accepted yet.'}
                                    </p>
                                    <p className="mt-1">
                                        {isRtl
                                            ? 'يرجى قبول منتجات الطلب أدناه أولاً لتتمكن من إنشاء بوليصة وملصق الشحن.'
                                            : 'Please accept the order items below before generating a courier waybill & shipping label.'}
                                    </p>
                                </>
                            ) : (
                                <>
                                    <p>{isRtl ? 'لم يتم إنشاء أي بوليصة شحن لهذا الطلب بعد.' : 'No courier shipping label generated yet for this order.'}</p>
                                    <p className="mt-1">
                                        {isRtl
                                            ? 'انقر على "إنشاء بوليصة شحن وملصق" لإنشاء رقم تتبع AWB عبر أرامكس أو DHL أو سمسا أو فيديكس.'
                                            : 'Click "Generate Courier Waybill & Label" to create a trackable AWB with Aramex, DHL, SMSA or FedEx.'}
                                    </p>
                                </>
                            )}
                        </div>
                    ) : (
                        <div className="divide-y divide-border/60">
                            {shipments.map((ship) => (
                                <div key={ship.id} className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                    <div className="space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Badge className="uppercase font-bold bg-primary text-primary-foreground">
                                                {ship.carrier}
                                            </Badge>
                                            <span className="font-mono font-bold text-sm text-foreground">
                                                {ship.tracking_number}
                                            </span>
                                            <span className="text-xs text-muted-foreground">
                                                (AWB: {ship.awb_number})
                                            </span>
                                            <Badge variant="outline" className="capitalize text-xs bg-muted/50">
                                                {isRtl ? 'الحالة:' : 'Status:'} {getShipmentStatusLabel(ship.status)}
                                            </Badge>
                                        </div>

                                        <div className="text-xs text-muted-foreground">
                                            {isRtl ? 'الخدمة:' : 'Service:'} <strong className="text-foreground">{translateCarrierService(ship.carrier_service, isRtl)}</strong>
                                            {' • '}
                                            {isRtl ? 'الوزن المعلن:' : 'Declared Weight:'} <strong className="text-foreground">{Number(ship.weight_kg).toFixed(2)} {isRtl ? 'كجم' : 'KG'}</strong>
                                            {' • '}
                                            {isRtl ? 'تاريخ الإنشاء:' : 'Created:'} {new Date(ship.created_at).toLocaleDateString(isRtl ? 'ar-EG' : undefined)}
                                        </div>
                                    </div>

                                    {/* Action Buttons & Carrier Simulator */}
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            asChild
                                            className="h-8 gap-1.5 text-xs font-semibold"
                                        >
                                            <a
                                                href={`/vendor/orders/${order.order_number}/shipping-label/${ship.id}`}
                                                target="_blank"
                                                rel="noreferrer"
                                            >
                                                <Package className="size-3.5 text-primary" />
                                                <span>{isRtl ? 'طباعة بوليصة AWB' : 'Print AWB Label'}</span>
                                                <ExternalLink className="size-3 text-muted-foreground" />
                                            </a>
                                        </Button>

                                        <Button
                                            size="sm"
                                            variant="outline"
                                            asChild
                                            className="h-8 gap-1.5 text-xs font-semibold"
                                        >
                                            <a href={`/track/${ship.tracking_number}`} target="_blank" rel="noopener noreferrer">
                                                <Truck className="size-3.5 text-emerald-600" />
                                                <span>{isRtl ? 'صفحة التتبع العامة' : 'Public Tracking Page'}</span>
                                            </a>
                                        </Button>

                                        {/* Status Advance Simulator */}
                                        {ship.status !== 'delivered' && ship.status !== 'cancelled' && ship.status !== 'failed_attempt' && (
                                            <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-lg border text-xs">
                                                <span className="text-[10px] text-muted-foreground px-1 font-semibold uppercase">
                                                    {isRtl ? 'محاكاة التحديث:' : 'Simulate Webhook:'}
                                                </span>
                                                {ship.status === 'label_created' && (
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="h-6 text-[11px] px-2 text-blue-600 hover:text-blue-700"
                                                        onClick={() => handleSimulateStatus(ship.id, 'picked_up')}
                                                    >
                                                        {isRtl ? 'استلام' : 'Pickup'}
                                                    </Button>
                                                )}
                                                {ship.status === 'picked_up' && (
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="h-6 text-[11px] px-2 text-purple-600 hover:text-purple-700"
                                                        onClick={() => handleSimulateStatus(ship.id, 'in_transit')}
                                                    >
                                                        {isRtl ? 'قيد النقل' : 'In Transit'}
                                                    </Button>
                                                )}
                                                {ship.status === 'in_transit' && (
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="h-6 text-[11px] px-2 text-amber-600 hover:text-amber-700"
                                                        onClick={() => handleSimulateStatus(ship.id, 'out_for_delivery')}
                                                    >
                                                        {isRtl ? 'خرج للتسليم' : 'Out for Delivery'}
                                                    </Button>
                                                )}
                                                {ship.status === 'out_for_delivery' && (
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="h-6 text-[11px] px-2 text-emerald-600 hover:text-emerald-700 font-bold"
                                                        onClick={() => handleSimulateStatus(ship.id, 'delivered')}
                                                    >
                                                        {isRtl ? 'تم التسليم' : 'Delivered'}
                                                    </Button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Generate Shipment Modal */}
                {showShipmentModal && (
                    <div
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                        onClick={() => !isGeneratingShipment && setShowShipmentModal(false)}
                    >
                        <div
                            className="bg-card border rounded-xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 shadow-xl animate-in fade-in zoom-in-95 relative"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex items-start justify-between gap-2 mb-2">
                                <h3 className="font-bold text-lg flex items-center gap-2">
                                    <Truck className="size-5 text-primary" />
                                    {isRtl ? 'إنشاء بوليصة وملصق شحن' : 'Generate Courier Waybill & Label'}
                                </h3>
                                <button
                                    type="button"
                                    disabled={isGeneratingShipment}
                                    onClick={() => setShowShipmentModal(false)}
                                    aria-label={isRtl ? 'إغلاق' : 'Close'}
                                    className="text-muted-foreground hover:text-foreground text-sm p-1 rounded-md cursor-pointer"
                                >
                                    ✕
                                </button>
                            </div>
                            <p className="text-xs text-muted-foreground mb-4">
                                {isRtl
                                    ? `حجز شحن مع مندوب الشحن وطباعة الباركود وبوليصة الشحن الجوي للطلب #${order.order_number}.`
                                    : `Book courier dispatch and automatically print barcodes and air waybill for Order #${order.order_number}.`}
                            </p>

                            {!isOrderAccepted ? (
                                <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive space-y-3">
                                    <p className="font-semibold">
                                        {isRtl ? 'يجب عليك قبول منتجات الطلب قبل إنشاء بوالص الشحن وملصقات النقل.' : 'You must accept the order items before generating courier waybills and shipping labels.'}
                                    </p>
                                    <div className="flex justify-end">
                                        <Button type="button" variant="outline" size="sm" onClick={() => setShowShipmentModal(false)}>
                                            {isRtl ? 'إغلاق' : 'Close'}
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <form onSubmit={handleCreateShipment} className="space-y-4 text-sm">
                                    <div>
                                        <label className="text-xs font-semibold text-muted-foreground uppercase">
                                            {isRtl ? 'شركة الشحن' : 'Select Courier'}
                                        </label>
                                        <select
                                            className="w-full mt-1.5 h-10 px-3 rounded-md border bg-background text-sm"
                                            value={selectedCarrier}
                                            onChange={(e) => setSelectedCarrier(e.target.value)}
                                        >
                                            <option value="aramex">{isRtl ? 'أرامكس إكسبرس (محلي وإقليمي)' : 'Aramex Express (Domestic & Regional)'}</option>
                                            <option value="dhl">{isRtl ? 'دي إتش إل إكسبرس (دولي سريع)' : 'DHL Express (Global Priority)'}</option>
                                            <option value="fedex">{isRtl ? 'فيديكس إكسبرس (دولي مباشر)' : 'FedEx Express (International Direct)'}</option>
                                            <option value="smsa">{isRtl ? 'سمسا إكسبرس (اليوم التالي)' : 'SMSA Express (Next Day Express)'}</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className="text-xs font-semibold text-muted-foreground uppercase">
                                            {isRtl ? 'وزن الطرد (كجم)' : 'Package Weight (KG)'}
                                        </label>
                                        <input
                                            type="number"
                                            step="0.1"
                                            min="0.1"
                                            className="w-full mt-1.5 h-10 px-3 rounded-md border bg-background text-sm"
                                            value={packageWeight}
                                            onChange={(e) => setPackageWeight(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div className="p-3 bg-muted/50 rounded-lg text-xs space-y-1">
                                        <div className="font-semibold text-foreground">{isRtl ? 'وجهة التسليم:' : 'Delivery Destination:'}</div>
                                        <div className="text-muted-foreground">
                                            {[
                                                (order.shipping_address as any)?.street_address || order.shipping_address?.street || (order.shipping_address as any)?.address_line1,
                                                order.shipping_address?.city,
                                                order.shipping_address?.country,
                                            ]
                                                .filter(Boolean)
                                                .join(', ')}
                                        </div>
                                    </div>

                                    <div className="pt-2 flex justify-end gap-2">
                                        <Button type="button" variant="outline" onClick={() => setShowShipmentModal(false)}>
                                            {isRtl ? 'إلغاء' : 'Cancel'}
                                        </Button>
                                        <Button type="submit" disabled={isGeneratingShipment}>
                                            {isGeneratingShipment
                                                ? (isRtl ? 'جاري الإصدار...' : 'Generating AWB...')
                                                : (isRtl ? 'إصدار وبدء الشحن' : 'Generate & Dispatch')}
                                        </Button>
                                    </div>
                                </form>
                            )}
                        </div>
                    </div>
                )}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <div className="p-4 sm:p-5 border-b border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <Package className="size-4 text-primary" />
                                <span>{isRtl ? `المنتجات المطلوب تجهيزها (${order.items.length})` : `Items to Fulfill (${order.items.length})`}</span>
                            </h2>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                {isRtl ? 'تجهيز وتغليف المنتجات وتحديدها كتم الشحن أو تم التسليم مباشرة.' : 'Process, pack, and mark order items as shipped or delivered directly.'}
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            {order.items.some((it) => it.fulfillment_status === 'pending') && (
                                <Button
                                    type="button"
                                    size="sm"
                                    disabled={anyBulkOrItemBusy}
                                    onClick={acceptAllItems}
                                    className="gap-1.5 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
                                >
                                    {isAcceptingAll ? (
                                        <Loader2 className="size-3.5 animate-spin" />
                                    ) : (
                                        <CheckCircle2 className="size-3.5" />
                                    )}
                                    <span>{isRtl ? 'قبول جميع المنتجات' : 'Accept All Items'}</span>
                                </Button>
                            )}
                            {order.items.some(
                                (it) => ['processing', 'shipped'].includes(it.fulfillment_status)
                            ) && (
                                <Button
                                    type="button"
                                    size="sm"
                                    disabled={anyBulkOrItemBusy}
                                    onClick={deliverAllItems}
                                    className="gap-1.5 font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shrink-0"
                                >
                                    {isDeliveringAll ? (
                                        <Loader2 className="size-3.5 animate-spin" />
                                    ) : (
                                        <CheckCircle2 className="size-3.5" />
                                    )}
                                    <span>{isRtl ? 'تسليم جميع المنتجات' : 'Deliver All Items'}</span>
                                </Button>
                            )}
                        </div>
                    </div>

                    <div className="divide-y divide-border/60">
                        {order.items.map((it) => {
                            const pName = typeof it.product_name === 'object'
                                ? resolveBilingual(it.product_name)
                                : it.product_name;

                            return (
                                <div key={it.id} className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                                    <div className="flex items-start sm:items-center gap-3.5">
                                        {it.product?.thumbnail ? (
                                            <img
                                                src={it.product.thumbnail}
                                                alt={pName}
                                                className="size-14 rounded-xl object-cover border border-border/60 shrink-0"
                                            />
                                        ) : (
                                            <div className="size-14 rounded-xl bg-muted flex items-center justify-center shrink-0 border border-border/60">
                                                <Package className="size-6 text-muted-foreground" />
                                            </div>
                                        )}

                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                {it.product?.slug ? (
                                                    <Link
                                                        href={`/products/${it.product.slug}`}
                                                        className="font-bold text-sm text-foreground hover:text-primary hover:underline inline-flex items-center gap-1 group"
                                                    >
                                                        <span>{pName}</span>
                                                        <ExternalLink className="size-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                                                    </Link>
                                                ) : (
                                                    <span className="font-bold text-sm text-foreground">{pName}</span>
                                                )}
                                                {getFulfillmentBadge(it.fulfillment_status)}
                                            </div>

                                            <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-3">
                                                <span>{isRtl ? 'رمز المنتج (SKU):' : 'SKU:'} <strong className="text-foreground">{it.product?.sku || (isRtl ? 'غير متوفر' : 'N/A')}</strong></span>
                                                <span>{isRtl ? 'الكمية:' : 'Quantity:'} <strong className="text-foreground">{it.quantity}</strong></span>
                                                <span>{isRtl ? 'سعر الوحدة:' : 'Unit Price:'} <strong>{format(it.price)}</strong></span>
                                                {it.store && (
                                                    <Link
                                                        href={`/stores/${it.store.slug}`}
                                                        className="inline-flex items-center gap-1 text-primary hover:underline font-medium"
                                                    >
                                                        <StoreIcon className="size-3 text-muted-foreground" />
                                                        <span>{typeof it.store.name === 'object' ? resolveBilingual(it.store.name) : it.store.name}</span>
                                                    </Link>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between md:justify-end border-t md:border-t-0 pt-3 md:pt-0">
                                        <div className="text-start sm:text-end">
                                            <div className="text-[11px] text-muted-foreground">{isRtl ? 'صافي مستحقاتك:' : 'Your Net Payout:'}</div>
                                            <div className="font-bold text-base text-emerald-600 dark:text-emerald-400">
                                                {format(it.vendor_earning)}
                                            </div>
                                        </div>

                                        {/* Status action buttons */}
                                        <div className="flex items-center gap-2">
                                            {it.fulfillment_status === 'pending' && (
                                                <>
                                                    <Button
                                                        size="sm"
                                                        disabled={processingItem !== null}
                                                        onClick={() => updateStatus(it.id, 'accept')}
                                                        className="h-8 gap-1.5 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-60"
                                                    >
                                                        {processingItem?.id === it.id && processingItem?.action === 'accept' ? (
                                                            <Loader2 className="size-3.5 animate-spin" />
                                                        ) : (
                                                            <CheckCircle2 className="size-3.5" />
                                                        )}
                                                        <span>{isRtl ? 'قبول' : 'Accept'}</span>
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        disabled={processingItem !== null}
                                                        onClick={() => updateStatus(it.id, 'decline')}
                                                        className="h-8 gap-1.5 font-semibold text-destructive border-destructive/30 hover:bg-destructive/10 disabled:opacity-60"
                                                    >
                                                        {processingItem?.id === it.id && processingItem?.action === 'decline' ? (
                                                            <Loader2 className="size-3.5 animate-spin" />
                                                        ) : (
                                                            <XCircle className="size-3.5" />
                                                        )}
                                                        <span>{isRtl ? 'رفض' : 'Decline'}</span>
                                                    </Button>
                                                </>
                                            )}

                                            {it.fulfillment_status === 'processing' && (
                                                <Button
                                                    size="sm"
                                                    disabled={processingItem !== null}
                                                    onClick={() => updateStatus(it.id, 'ship')}
                                                    className="h-8 gap-1.5 font-semibold disabled:opacity-60"
                                                >
                                                    {processingItem?.id === it.id && processingItem?.action === 'ship' ? (
                                                        <Loader2 className="size-3.5 animate-spin" />
                                                    ) : (
                                                        <Truck className="size-3.5" />
                                                    )}
                                                    <span>{isRtl ? 'تحديد كتم الشحن' : 'Mark as Shipped'}</span>
                                                </Button>
                                            )}

                                            {it.fulfillment_status === 'shipped' && (
                                                <Button
                                                    size="sm"
                                                    disabled={processingItem !== null}
                                                    onClick={() => updateStatus(it.id, 'deliver')}
                                                    className="h-8 gap-1.5 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-60"
                                                >
                                                    {processingItem?.id === it.id && processingItem?.action === 'deliver' ? (
                                                        <Loader2 className="size-3.5 animate-spin" />
                                                    ) : (
                                                        <PackageCheck className="size-3.5" />
                                                    )}
                                                    <span>{isRtl ? 'تحديد كتم التسليم' : 'Mark as Delivered'}</span>
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Linked Return Requests (if any) */}
                {order.return_requests && order.return_requests.length > 0 && (
                    <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                        <div className="p-4 sm:p-5 border-b border-border/60">
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <RotateCcw className="size-4 text-primary" />
                                <span>{isRtl ? `طلبات الإرجاع المرتبطة (${order.return_requests.length})` : `Associated Return Requests (${order.return_requests.length})`}</span>
                            </h2>
                        </div>

                        <div className="divide-y divide-border/60">
                            {order.return_requests.map((ret) => (
                                <div key={ret.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <Link
                                                href={`/vendor/returns/${ret.return_number}`}
                                                className="font-mono font-bold text-primary hover:underline inline-flex items-center gap-1"
                                            >
                                                <span>#{ret.return_number}</span>
                                                <ExternalLink className="size-3 text-muted-foreground" />
                                            </Link>
                                            <Badge variant="outline" className="capitalize">{getReturnStatusLabel(ret.status)}</Badge>
                                        </div>
                                        <div className="text-muted-foreground">
                                            {isRtl ? 'السبب:' : 'Reason:'} <span className="font-medium text-foreground capitalize">{getReturnReasonLabel(ret.reason)}</span>
                                            {' • '}
                                            {isRtl ? 'تاريخ الطلب:' : 'Requested on:'} {new Date(ret.requested_at || ret.created_at).toLocaleDateString()}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <div className="text-start sm:text-end">
                                            <div className="text-[11px] text-muted-foreground">{isRtl ? 'مطالبة الاسترداد:' : 'Refund Claim:'}</div>
                                            <div className="font-bold text-emerald-600 dark:text-emerald-400">
                                                {format(ret.refund_amount)}
                                            </div>
                                        </div>
                                        <Button size="sm" variant="outline" asChild className="h-8 text-xs gap-1">
                                            <Link href={`/vendor/returns/${ret.return_number}`}>
                                                <span>{isRtl ? 'فحص الإرجاع' : 'Inspect Return'}</span>
                                                {isRtl ? <ArrowLeft className="size-3" /> : <ArrowRight className="size-3" />}
                                            </Link>
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </PanelLayout>
    );
}
