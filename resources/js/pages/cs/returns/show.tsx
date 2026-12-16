import React from 'react';
import { Head, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { translateResolution, translateReturnReason, translateStatus } from '@/lib/labels';
import { Button } from '@/components/ui/button';
import {
    RotateCcw,
    Package,
    Clock,
    Truck,
    CheckCircle2,
    XCircle,
    User,
    Store as StoreIcon,
    ArrowRight,
    ArrowLeft,
    MapPin,
    DollarSign,
    ExternalLink,
    ShoppingCart,
    MessageSquare,
    Image as ImageIcon,
} from 'lucide-react';

interface ReturnItemDetail {
    id: number;
    quantity: number;
    price: string | number;
    subtotal: string | number;
    condition: string;
    reason_details?: string | null;
    order_item?: {
        product?: {
            id: number;
            name: any;
            slug: string;
            sku?: string;
            thumbnail?: string | null;
        } | null;
        store?: {
            id: number;
            name: any;
        } | null;
    } | null;
}

interface CSReturnShowProps {
    returnRequest: {
        id: number;
        return_number: string;
        status: 'pending' | 'approved' | 'rejected' | 'in_transit' | 'received' | 'completed' | 'cancelled';
        reason: string;
        preferred_resolution: string;
        refund_amount: string | number;
        customer_notes?: string | null;
        vendor_notes?: string | null;
        shipping_carrier?: string | null;
        tracking_number?: string | null;
        proof_images?: string[] | null;
        requested_at?: string | null;
        reviewed_at?: string | null;
        shipped_at?: string | null;
        received_at?: string | null;
        completed_at?: string | null;
        created_at: string;
        user?: {
            id: number;
            name: string;
            email: string;
            phone?: string | null;
        } | null;
        store?: {
            id: number;
            name: any;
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
            discount: string | number;
            total: string | number;
            created_at: string;
            shipping_address?: any;
            support_chats?: { id: number; status: string; subject: string; priority: string }[];
        } | null;
        items: ReturnItemDetail[];
    };
}

export default function CSReturnShow({ returnRequest }: CSReturnShowProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'pending':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        <Clock className="size-3.5" />
                        <span>{isRtl ? 'في انتظار الموافقة' : 'Pending Approval'}</span>
                    </span>
                );
            case 'approved':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                        <CheckCircle2 className="size-3.5" />
                        <span>{isRtl ? 'تمت الموافقة' : 'Approved'}</span>
                    </span>
                );
            case 'in_transit':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                        <Truck className="size-3.5" />
                        <span>{isRtl ? 'المنتج في الطريق' : 'Item In Transit'}</span>
                    </span>
                );
            case 'received':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                        <Package className="size-3.5" />
                        <span>{isRtl ? 'تم الاستلام من قبل التاجر' : 'Received by Vendor'}</span>
                    </span>
                );
            case 'completed':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 className="size-3.5" />
                        <span>{isRtl ? 'تم اكتمال الاسترداد' : 'Refund Completed'}</span>
                    </span>
                );
            case 'rejected':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-destructive/10 text-destructive border border-destructive/20">
                        <XCircle className="size-3.5" />
                        <span>{isRtl ? 'مرفوض' : 'REJECTED'}</span>
                    </span>
                );
            case 'cancelled':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-destructive/10 text-destructive border border-destructive/20">
                        <XCircle className="size-3.5" />
                        <span>{isRtl ? 'ملغي' : 'CANCELLED'}</span>
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-muted text-muted-foreground border border-border">
                        <span>{status}</span>
                    </span>
                );
        }
    };

    const shipping = returnRequest.order?.shipping_address || {};

    return (
        <PanelLayout variant="cs">
            <Head title={`${isRtl ? 'طلب الإرجاع' : 'Return'} ${returnRequest.return_number}`} />

            <div className="space-y-6">
                {/* Back Nav & Actions */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <Button variant="ghost" size="sm" asChild className="rounded-xl text-xs gap-1.5 font-bold">
                        <Link href="/cs/returns">
                            {isRtl ? <ArrowRight className="size-3.5" /> : <ArrowLeft className="size-3.5" />}
                            <span>{isRtl ? 'العودة إلى طلبات الإرجاع' : 'Back to Return Requests'}</span>
                        </Link>
                    </Button>

                    <div className="flex flex-wrap items-center gap-2">
                        {returnRequest.order && (
                            <Button asChild size="sm" variant="outline" className="rounded-xl text-xs font-bold gap-1.5">
                                <Link href={`/cs/orders/${returnRequest.order.order_number}`}>
                                    <ShoppingCart className="size-3.5" />
                                    <span>{isRtl ? `عرض الطلب (${returnRequest.order.order_number})` : `View Order (${returnRequest.order.order_number})`}</span>
                                </Link>
                            </Button>
                        )}
                        {returnRequest.order?.support_chats && returnRequest.order.support_chats.length > 0 && (
                            <Button asChild size="sm" variant="outline" className="rounded-xl text-xs font-bold gap-1.5 border-amber-500/30 text-amber-600 dark:text-amber-400">
                                <Link href={`/cs/chats/${returnRequest.order.support_chats[0].id}`}>
                                    <MessageSquare className="size-3.5" />
                                    <span>{isRtl ? `فتح المحادثة (#${returnRequest.order.support_chats[0].id})` : `Open Related Chat (#${returnRequest.order.support_chats[0].id})`}</span>
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>

                {/* Top Return Overview Banner */}
                <div className="p-6 bg-card border border-border/80 rounded-3xl shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <span className="text-xs uppercase font-bold text-muted-foreground">{isRtl ? 'رقم الإرجاع:' : 'Return Number:'}</span>
                            <span className="font-mono font-black text-xl text-primary">{returnRequest.return_number}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {isRtl ? 'تم الطلب في ' : 'Requested on '}
                            {new Date(returnRequest.requested_at || returnRequest.created_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                            })}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-muted text-muted-foreground uppercase tracking-wider border border-border">
                            {translateResolution(returnRequest.preferred_resolution, isRtl)}
                        </span>
                        {getStatusBadge(returnRequest.status)}
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left: Products & Return Details */}
                    <div className="lg:col-span-8 space-y-6">
                        {/* Return Items Table */}
                        <div className="bg-card border border-border/80 rounded-3xl p-6 shadow-xs space-y-4">
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <Package className="size-4 text-primary" />
                                <span>{t('cs.return_items', isRtl ? 'المنتجات المرجعة' : 'Returned Items')} ({returnRequest.items.length})</span>
                            </h2>

                            <div className="divide-y divide-border/60">
                                {returnRequest.items.map((item) => {
                                    const product = item.order_item?.product;
                                    const productName = product ? resolveBilingual(product.name, isRtl ? 'منتج' : 'Product') : (isRtl ? 'منتج' : 'Product');
                                    const storeName = item.order_item?.store?.name
                                        ? resolveBilingual(item.order_item.store.name, isRtl ? 'متجر' : 'Store')
                                        : (returnRequest.store ? resolveBilingual(returnRequest.store.name, isRtl ? 'متجر' : 'Store') : (isRtl ? 'متجر' : 'Store'));

                                    return (
                                        <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                                            <div className="space-y-1 flex-1 min-w-0">
                                                <h4 className="font-bold text-sm text-foreground truncate">
                                                    {productName}
                                                </h4>
                                                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                                    <div className="flex items-center gap-1">
                                                        <StoreIcon className="size-3 text-primary" />
                                                        <span className="font-semibold text-foreground">{storeName}</span>
                                                    </div>
                                                    <span>•</span>
                                                    <span>{isRtl ? 'كمية الإرجاع:' : 'Return Qty:'} <strong className="text-foreground">{item.quantity}</strong></span>
                                                    <span>•</span>
                                                    <span>{isRtl ? 'الوحدة:' : 'Unit:'} {format(item.price)}</span>
                                                    <span>•</span>
                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-muted border border-border">
                                                        {isRtl ? 'الحالة:' : 'Condition:'}{' '}
                                                        {item.condition === 'unopened'
                                                            ? (isRtl ? 'مغلق / لم يُفتح' : 'Unopened / Sealed')
                                                            : item.condition === 'opened_like_new'
                                                            ? (isRtl ? 'مفتوح كالجديد' : 'Opened (Like New)')
                                                            : item.condition === 'damaged'
                                                            ? (isRtl ? 'تالف / معيب' : 'Damaged / Defective')
                                                            : (item.condition || '').replace(/_/g, ' ')}
                                                    </span>
                                                </div>
                                                {item.reason_details && (
                                                    <p className="text-xs text-muted-foreground italic pt-1">
                                                        "{item.reason_details}"
                                                    </p>
                                                )}
                                            </div>

                                            <div className="text-end shrink-0">
                                                <span className="font-black text-sm text-foreground">
                                                    {format(item.subtotal)}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Return Reason & Notes */}
                        <div className="bg-card border border-border/80 rounded-3xl p-6 shadow-xs space-y-4">
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <RotateCcw className="size-4 text-primary" />
                                <span>{t('cs.return_reason', isRtl ? 'سبب الإرجاع ومعلومات الطلب' : 'Return Reason & Information')}</span>
                            </h2>

                            <div className="space-y-3 text-xs">
                                <div>
                                    <span className="text-muted-foreground block text-[11px] font-semibold">{isRtl ? 'السبب الرئيسي:' : 'Primary Reason:'}</span>
                                    <span className="font-bold text-sm text-foreground capitalize">
                                        {translateReturnReason(returnRequest.reason, isRtl)}
                                    </span>
                                </div>

                                {returnRequest.customer_notes && (
                                    <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/70 space-y-1">
                                        <span className="text-[11px] font-bold text-muted-foreground block">
                                            {isRtl ? 'ملاحظات العميل / خدمة العملاء:' : 'Customer / CS Notes:'}
                                        </span>
                                        <p className="text-xs text-foreground whitespace-pre-line">
                                            {returnRequest.customer_notes}
                                        </p>
                                    </div>
                                )}

                                {returnRequest.vendor_notes && (
                                    <div className="p-3.5 rounded-2xl bg-amber-500/5 border border-amber-500/20 space-y-1">
                                        <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 block">
                                            {isRtl ? 'رد وملاحظات مراجعة التاجر:' : 'Vendor Response / Review Notes:'}
                                        </span>
                                        <p className="text-xs text-foreground whitespace-pre-line">
                                            {returnRequest.vendor_notes}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Proof Images Gallery */}
                        {returnRequest.proof_images && returnRequest.proof_images.length > 0 && (
                            <div className="bg-card border border-border/80 rounded-3xl p-6 shadow-xs space-y-4">
                                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                    <ImageIcon className="size-4 text-primary" />
                                    <span>{t('cs.return_proofs', isRtl ? 'صور الإثبات' : 'Proof Images')} ({returnRequest.proof_images.length})</span>
                                </h2>

                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                    {returnRequest.proof_images.map((img, idx) => (
                                        <a
                                            key={idx}
                                            href={img}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="group relative aspect-square rounded-2xl overflow-hidden border border-border/80 bg-muted/20 hover:opacity-90 transition-opacity"
                                        >
                                            <img
                                                src={img}
                                                alt={`Return proof ${idx + 1}`}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                            />
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Right: Customer & Financial Context */}
                    <div className="lg:col-span-4 space-y-6">
                        {/* Refund Summary */}
                        <div className="bg-card border border-border/80 rounded-3xl p-5 shadow-xs space-y-3">
                            <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                                <DollarSign className="size-4 text-primary" />
                                <span>{isRtl ? 'ملخص الاسترداد' : 'Refund Summary'}</span>
                            </h3>

                            <div className="space-y-2 text-xs divide-y divide-border/40">
                                <div className="flex justify-between py-1">
                                    <span className="text-muted-foreground">{isRtl ? 'المبلغ المسترد التقديري:' : 'Calculated Refund:'}</span>
                                    <span className="font-black text-lg text-primary">
                                        {format(returnRequest.refund_amount)}
                                    </span>
                                </div>
                                <div className="flex justify-between py-1">
                                    <span className="text-muted-foreground">{isRtl ? 'طريقة التسوية:' : 'Resolution Method:'}</span>
                                    <span className="font-bold text-foreground uppercase">
                                        {translateResolution(returnRequest.preferred_resolution, isRtl)}
                                    </span>
                                </div>
                                <div className="flex justify-between py-1">
                                    <span className="text-muted-foreground">{isRtl ? 'حالة الإرجاع:' : 'Return Status:'}</span>
                                    <span className="font-bold text-foreground uppercase">
                                        {translateStatus(returnRequest.status, isRtl)}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Customer Information */}
                        <div className="bg-card border border-border/80 rounded-3xl p-5 shadow-xs space-y-3">
                            <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                                <User className="size-4 text-primary" />
                                <span>{t('cs.order_customer', isRtl ? 'معلومات العميل' : 'Customer Information')}</span>
                            </h3>

                            <div className="space-y-1.5 text-xs">
                                <div>
                                    <span className="text-muted-foreground block text-[11px]">{isRtl ? 'اسم العميل:' : 'Customer Name:'}</span>
                                    <span className="font-bold text-foreground">{returnRequest.user?.name || (isRtl ? 'عميل' : 'Customer')}</span>
                                </div>
                                <div>
                                    <span className="text-muted-foreground block text-[11px]">{isRtl ? 'البريد الإلكتروني:' : 'Email:'}</span>
                                    <span className="font-mono text-foreground" dir="ltr">{returnRequest.user?.email || '—'}</span>
                                </div>
                                {returnRequest.user?.phone && (
                                    <div>
                                        <span className="text-muted-foreground block text-[11px]">{isRtl ? 'الهاتف:' : 'Phone:'}</span>
                                        <span className="font-mono text-foreground" dir="ltr">{returnRequest.user.phone}</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Merchant Store Information */}
                        {returnRequest.store && (
                            <div className="bg-card border border-border/80 rounded-3xl p-5 shadow-xs space-y-3">
                                <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                                    <StoreIcon className="size-4 text-primary" />
                                    <span>{isRtl ? 'متجر التاجر' : 'Merchant Store'}</span>
                                </h3>

                                <div className="space-y-1.5 text-xs">
                                    <div>
                                        <span className="text-muted-foreground block text-[11px]">{isRtl ? 'المتجر:' : 'Store:'}</span>
                                        <span className="font-bold text-foreground">
                                            {resolveBilingual(returnRequest.store.name, isRtl ? 'متجر' : 'Store')}
                                        </span>
                                    </div>
                                    {returnRequest.store.email && (
                                        <div>
                                            <span className="text-muted-foreground block text-[11px]">{isRtl ? 'بريد المتجر:' : 'Store Email:'}</span>
                                            <span className="font-mono text-foreground">{returnRequest.store.email}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Linked Order Destination */}
                        {returnRequest.order && (
                            <div className="bg-card border border-border/80 rounded-3xl p-5 shadow-xs space-y-3">
                                <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                                    <ShoppingCart className="size-4 text-primary" />
                                    <span>{isRtl ? 'الطلب الأصلي' : 'Original Order'}</span>
                                </h3>

                                <div className="space-y-2 text-xs">
                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground">{isRtl ? 'رقم الطلب:' : 'Order Number:'}</span>
                                        <Link
                                            href={`/cs/orders/${returnRequest.order.order_number}`}
                                            className="font-mono font-bold text-primary hover:underline"
                                        >
                                            {returnRequest.order.order_number}
                                        </Link>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground">{isRtl ? 'إجمالي الطلب:' : 'Order Total:'}</span>
                                        <span className="font-semibold text-foreground">
                                            {format(returnRequest.order.total)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground">{isRtl ? 'حالة الطلب:' : 'Order Status:'}</span>
                                        <span className="font-bold uppercase text-foreground">
                                            {translateStatus(returnRequest.order.status, isRtl)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </PanelLayout>
    );
}
