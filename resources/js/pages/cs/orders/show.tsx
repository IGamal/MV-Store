import React, { useEffect, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { toast } from 'sonner';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { translatePaymentMethod, translateResolution, translateReturnReason, translateStatus } from '@/lib/labels';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
    ShoppingCart,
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
    CreditCard,
    DollarSign,
    MessageSquare,
    ExternalLink,
    Tag,
    RotateCcw,
    Pencil,
    Loader2,
} from 'lucide-react';

interface OrderItemDetail {
    id: number;
    product_name: any;
    price: string | number;
    quantity: number;
    subtotal: string | number;
    product?: { id: number; name: any; slug: string; sku?: string } | null;
    vendor?: { id: number; name: any; email?: string } | null;
    store?: { id: number; name: any; email?: string } | null;
}

interface SupportChatDetail {
    id: number;
    status: string;
    subject: string;
    priority: string;
    category: string;
    created_at: string;
    messages?: { message: string; created_at: string }[];
}

interface ReturnRequestDetail {
    id: number;
    return_number: string;
    status: string;
    reason: string;
    preferred_resolution: string;
    refund_amount: string | number;
    requested_at: string;
    store?: { id: number; name: any; slug?: string } | null;
}

interface CSOrderDetailProps {
    order: {
        id: number;
        order_number: string;
        status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'declined' | 'cancelled';
        currency: string;
        subtotal: string | number;
        tax: string | number;
        shipping_fee: string | number;
        discount: string | number;
        total: string | number;
        payment_method: string;
        payment_status: string;
        shipping_address?: any;
        notes?: string | null;
        created_at: string;
        user?: { id: number; name: string; email: string; phone?: string; created_at: string } | null;
        items: OrderItemDetail[];
        support_chats: SupportChatDetail[];
        return_requests?: ReturnRequestDetail[];
    };
    can_create_return?: boolean;
}

