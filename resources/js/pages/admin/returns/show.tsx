import React from 'react';
import { Head, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { translateResolution, translateReturnReason, translateStatus } from '@/lib/labels';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
} from 'lucide-react';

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
        admin_notes?: string | null;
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

export default function AdminReturnShow({ returnRequest }: ReturnDetailsProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();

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
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    return (
        <PanelLayout variant="admin" title={isRtl ? `طلب إرجاع #${returnRequest.return_number}` : `Return #${returnRequest.return_number}`}>
            <Head title={isRtl ? `طلب إرجاع #${returnRequest.return_number} - لوحة الإدارة` : `Return #${returnRequest.return_number} - Admin Console`} />

            <div className="space-y-6 max-w-6xl mx-auto pb-12">
                {/* Header & Quick Action Buttons */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <Link
                                href="/admin/returns"
                                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-medium transition-colors"
                            >
                                {isRtl ? <ArrowRight className="size-3.5" /> : <ArrowLeft className="size-3.5" />}
                                <span>{isRtl ? 'العودة لطلبات الإرجاع' : 'Back to Returns'}</span>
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
                            {isRtl ? `تاريخ الطلب: ${new Date(returnRequest.requested_at || returnRequest.created_at).toLocaleString('ar-SA')}` : `Requested on ${new Date(returnRequest.requested_at || returnRequest.created_at).toLocaleString('en-US')}`}
                        </p>
                    </div>

                    {/* Vendor Managed Return Notice */}
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-muted/40 border border-border/60 text-xs text-muted-foreground">
                        <StoreIcon className="size-3.5 text-primary" />
                        <span>{isRtl ? 'قرارات الإرجاع والاسترداد تتم إدارتها بواسطة التاجر' : 'Return Decisions & Refunds Managed by Vendor'}</span>
                    </div>
                </div>

                {/* 3-Column Info Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Customer Info */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-3">
                        <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                            <User className="size-4 text-primary" />
                            <span>{isRtl ? 'معلومات العميل' : 'Customer Information'}</span>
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
                            <span>{isRtl ? 'معلومات المتجر' : 'Storefront Information'}</span>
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
                                    {returnRequest.store.email && (
                                        <div>
                                            <span className="font-semibold text-foreground">{isRtl ? 'البريد الإلكتروني:' : 'Email:'}</span> {returnRequest.store.email}
                                        </div>
                                    )}
                                    {returnRequest.store.phone && (
                                        <div>
                                            <span className="font-semibold text-foreground">{isRtl ? 'الهاتف:' : 'Phone:'}</span>{' '}
                                            <span dir="ltr" className="inline-block">{returnRequest.store.phone}</span>
                                        </div>
                                    )}
                                </>
                            ) : (
                                <div>{isRtl ? 'متجر غير معروف' : 'Unknown Storefront'}</div>
                            )}
                        </div>
                    </div>

                    {/* Associated Order */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-3">
                        <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                            <ShoppingCart className="size-4 text-primary" />
                            <span>{isRtl ? 'الطلب الأصلي' : 'Original Order'}</span>
                        </div>
                        <div className="text-xs space-y-1.5">
                            {returnRequest.order ? (
                                <>
                                    <div className="flex justify-between items-center">
                                        <span className="text-muted-foreground">{isRtl ? 'رقم الطلب:' : 'Order #:'}</span>
                                        <Link
                                            href={`/admin/orders/${returnRequest.order.order_number}`}
                                            className="font-mono font-bold text-primary hover:underline inline-flex items-center gap-1"
                                        >
                                            <span>#{returnRequest.order.order_number}</span>
                                            <ExternalLink className="size-3" />
                                        </Link>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">{isRtl ? 'حالة الطلب:' : 'Order Status:'}</span>
                                        <span className="font-medium text-foreground uppercase">{translateStatus(returnRequest.order.status, isRtl)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">{isRtl ? 'إجمالي الطلب:' : 'Order Total:'}</span>
                                        <span className="font-bold text-foreground">{format(returnRequest.order.total)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">{isRtl ? 'تاريخ الطلب:' : 'Order Date:'}</span>
                                        <span className="text-muted-foreground">{new Date(returnRequest.order.created_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')}</span>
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
                        <span>{isRtl ? 'مواصفات وأسباب الإرجاع' : 'Return Specifications & Reasoning'}</span>
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                        <div className="bg-muted/30 p-3 rounded-xl border border-border/50">
                            <div className="text-muted-foreground">{isRtl ? 'السبب الرئيسي' : 'Primary Reason'}</div>
                            <div className="font-bold text-foreground text-sm mt-0.5">
                                {translateReturnReason(returnRequest.reason, isRtl)}
                            </div>
                        </div>

                        <div className="bg-muted/30 p-3 rounded-xl border border-border/50">
                            <div className="text-muted-foreground">{isRtl ? 'الحل المفضل' : 'Preferred Resolution'}</div>
                            <div className="font-bold text-foreground text-sm mt-0.5">
                                {translateResolution(returnRequest.preferred_resolution, isRtl)}
                            </div>
                        </div>

                        <div className="bg-muted/30 p-3 rounded-xl border border-border/50">
                            <div className="text-muted-foreground">{isRtl ? 'الاسترداد المطلوب' : 'Requested Refund'}</div>
                            <div className="font-bold text-emerald-600 dark:text-emerald-400 text-sm mt-0.5">
                                {format(returnRequest.refund_amount)}
                            </div>
                        </div>

                        <div className="bg-muted/30 p-3 rounded-xl border border-border/50">
                            <div className="text-muted-foreground">{isRtl ? 'رقم التتبع' : 'Tracking Number'}</div>
                            <div className="font-mono font-bold text-foreground text-sm mt-0.5">
                                {returnRequest.tracking_number ? (
                                    <span dir="ltr" className="inline-block">{returnRequest.tracking_number} {returnRequest.shipping_carrier ? `(${returnRequest.shipping_carrier})` : ''}</span>
                                ) : (
                                    <span className="text-muted-foreground font-normal italic">{isRtl ? 'لم يُشحن بعد' : 'Not yet shipped'}</span>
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
                                <span className="font-bold">{isRtl ? 'ملاحظات التاجر:' : 'Vendor Notes:'}</span>{' '}
                                <span>{returnRequest.vendor_notes}</span>
                            </div>
                        )}

                        {returnRequest.admin_notes && (
                            <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs text-purple-700 dark:text-purple-300">
                                <span className="font-bold">{isRtl ? 'ملاحظات المسؤول:' : 'Administrator Notes:'}</span>{' '}
                                <span>{returnRequest.admin_notes}</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Returned Merchandise Table */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <div className="p-4 sm:p-5 border-b border-border/60">
                        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                            <Package className="size-4 text-primary" />
                            <span>{isRtl ? `المنتجات المرجعة (${returnRequest.items.length})` : `Returned Merchandise Items (${returnRequest.items.length})`}</span>
                        </h2>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-start">
                            <thead className="bg-muted/40 border-b border-border/60 text-muted-foreground font-semibold uppercase text-[11px]">
                                <tr>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'المنتج' : 'Product Item'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'الحالة' : 'Condition'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'الكمية' : 'Qty'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'السعر الأصلي' : 'Original Price'}</th>
                                    <th className="py-3 px-4 text-end">{isRtl ? 'المجموع الفرعي' : 'Line Subtotal'}</th>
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
                                                            SKU: {prod?.sku || 'N/A'}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4 text-center">
                                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-muted text-foreground border border-border">
                                                    {translateStatus(it.condition, isRtl)}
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
        </PanelLayout>
    );
}
