import React from 'react';
import { Head, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { translatePaymentMethod, translateReturnReason, translateStatus } from '@/lib/labels';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    ShoppingCart,
    ArrowLeft,
    ArrowRight,
    User,
    MapPin,
    CreditCard,
    DollarSign,
    Package,
    Store as StoreIcon,
    Clock,
    Truck,
    CheckCircle2,
    XCircle,
    ExternalLink,
    RotateCcw,
    AlertCircle,
} from 'lucide-react';

interface OrderShowProps {
    order: {
        id: number;
        order_number: string;
        status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'declined';
        currency: string;
        subtotal: string | number;
        tax: string | number;
        shipping_fee: string | number;
        discount?: string | number;
        discount_amount?: string | number;
        wallet_balance_applied?: string | number;
        total: string | number;
        payment_method: string;
        payment_status: string;
        notes?: string | null;
        created_at: string;
        delivered_at?: string | null;
        user?: {
            id: number;
            name: string;
            email: string;
            phone?: string | null;
            created_at?: string;
        } | null;
        shipping_address?: {
            id?: number;
            full_name?: string;
            phone?: string;
            street?: string;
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
            fulfillment_status: string;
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
                user?: {
                    id: number;
                    name: string;
                    email: string;
                    phone?: string | null;
                } | null;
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
            items?: Array<{
                id: number;
                order_item?: {
                    product?: {
                        name: { en: string; ar: string } | string;
                        slug: string;
                    };
                };
            }>;
        }>;
    };
}