export default function CSOrderDetail({ order, can_create_return }: CSOrderDetailProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();

    const getOrderStatusBadge = (status: string) => {
        switch (status) {
            case 'pending':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        <Clock className="size-3.5" />
                        <span>{isRtl ? 'بانتظار الموافقة' : 'Pending Approval'}</span>
                    </span>
                );
            case 'processing':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                        <Package className="size-3.5" />
                        <span>{isRtl ? 'قيد التجهيز والتعبئة' : 'Processing & Packing'}</span>
                    </span>
                );
            case 'shipped':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                        <Truck className="size-3.5" />
                        <span>{isRtl ? 'تم الشحن / في الطريق للتسليم' : 'Shipped / Out for Delivery'}</span>
                    </span>
                );
            case 'delivered':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 className="size-3.5" />
                        <span>{isRtl ? 'تم التسليم' : 'Delivered'}</span>
                    </span>
                );
            case 'declined':
            case 'cancelled':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-destructive/10 text-destructive border border-destructive/20">
                        <XCircle className="size-3.5" />
                        <span>{status === 'declined' ? (isRtl ? 'مرفوض' : 'DECLINED') : (isRtl ? 'ملغي' : 'CANCELLED')}</span>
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

    const { errors } = usePage().props as { errors?: Record<string, string> };
    const shipping = order.shipping_address || {};

    const buildAddressForm = () => ({
        recipient_name: shipping.recipient_name || shipping.full_name || shipping.name || order.user?.name || '',
        phone: shipping.phone || order.user?.phone || '',
        address_line1: shipping.address_line1 || shipping.address_line_1 || shipping.street_address || shipping.street || '',
        address_line2: shipping.address_line2 || shipping.address_line_2 || '',
        city: shipping.city || '',
        state: shipping.state || shipping.district || '',
        postal_code: shipping.postal_code || shipping.zip || '',
        country: shipping.country || 'Egypt',
    });

    const [isEditAddressOpen, setIsEditAddressOpen] = useState(false);
    const [addressForm, setAddressForm] = useState(buildAddressForm);
    const [isSubmittingAddress, setIsSubmittingAddress] = useState(false);

    useEffect(() => {
        setAddressForm(buildAddressForm());
        setIsEditAddressOpen(false);
    }, [order.id]);

    const handleUpdateAddress = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmittingAddress) return;
        setIsSubmittingAddress(true);
        router.patch(
            `/cs/orders/${order.order_number}/address`,
            addressForm,
            {
                preserveScroll: true,
                onSuccess: (p: any) => {
                    if (!p?.props?.flash?.error) {
                        setIsEditAddressOpen(false);
                    }
                },
                onError: (errs) => {
                    toast.error((Object.values(errs)[0] as string) || (isRtl ? 'يرجى التحقق من حقول العنوان.' : 'Please verify the address fields.'));
                },
                onFinish: () => {
                    setIsSubmittingAddress(false);
                },
            }
        );
    };

    return (
        <PanelLayout variant="cs">
            <Head title={isRtl ? `طلب ${order.order_number} - المعاينة` : `Order ${order.order_number} - Inspection`} />

            <div className="space-y-6">
                {/* Back Nav */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <Button variant="ghost" size="sm" asChild className="rounded-xl text-xs gap-1.5 font-bold cursor-pointer">
                        <Link href="/cs/orders">
                            {isRtl ? <ArrowRight className="size-3.5" /> : <ArrowLeft className="size-3.5" />}
                            <span>{isRtl ? 'العودة للبحث عن الطلبات' : 'Back to Order Lookup'}</span>
                        </Link>
                    </Button>

                    <div className="flex items-center gap-2">
                        {can_create_return && (
                            <Button asChild size="sm" className="rounded-xl text-xs font-bold gap-1.5 shadow-xs cursor-pointer">
                                <Link href={`/cs/orders/${order.order_number}/returns/create`}>
                                    <RotateCcw className="size-3.5" />
                                    <span>{isRtl ? 'إنشاء طلب إرجاع' : 'Create Return Request'}</span>
                                </Link>
                            </Button>
                        )}
                        {order.support_chats.length > 0 && (
                            <Button asChild size="sm" variant="outline" className="rounded-xl text-xs font-bold gap-1.5 border-amber-500/30 text-amber-600 dark:text-amber-400 cursor-pointer">
                                <Link href={`/cs/chats/${order.support_chats[0].id}`}>
                                    <MessageSquare className="size-3.5" />
                                    <span>{isRtl ? `فتح المحادثة المرتبطة (#${order.support_chats[0].id})` : `Open Related Chat (#${order.support_chats[0].id})`}</span>
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>

                {/* Top Order Overview Banner */}
                <div className="p-6 bg-card border border-border/80 rounded-3xl shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <span className="text-xs uppercase font-bold text-muted-foreground">{isRtl ? 'رقم الطلب:' : 'Order Number:'}</span>
                            <span className="font-mono font-black text-xl text-primary">{order.order_number}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {isRtl ? `تاريخ الطلب: ` : 'Placed on '}{new Date(order.created_at).toLocaleDateString(isRtl ? 'ar-EG' : undefined, {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                            })}
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        {getOrderStatusBadge(order.status)}
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left: Products & Linked Tickets */}
                    <div className="lg:col-span-8 space-y-6">
                        {/* Order Items Table */}
                        <div className="bg-card border border-border/80 rounded-3xl p-6 shadow-xs space-y-4">
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <Package className="size-4 text-primary" />
                                <span>{t('cs.order_items')} ({order.items.length})</span>
                            </h2>

                            <div className="divide-y divide-border/60">
                                {order.items.map((item) => (
                                    <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                                        <div className="space-y-1 flex-1 min-w-0">
                                            <h4 className="font-bold text-sm text-foreground truncate">
                                                {resolveBilingual(item.product_name, isRtl ? 'منتج' : 'Product')}
                                            </h4>
                                            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <div className="flex items-center gap-1">
                                                        <StoreIcon className="size-3 text-primary" />
                                                        <span className="font-semibold text-foreground">
                                                            {resolveBilingual(item.vendor?.name || item.store?.name, isRtl ? 'متجر' : 'Store')}
                                                        </span>
                                                    </div>
                                                    {(item.store?.id || item.vendor?.id) && (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            asChild
                                                            className="h-6 px-2 text-[10px] rounded-lg font-bold text-primary border-primary/25 hover:bg-primary/10 gap-1 cursor-pointer"
                                                        >
                                                            <Link
                                                                href={`/cs/orders/${order.order_number}/stores/${item.store?.id || item.vendor?.id}/chat`}
                                                                method="post"
                                                                as="button"
                                                            >
                                                                <MessageSquare className="size-2.5" />
                                                                <span>{isRtl ? 'محادثة التاجر' : 'Chat with Vendor'}</span>
                                                            </Link>
                                                        </Button>
                                                    )}
                                                </div>
                                                <span>•</span>
                                                <span>{isRtl ? 'الكمية: ' : 'Qty: '}{item.quantity}</span>
                                                <span>•</span>
                                                <span>{isRtl ? 'سعر الوحدة: ' : 'Unit: '}{format(item.price)}</span>
                                            </div>
                                        </div>

                                        <div className="text-end shrink-0">
                                            <span className="font-black text-sm text-foreground">
                                                {format(Number(item.price) * item.quantity)}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Linked Return Requests Section */}
                        <div className="bg-card border border-border/80 rounded-3xl p-6 shadow-xs space-y-4">
                            <div className="flex items-center justify-between">
                                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                    <RotateCcw className="size-4 text-primary" />
                                    <span>{t('cs.linked_returns', isRtl ? 'طلبات الإرجاع المرتبطة بهذا الطلب' : 'Return Requests Linked to this Order')} ({(order.return_requests || []).length})</span>
                                </h2>
                                {can_create_return && (
                                    <Button asChild size="sm" variant="outline" className="rounded-xl text-xs font-bold gap-1.5 h-8 cursor-pointer">
                                        <Link href={`/cs/orders/${order.order_number}/returns/create`}>
                                            <RotateCcw className="size-3" />
                                            <span>{isRtl ? 'إنشاء إرجاع' : 'Create Return'}</span>
                                        </Link>
                                    </Button>
                                )}
                            </div>

                            {(!order.return_requests || order.return_requests.length === 0) ? (
                                <p className="text-xs text-muted-foreground py-2">
                                    {t('cs.no_linked_returns', isRtl ? 'لم يتم إنشاء أي طلبات إرجاع لهذا الطلب حتى الآن.' : 'No return requests have been created for this order yet.')}
                                </p>
                            ) : (
                                <div className="space-y-2.5">
                                    {order.return_requests.map((ret) => (
                                        <Link
                                            key={ret.id}
                                            href={`/cs/returns/${ret.return_number}`}
                                            className="p-3.5 rounded-2xl bg-muted/30 border border-border/70 hover:bg-muted/60 transition-colors flex items-center justify-between gap-3 block group"
                                        >
                                            <div className="space-y-1">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-mono font-bold text-xs text-primary group-hover:underline" dir="ltr">
                                                        {ret.return_number}
                                                    </span>
                                                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-card border border-border">
                                                        {translateStatus(ret.status, isRtl)}
                                                    </span>
                                                    <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                                                        {translateResolution(ret.preferred_resolution, isRtl)}
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-muted-foreground">
                                                    {isRtl ? 'السبب: ' : 'Reason: '}<span className="font-medium text-foreground">{translateReturnReason(ret.reason, isRtl)}</span> • {isRtl ? 'تاريخ الطلب: ' : 'Requested '}{new Date(ret.requested_at).toLocaleDateString(isRtl ? 'ar-EG' : undefined)}
                                                </p>
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <span className="font-mono font-bold text-xs text-foreground">
                                                    {format(ret.refund_amount)}
                                                </span>
                                                <ExternalLink className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Linked Support Chats Section */}
                        <div className="bg-card border border-border/80 rounded-3xl p-6 shadow-xs space-y-4">
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <MessageSquare className="size-4 text-primary" />
                                <span>{isRtl ? `تذاكر الدعم المرتبطة بهذا الطلب (${order.support_chats.length})` : `Support Tickets Linked to this Order (${order.support_chats.length})`}</span>
                            </h2>

                            {order.support_chats.length === 0 ? (
                                <p className="text-xs text-muted-foreground py-2">
                                    {isRtl ? 'لم يتم فتح أي تذاكر دعم فني لهذا الطلب حتى الآن.' : 'No customer support tickets have been opened for this order yet.'}
                                </p>
                            ) : (
                                <div className="space-y-2.5">
                                    {order.support_chats.map((chat) => (
                                        <Link
                                            key={chat.id}
                                            href={`/cs/chats/${chat.id}`}
                                            className="p-3.5 rounded-2xl bg-muted/30 border border-border/70 hover:bg-muted/60 transition-colors flex items-center justify-between gap-3 block group"
                                        >
                                            <div>
                                                <div className="flex items-center gap-2 mb-0.5">
                                                    <span className="text-xs font-bold text-primary group-hover:underline">
                                                        {isRtl ? `تذكرة #${chat.id}: ${chat.subject}` : `Ticket #${chat.id}: ${chat.subject}`}
                                                    </span>
                                                    <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-card border border-border">
                                                        {translateStatus(chat.status, isRtl)}
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-muted-foreground">
                                                    {isRtl ? 'تاريخ الفتح: ' : 'Opened '}{new Date(chat.created_at).toLocaleDateString(isRtl ? 'ar-EG' : undefined)}
                                                </p>
                                            </div>

                                            <ExternalLink className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right: Customer & Financial Context */}
                    <div className="lg:col-span-4 space-y-6">
                        {/* Financial Breakdown */}
                        <div className="bg-card border border-border/80 rounded-3xl p-5 shadow-xs space-y-3">
                            <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                                <DollarSign className="size-4 text-primary" />
                                <span>{t('cs.order_summary')}</span>
                            </h3>

                            <div className="space-y-2 text-xs divide-y divide-border/40">
                                <div className="flex justify-between py-1">
                                    <span className="text-muted-foreground">{isRtl ? 'المجموع الفرعي:' : 'Subtotal:'}</span>
                                    <span className="font-semibold text-foreground">{format(order.subtotal)}</span>
                                </div>
                                <div className="flex justify-between py-1">
                                    <span className="text-muted-foreground">{isRtl ? 'رسوم الشحن:' : 'Shipping Fee:'}</span>
                                    <span className="font-semibold text-foreground">{format(order.shipping_fee)}</span>
                                </div>
                                {Number(order.discount) > 0 && (
                                    <div className="flex justify-between py-1 text-emerald-600">
                                        <span>{isRtl ? 'الخصم:' : 'Discount:'}</span>
                                        <span className="font-semibold">-{format(order.discount)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between py-1">
                                    <span className="text-muted-foreground">{isRtl ? 'الضريبة:' : 'Tax:'}</span>
                                    <span className="font-semibold text-foreground">{format(order.tax)}</span>
                                </div>
                                <div className="flex justify-between pt-2 text-sm">
                                    <span className="font-bold text-foreground">{isRtl ? 'الإجمالي الكلي:' : 'Grand Total:'}</span>
                                    <span className="font-black text-primary">{format(order.total)}</span>
                                </div>
                            </div>

                            <div className="pt-2 text-xs border-t border-border/50">
                                <div className="flex items-center justify-between text-muted-foreground">
                                    <span>{isRtl ? 'طريقة الدفع:' : 'Payment Method:'}</span>
                                    <span className="font-bold text-foreground uppercase">{translatePaymentMethod(order.payment_method, isRtl)}</span>
                                </div>
                                <div className="flex items-center justify-between text-muted-foreground mt-1">
                                    <span>{isRtl ? 'حالة الدفع:' : 'Payment Status:'}</span>
                                    <span className="font-bold text-foreground uppercase">{translateStatus(order.payment_status, isRtl)}</span>
                                </div>
                            </div>
                        </div>

                        {/* Customer Information */}
                        <div className="bg-card border border-border/80 rounded-3xl p-5 shadow-xs space-y-3">
                            <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                                <User className="size-4 text-primary" />
                                <span>{t('cs.order_customer')}</span>
                            </h3>

                            <div className="space-y-1.5 text-xs">
                                <div>
                                    <span className="text-muted-foreground block text-[11px]">{isRtl ? 'اسم العميل:' : 'Customer Name:'}</span>
                                    <span className="font-bold text-foreground">{order.user?.name || (isRtl ? 'طلب كزائر' : 'Guest Checkout')}</span>
                                </div>
                                <div>
                                    <span className="text-muted-foreground block text-[11px]">{isRtl ? 'البريد الإلكتروني:' : 'Email:'}</span>
                                    <span className="font-mono text-foreground">{order.user?.email || '—'}</span>
                                </div>
                                {order.user?.phone && (
                                    <div>
                                        <span className="text-muted-foreground block text-[11px]">{isRtl ? 'الهاتف:' : 'Phone:'}</span>
                                        <span className="font-mono text-foreground">{order.user.phone}</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Shipping Destination */}
                        <div className="bg-card border border-border/80 rounded-3xl p-5 shadow-xs space-y-3">
                            <div className="flex items-center justify-between">
                                <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                                    <MapPin className="size-4 text-primary" />
                                    <span>{isRtl ? 'عنوان الشحن' : 'Shipping Address'}</span>
                                </h3>
                                {(order.status === 'pending' || order.status === 'processing') && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => {
                                            setAddressForm(buildAddressForm());
                                            setIsEditAddressOpen(true);
                                        }}
                                        className="h-7 px-2.5 rounded-lg text-xs font-bold gap-1 border-primary/30 text-primary hover:bg-primary/10 cursor-pointer"
                                    >
                                        <Pencil className="size-3" />
                                        <span>{isRtl ? 'تعديل العنوان' : 'Edit Address'}</span>
                                    </Button>
                                )}
                            </div>

                            <div className="text-xs space-y-1 text-muted-foreground">
                                <p className="font-bold text-foreground">
                                    {shipping.recipient_name || shipping.full_name || shipping.name || order.user?.name}
                                </p>
                                <p>{shipping.address_line1 || shipping.address_line_1 || shipping.street_address || shipping.street}</p>
                                {shipping.address_line2 && <p>{shipping.address_line2}</p>}
                                <p>
                                    {[shipping.city, shipping.state || shipping.district, shipping.postal_code, shipping.country]
                                        .filter(Boolean)
                                        .join(', ')}
                                </p>
                                {(shipping.phone || order.user?.phone) && (
                                    <p className="font-mono pt-1 text-foreground" dir="ltr">
                                        {isRtl ? 'الهاتف: ' : 'Phone: '}{shipping.phone || order.user?.phone}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Edit Shipping Address Dialog */}
            <Dialog open={isEditAddressOpen} onOpenChange={setIsEditAddressOpen}>
                <DialogContent className="sm:max-w-md rounded-3xl">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-lg">
                            <MapPin className="size-5 text-primary" />
                            <span>{isRtl ? 'تعديل عنوان الشحن للطلب' : 'Edit Order Shipping Address'}</span>
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground">
                            {isRtl
                                ? `تحديث عنوان الشحن للطلب ${order.order_number}. مسموح لأن حالة الطلب ${translateStatus(order.status, true)}.`
                                : `Update the destination shipping address for order ${order.order_number}. Permitted because order status is ${translateStatus(order.status, false)}.`}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleUpdateAddress} className="space-y-3.5 pt-2">
                        <div className="space-y-1">
                            <Label htmlFor="rec-name" className="text-xs font-bold">
                                {isRtl ? 'اسم المستلم بالكامل' : 'Recipient Full Name'}
                            </Label>
                            <Input
                                id="rec-name"
                                value={addressForm.recipient_name}
                                onChange={(e) => setAddressForm({ ...addressForm, recipient_name: e.target.value })}
                                required
                                className="rounded-xl text-xs"
                            />
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="rec-phone" className="text-xs font-bold">
                                {isRtl ? 'رقم هاتف الاتصال' : 'Contact Phone Number'}
                            </Label>
                            <Input
                                id="rec-phone"
                                value={addressForm.phone}
                                onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                                required
                                className="rounded-xl text-xs font-mono"
                            />
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="rec-addr1" className="text-xs font-bold">
                                {isRtl ? 'سطر العنوان 1 (الشارع والمبنى)' : 'Address Line 1 (Street & Building)'}
                            </Label>
                            <Input
                                id="rec-addr1"
                                value={addressForm.address_line1}
                                onChange={(e) => setAddressForm({ ...addressForm, address_line1: e.target.value })}
                                required
                                className="rounded-xl text-xs"
                            />
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="rec-addr2" className="text-xs font-bold">
                                {isRtl ? 'سطر العنوان 2 (شقة / علامة مميزة)' : 'Address Line 2 (Apt / Suite / Landmark)'}
                            </Label>
                            <Input
                                id="rec-addr2"
                                value={addressForm.address_line2}
                                onChange={(e) => setAddressForm({ ...addressForm, address_line2: e.target.value })}
                                placeholder={isRtl ? 'اختياري' : 'Optional'}
                                className="rounded-xl text-xs"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <Label htmlFor="rec-city" className="text-xs font-bold">
                                    {isRtl ? 'المدينة' : 'City'}
                                </Label>
                                <Input
                                    id="rec-city"
                                    value={addressForm.city}
                                    onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                                    required
                                    className="rounded-xl text-xs"
                                />
                            </div>

                            <div className="space-y-1">
                                <Label htmlFor="rec-state" className="text-xs font-bold">
                                    {isRtl ? 'المحافظة / المنطقة' : 'State / Governorate'}
                                </Label>
                                <Input
                                    id="rec-state"
                                    value={addressForm.state}
                                    onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                                    className="rounded-xl text-xs"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <Label htmlFor="rec-postal" className="text-xs font-bold">
                                    {isRtl ? 'الرمز البريدي' : 'Postal / ZIP Code'}
                                </Label>
                                <Input
                                    id="rec-postal"
                                    value={addressForm.postal_code}
                                    onChange={(e) => setAddressForm({ ...addressForm, postal_code: e.target.value })}
                                    className="rounded-xl text-xs font-mono"
                                />
                            </div>

                            <div className="space-y-1">
                                <Label htmlFor="rec-country" className="text-xs font-bold">
                                    {isRtl ? 'الدولة' : 'Country'}
                                </Label>
                                <Input
                                    id="rec-country"
                                    value={addressForm.country}
                                    onChange={(e) => setAddressForm({ ...addressForm, country: e.target.value })}
                                    className="rounded-xl text-xs"
                                />
                            </div>
                        </div>

                        {errors && Object.keys(errors).length > 0 && (
                            <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-[11px] text-red-600">
                                {Object.values(errors).join(' • ')}
                            </div>
                        )}
                        <DialogFooter className="gap-2 sm:gap-0 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsEditAddressOpen(false)}
                                className="rounded-xl text-xs font-bold cursor-pointer"
                            >
                                {isRtl ? 'إلغاء' : 'Cancel'}
                            </Button>
                            <Button
                                type="submit"
                                disabled={isSubmittingAddress}
                                className="rounded-xl text-xs font-bold gap-1.5 cursor-pointer"
                            >
                                {isSubmittingAddress ? (
                                    <Loader2 className="size-3.5 animate-spin" />
                                ) : (
                                    <MapPin className="size-3.5" />
                                )}
                                <span>{isRtl ? 'حفظ العنوان الجديد' : 'Save New Address'}</span>
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </PanelLayout>
    );
}