export default function AdminOrderShow({ order }: OrderShowProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'pending':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        <Clock className="size-3.5" />
                        <span>{isRtl ? 'قيد الانتظار' : 'Pending'}</span>
                    </span>
                );
            case 'processing':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                        <Package className="size-3.5" />
                        <span>{isRtl ? 'قيد التجهيز' : 'Processing'}</span>
                    </span>
                );
            case 'shipped':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                        <Truck className="size-3.5" />
                        <span>{isRtl ? 'تم الشحن' : 'Shipped'}</span>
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
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20">
                        <XCircle className="size-3.5" />
                        <span className="capitalize">{status === 'declined' ? (isRtl ? 'مرفوض' : 'Declined') : (isRtl ? 'ملغي' : 'Cancelled')}</span>
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-muted text-muted-foreground border border-border">
                        {status}
                    </span>
                );
        }
    };

    const getReturnStatusBadge = (status: string) => {
        switch (status) {
            case 'pending':
                return <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20">{isRtl ? 'قيد المراجعة' : 'Under Review'}</Badge>;
            case 'approved':
                return <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/20">{isRtl ? 'مقبول' : 'Approved'}</Badge>;
            case 'in_transit':
                return <Badge variant="outline" className="bg-purple-500/10 text-purple-600 border-purple-500/20">{isRtl ? 'قيد الشحن' : 'In Transit'}</Badge>;
            case 'received':
                return <Badge variant="outline" className="bg-cyan-500/10 text-cyan-600 border-cyan-500/20">{isRtl ? 'تم الاستلام' : 'Received'}</Badge>;
            case 'completed':
                return <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">{isRtl ? 'مكتمل ومسترد' : 'Completed & Refunded'}</Badge>;
            case 'rejected':
                return <Badge variant="outline" className="bg-red-500/10 text-red-600 border-red-500/20">{isRtl ? 'مرفوض' : 'Rejected'}</Badge>;
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    return (
        <PanelLayout variant="admin" title={isRtl ? `طلب #${order.order_number}` : `Order #${order.order_number}`}>
            <Head title={isRtl ? `طلب #${order.order_number} - لوحة الإدارة` : `Order #${order.order_number} - Admin Console`} />

            <div className="space-y-6 max-w-6xl mx-auto pb-12">
                {/* Top navigation & action bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <Link
                                href="/admin/orders"
                                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-medium transition-colors"
                            >
                                {isRtl ? <ArrowRight className="size-3.5" /> : <ArrowLeft className="size-3.5" />}
                                <span>{isRtl ? 'العودة للطلبات' : 'Back to Orders'}</span>
                            </Link>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                                <ShoppingCart className="size-6 text-primary" />
                                <span>{isRtl ? `طلب #${order.order_number}` : `Order #${order.order_number}`}</span>
                            </h1>
                            {getStatusBadge(order.status)}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {isRtl ? `تاريخ الطلب: ${new Date(order.created_at).toLocaleString()} • العملة: ${order.currency || 'USD'}` : `Placed on ${new Date(order.created_at).toLocaleString()} • Currency: ${order.currency || 'USD'}`}
                        </p>
                    </div>

                    {/* Status Note: Vendor Managed */}
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-muted/40 border border-border/60 text-xs text-muted-foreground">
                        <StoreIcon className="size-3.5 text-primary" />
                        <span>{isRtl ? 'تتم إدارة التجهيز وحالة الطلب بواسطة التاجر' : 'Fulfillment & Status Managed by Vendor'}</span>
                    </div>
                </div>

                {/* 3-Column Meta Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Customer Info */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-3">
                        <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                            <User className="size-4 text-primary" />
                            <span>{isRtl ? 'معلومات العميل' : 'Customer Information'}</span>
                        </div>
                        <div className="text-xs space-y-1.5 text-muted-foreground">
                            <div>
                                <span className="font-semibold text-foreground">{isRtl ? 'الاسم:' : 'Name:'}</span> {order.user?.name || (isRtl ? 'زائر' : 'Guest')}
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
                            <div className="text-[11px] text-muted-foreground/80 pt-1">
                                {isRtl ? 'معرّف الحساب: #' : 'User Account ID: #'}{order.user?.id || '—'}
                            </div>
                        </div>
                    </div>

                    {/* Shipping Address */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-3">
                        <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                            <MapPin className="size-4 text-primary" />
                            <span>{isRtl ? 'عنوان الشحن' : 'Shipping Address'}</span>
                        </div>
                        <div className="text-xs space-y-1 text-muted-foreground">
                            {order.shipping_address ? (
                                <>
                                    <div className="font-semibold text-foreground">
                                        {order.shipping_address.full_name || order.user?.name}
                                    </div>
                                    <div>{order.shipping_address.street}</div>
                                    <div>
                                        {[order.shipping_address.city, order.shipping_address.state, order.shipping_address.postal_code].filter(Boolean).join(', ')}
                                    </div>
                                    <div>{order.shipping_address.country}</div>
                                    {order.shipping_address.phone && (
                                        <div className="pt-1 text-[11px]">
                                            {isRtl ? 'الهاتف: ' : 'Phone: '}
                                            <span dir="ltr" className="inline-block">{order.shipping_address.phone}</span>
                                        </div>
                                    )}
                                </>
                            ) : (
                                <span className="text-muted-foreground italic">{isRtl ? 'لم يتم تحديد عنوان فعلي' : 'No physical address specified'}</span>
                            )}
                        </div>
                    </div>

                    {/* Payment & Financial Summary */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-3">
                        <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                            <CreditCard className="size-4 text-primary" />
                            <span>{isRtl ? 'الدفع والفواتير' : 'Payment & Billing'}</span>
                        </div>
                        <div className="text-xs space-y-1.5">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">{isRtl ? 'طريقة الدفع:' : 'Payment Method:'}</span>
                                <span className="font-semibold uppercase text-foreground">{translatePaymentMethod(order.payment_method, isRtl)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">{isRtl ? 'حالة الدفع:' : 'Payment Status:'}</span>
                                <span
                                    className={`font-bold capitalize ${
                                        order.payment_status === 'paid'
                                            ? 'text-emerald-600 dark:text-emerald-400'
                                            : order.payment_status === 'refunded' || order.payment_status === 'failed' || order.payment_status === 'partially_refunded'
                                            ? 'text-red-600 dark:text-red-400'
                                            : 'text-amber-600 dark:text-amber-400'
                                    }`}
                                >
                                    {translateStatus(order.payment_status, isRtl)}
                                </span>
                            </div>
                            <div className="flex justify-between pt-1 border-t border-border/60">
                                <span className="text-muted-foreground">{isRtl ? 'المجموع الفرعي:' : 'Subtotal:'}</span>
                                <span className="font-medium text-foreground">{format(order.subtotal)}</span>
                            </div>
                            {Number(order.tax || 0) > 0 && (
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{isRtl ? 'الضريبة:' : 'Tax:'}</span>
                                    <span className="font-medium text-foreground">{format(order.tax)}</span>
                                </div>
                            )}
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">{isRtl ? 'رسوم الشحن:' : 'Shipping Fee:'}</span>
                                <span className="font-medium text-foreground">{format(order.shipping_fee || 0)}</span>
                            </div>
                            {Number(order.discount ?? order.discount_amount ?? 0) > 0 && (
                                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                                    <span>{isRtl ? 'الخصم:' : 'Discount:'}</span>
                                    <span className="font-medium">-{format(order.discount ?? order.discount_amount ?? 0)}</span>
                                </div>
                            )}
                            {Number(order.wallet_balance_applied || 0) > 0 && (
                                <div className="flex justify-between text-primary">
                                    <span>{isRtl ? 'المستخدم من المحفظة:' : 'Wallet Applied:'}</span>
                                    <span className="font-medium">-{format(order.wallet_balance_applied || 0)}</span>
                                </div>
                            )}
                            <div className="flex justify-between font-bold text-sm pt-1 border-t border-border/80 text-foreground">
                                <span>{isRtl ? 'الإجمالي الكلي:' : 'Grand Total:'}</span>
                                <span className="text-primary">{format(order.total)}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Ordered Items Table */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <div className="p-4 sm:p-5 border-b border-border/60 flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <Package className="size-4 text-primary" />
                                <span>{isRtl ? `المنتجات المطلوبة (${order.items?.length || 0})` : `Ordered Items (${order.items?.length || 0})`}</span>
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                {isRtl ? 'منتجات يجري تجهيزها عبر متاجر التجار.' : 'Products fulfilled across vendor storefronts.'}
                            </p>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-start">
                            <thead className="bg-muted/40 border-b border-border/60 text-muted-foreground font-semibold uppercase text-[11px]">
                                <tr>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'المنتج' : 'Product'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'المتجر' : 'Storefront'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'سعر الوحدة' : 'Unit Price'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'الكمية' : 'Qty'}</th>
                                    <th className="py-3 px-4 text-end">{isRtl ? 'المجموع' : 'Line Total'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'حالة التجهيز' : 'Fulfillment'}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {order.items?.map((item) => {
                                    const productName = typeof item.product_name === 'object'
                                        ? resolveBilingual(item.product_name)
                                        : item.product_name;

                                    return (
                                        <tr key={item.id} className="hover:bg-muted/20 transition-colors">
                                            <td className="py-3.5 px-4">
                                                <div className="flex items-center gap-3">
                                                    {item.product?.thumbnail ? (
                                                        <img
                                                            src={item.product.thumbnail}
                                                            alt={productName}
                                                            className="size-10 rounded-lg object-cover border border-border/60 shrink-0"
                                                        />
                                                    ) : (
                                                        <div className="size-10 rounded-lg bg-muted flex items-center justify-center shrink-0 border border-border/60">
                                                            <Package className="size-5 text-muted-foreground" />
                                                        </div>
                                                    )}
                                                    <div>
                                                        {item.product?.slug ? (
                                                            <Link
                                                                href={`/products/${item.product.slug}`}
                                                                className="font-bold text-foreground hover:text-primary hover:underline inline-flex items-center gap-1 group"
                                                            >
                                                                <span>{productName}</span>
                                                                <ExternalLink className="size-3 text-muted-foreground group-hover:text-primary transition-colors" />
                                                            </Link>
                                                        ) : (
                                                            <span className="font-bold text-foreground">{productName}</span>
                                                        )}
                                                        <div className="text-[11px] text-muted-foreground">
                                                            SKU: {item.product?.sku || 'N/A'}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4 font-medium">
                                                {item.store ? (
                                                    <div className="flex flex-col gap-1">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <Link
                                                                href={`/admin/stores/${item.store.id}`}
                                                                className="inline-flex items-center gap-1.5 text-primary hover:underline font-semibold"
                                                                title={isRtl ? 'عرض المتجر في لوحة الإدارة' : 'View Store in Admin'}
                                                            >
                                                                <StoreIcon className="size-3.5 text-muted-foreground" />
                                                                <span>
                                                                    {typeof item.store.name === 'object'
                                                                        ? resolveBilingual(item.store.name)
                                                                        : item.store.name}
                                                                </span>
                                                            </Link>
                                                            {item.store.slug && (
                                                                <a
                                                                    href={`/stores/${item.store.slug}`}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="text-muted-foreground hover:text-primary transition-colors"
                                                                    title={isRtl ? 'فتح واجهة المتجر العامة' : 'Open Public Storefront'}
                                                                >
                                                                    <ExternalLink className="size-3" />
                                                                </a>
                                                            )}
                                                            {item.store.user && (
                                                                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground font-normal bg-muted/60 px-2 py-0.5 rounded-md border border-border/50">
                                                                    <User className="size-3 text-primary/70" />
                                                                    <span>{isRtl ? 'التاجر:' : 'Vendor:'} <strong className="font-semibold text-foreground">{item.store.user.name}</strong></span>
                                                                </span>
                                                            )}
                                                        </div>
                                                        {item.store.user?.email && (
                                                            <div className="text-[11px] text-muted-foreground ps-5">
                                                                {item.store.user.email}
                                                            </div>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <span className="text-muted-foreground">—</span>
                                                )}
                                            </td>
                                            <td className="py-3.5 px-4 text-center font-medium">
                                                {format(item.price)}
                                            </td>
                                            <td className="py-3.5 px-4 text-center font-bold">
                                                {item.quantity}
                                            </td>
                                            <td className="py-3.5 px-4 text-end font-bold text-foreground">
                                                {format(Number(item.price) * item.quantity)}
                                            </td>
                                            <td className="py-3.5 px-4 text-center">
                                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-muted text-muted-foreground border border-border">
                                                    {translateStatus(item.fulfillment_status, isRtl)}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Return Requests Section (if any) */}
                {order.return_requests && order.return_requests.length > 0 && (
                    <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                        <div className="p-4 sm:p-5 border-b border-border/60 flex items-center justify-between">
                            <div>
                                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                    <RotateCcw className="size-4 text-primary" />
                                    <span>{isRtl ? `طلبات الإرجاع (${order.return_requests.length})` : `Return Requests (${order.return_requests.length})`}</span>
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    {isRtl ? 'طلبات إرجاع مقدمة من العميل لمنتجات هذا الطلب.' : 'Returns initiated by the customer for items in this order.'}
                                </p>
                            </div>
                        </div>

                        <div className="divide-y divide-border/60">
                            {order.return_requests.map((ret) => (
                                <div key={ret.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <Link
                                                href={`/admin/returns/${ret.return_number}`}
                                                className="font-mono font-bold text-primary hover:underline inline-flex items-center gap-1"
                                            >
                                                <span>#{ret.return_number}</span>
                                                <ExternalLink className="size-3 text-muted-foreground" />
                                            </Link>
                                            {getReturnStatusBadge(ret.status)}
                                        </div>
                                        <div className="text-muted-foreground">
                                            {isRtl ? 'السبب: ' : 'Reason: '}<span className="font-medium text-foreground">{translateReturnReason(ret.reason, isRtl)}</span>
                                            {' • '}
                                            {isRtl ? 'تاريخ الطلب: ' : 'Requested on: '}{new Date(ret.requested_at || ret.created_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-4 justify-between sm:justify-end">
                                        <div className="text-start sm:text-end">
                                            <div className="text-[11px] text-muted-foreground">{isRtl ? 'مبلغ الاسترداد' : 'Refund Amount'}</div>
                                            <div className="font-bold text-sm text-emerald-600 dark:text-emerald-400">
                                                {format(ret.refund_amount)}
                                            </div>
                                        </div>
                                        <Button asChild size="sm" variant="outline" className="h-8 text-xs gap-1 cursor-pointer">
                                            <Link href={`/admin/returns/${ret.return_number}`}>
                                                <span>{isRtl ? 'معاينة الإرجاع' : 'Inspect Return'}</span>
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
