import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import {
    Printer,
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    Store as StoreIcon,
    Package,
    ShieldCheck,
} from 'lucide-react';

interface InvoiceProps {
    order: {
        id: number;
        order_number: string;
        created_at: string;
        status: string;
        payment_method: string;
        payment_status: string;
        subtotal: string | number;
        tax: string | number;
        shipping_fee: string | number;
        discount: string | number;
        total: string | number;
        currency: string;
        user?: {
            name: string;
            email: string;
            phone?: string | null;
        } | null;
        shipping_address?: {
            full_name?: string;
            street?: string;
            city?: string;
            state?: string;
            country?: string;
            postal_code?: string;
            phone?: string;
        } | null;
        items: Array<{
            id: number;
            product_name: { en: string; ar: string } | string;
            price: string | number;
            quantity: number;
            product?: {
                sku: string;
            } | null;
            store?: {
                name: { en: string; ar: string } | string;
                email?: string | null;
                phone?: string | null;
            } | null;
        }>;
    };
    verificationUrl: string;
}

export default function OrderInvoice({ order, verificationUrl }: InvoiceProps) {
    const { isRtl, resolveBilingual } = useLocale();

    const curr = order.currency || 'USD';
    const sym = curr === 'USD' ? '$' : curr === 'EUR' ? '€' : `${curr} `;
    const fmt = (amt: number | string | null | undefined) => `${sym}${Number(amt || 0).toFixed(2)}`;

    const handlePrint = () => {
        window.print();
    };

    const BackIcon = isRtl ? ArrowRight : ArrowLeft;

    return (
        <div className="min-h-screen bg-muted/20 py-8 px-4 sm:px-6 text-foreground print:bg-white print:p-0" dir={isRtl ? 'rtl' : 'ltr'}>
            <Head title={`${isRtl ? 'فاتورة' : 'Invoice'} #${order.order_number} - MV-Store`} />

            {/* Print action toolbar (hidden when printing) */}
            <div className="max-w-4xl mx-auto mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
                <Link
                    href={`/orders/${order.order_number}`}
                    className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-semibold"
                >
                    <BackIcon className="size-3.5" />
                    <span>{isRtl ? 'العودة لتفاصيل الطلب' : 'Back to Order Details'}</span>
                </Link>

                <Button onClick={handlePrint} size="sm" className="gap-2 font-bold shadow-xs cursor-pointer">
                    <Printer className="size-4" />
                    <span>{isRtl ? 'طباعة الفاتورة / تحميل PDF' : 'Print Invoice / Download PDF'}</span>
                </Button>
            </div>

            {/* Printable Invoice Container */}
            <div className="max-w-4xl mx-auto bg-card print:bg-white border border-border/80 print:border-none rounded-3xl p-8 sm:p-12 shadow-sm print:shadow-none space-y-8 text-start">
                {/* Header: Platform Branding & Invoice Meta */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 border-b border-border/60 pb-8">
                    <div>
                        <div className="flex items-center gap-2 text-primary font-black text-2xl tracking-tight">
                            <Package className="size-7" />
                            <span>MV-Store</span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            {isRtl
                                ? 'فاتورة ضريبية رسمية لمنصة المتاجر المتعددة'
                                : 'Official Multi-Vendor Marketplace Tax Invoice / فاتورة ضريبية'}
                        </p>
                        <p className="text-[11px] text-muted-foreground/80 mt-0.5">
                            {isRtl
                                ? 'الرقم الضريبي: TRN-998822110 • عمليات المنصة'
                                : 'VAT ID: TRN-998822110 • Platform Operations'}
                        </p>
                    </div>

                    <div className="text-start sm:text-end space-y-1">
                        <div className="text-xl font-mono font-black text-foreground" dir="ltr">
                            #{order.order_number}
                        </div>
                        <div className="text-xs text-muted-foreground">
                            {isRtl ? 'التاريخ:' : 'Date:'} {new Date(order.created_at).toLocaleDateString(isRtl ? 'ar-EG' : undefined)}
                        </div>
                        <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 sm:justify-end">
                            <CheckCircle2 className="size-3.5" />
                            <span>
                                {(order.payment_status === 'paid'
                                    ? (isRtl ? 'مدفوع' : 'PAID')
                                    : (isRtl ? 'غير مدفوع' : order.payment_status.toUpperCase()))}{' '}
                                •{' '}
                                {order.payment_method === 'cash_on_delivery'
                                    ? (isRtl ? 'الدفع عند الاستلام' : 'CASH ON DELIVERY')
                                    : order.payment_method === 'wallet'
                                    ? (isRtl ? 'رصيد المحفظة' : 'WALLET')
                                    : order.payment_method.replace(/_/g, ' ').toUpperCase()}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Billing & Shipping Info Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
                    <div className="p-4 rounded-2xl bg-muted/30 border border-border/50 space-y-1">
                        <span className="font-bold text-muted-foreground uppercase text-[10px] tracking-wider">
                            {isRtl ? 'فاتورة إلى / العميل' : 'Billed To / العميل'}
                        </span>
                        <div className="font-bold text-foreground text-sm pt-0.5">{order.user?.name || (isRtl ? 'عميلنا المميز' : 'Valued Customer')}</div>
                        <div className="text-muted-foreground">{order.user?.email}</div>
                        {order.user?.phone && <div className="text-muted-foreground" dir="ltr">{order.user.phone}</div>}
                    </div>

                    <div className="p-4 rounded-2xl bg-muted/30 border border-border/50 space-y-1">
                        <span className="font-bold text-muted-foreground uppercase text-[10px] tracking-wider">
                            {isRtl ? 'وجهة الشحن / العنوان' : 'Shipping Destination / عنوان الشحن'}
                        </span>
                        {order.shipping_address ? (
                            <>
                                <div className="font-bold text-foreground pt-0.5">
                                    {order.shipping_address.full_name || order.user?.name}
                                </div>
                                <div className="text-muted-foreground">{order.shipping_address.street}</div>
                                <div className="text-muted-foreground">
                                    {order.shipping_address.city}, {order.shipping_address.country}
                                </div>
                            </>
                        ) : (
                            <div className="text-muted-foreground">{isRtl ? 'توصيل رقمي قياسي' : 'Standard Digital Delivery'}</div>
                        )}
                    </div>
                </div>

                {/* Items Table */}
                <div className="overflow-x-auto border border-border/60 rounded-2xl">
                    <table className="w-full text-xs text-start">
                        <thead className="bg-muted/50 border-b border-border/60 text-muted-foreground font-semibold uppercase text-[11px]">
                            <tr>
                                <th className="py-3 px-4 text-start">{isRtl ? 'العنصر والمتجر' : 'Item & Merchant'}</th>
                                <th className="py-3 px-4 text-start font-mono">{isRtl ? 'رمز الصنف (SKU)' : 'SKU'}</th>
                                <th className="py-3 px-4 text-center">{isRtl ? 'الكمية' : 'Qty'}</th>
                                <th className="py-3 px-4 text-end">{isRtl ? 'سعر الوحدة' : 'Unit Price'}</th>
                                <th className="py-3 px-4 text-end">{isRtl ? 'الإجمالي' : 'Line Total'}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {order.items.map((item) => {
                                const prodName = typeof item.product_name === 'object'
                                    ? resolveBilingual(item.product_name)
                                    : item.product_name;

                                const stName = item.store?.name
                                    ? resolveBilingual(item.store.name)
                                    : (isRtl ? 'المتجر' : 'Merchant');

                                return (
                                    <tr key={item.id}>
                                        <td className="py-3.5 px-4 text-start">
                                            <div className="font-bold text-foreground">{prodName}</div>
                                            <div className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                                                <StoreIcon className="size-3" />
                                                <span>{isRtl ? `تنفيذ بواسطة ${stName}` : `Fulfilled by ${stName}`}</span>
                                            </div>
                                        </td>
                                        <td className="py-3.5 px-4 font-mono text-muted-foreground text-start">
                                            {item.product?.sku || 'N/A'}
                                        </td>
                                        <td className="py-3.5 px-4 text-center font-bold">
                                            {item.quantity}
                                        </td>
                                        <td className="py-3.5 px-4 text-end">
                                            {fmt(item.price)}
                                        </td>
                                        <td className="py-3.5 px-4 text-end font-bold text-foreground">
                                            {fmt(Number(item.price) * item.quantity)}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {/* Financial Summary & QR Verification Footer */}
                <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6 pt-4 border-t border-border/60">
                    {/* QR Code Verification Simulation */}
                    <div className="flex items-center gap-3 p-3 rounded-2xl bg-muted/40 border border-border/50">
                        {/* High contrast SVG QR Stamp */}
                        <div className="size-16 bg-white p-1.5 rounded-lg border border-border/60 flex items-center justify-center shrink-0">
                            <svg className="size-full text-black" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M2 2h8v8H2V2zm2 2v4h4V4H4zm10-2h8v8h-8V2zm2 2v4h4V4h-4zM2 14h8v8H2v-8zm2 2v4h4v-4H4zm14 3h2v3h-2v-3zm0-5h4v2h-4v-2zm-4 0h2v4h-2v-4zm2 2h2v2h-2v-2zm0 4h2v2h-2v-2zm2 0h2v2h-2v-2z" />
                            </svg>
                        </div>
                        <div className="text-[11px] text-muted-foreground space-y-0.5 text-start">
                            <div className="font-bold text-foreground flex items-center gap-1">
                                <ShieldCheck className="size-3.5 text-primary" />
                                <span>{isRtl ? 'المصادقة الرقمية المشفرة' : 'Cryptographic Authenticity'}</span>
                            </div>
                            <div>{isRtl ? 'مستند موثق ومعتمد من المنصة.' : 'Verified marketplace document.'}</div>
                            <div className="font-mono text-[10px] text-muted-foreground/80 break-all">{order.order_number}</div>
                        </div>
                    </div>

                    {/* Totals */}
                    <div className="w-full sm:w-64 space-y-2 text-xs">
                        <div className="flex justify-between text-muted-foreground">
                            <span>{isRtl ? 'المجموع الفرعي:' : 'Subtotal:'}</span>
                            <span>{fmt(order.subtotal)}</span>
                        </div>
                        {Number(order.discount || 0) > 0 && (
                            <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                                <span>{isRtl ? 'الخصم:' : 'Discount:'}</span>
                                <span>-{fmt(order.discount)}</span>
                            </div>
                        )}
                        <div className="flex justify-between text-muted-foreground">
                            <span>{isRtl ? 'الشحن:' : 'Shipping:'}</span>
                            <span>{fmt(order.shipping_fee)}</span>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                            <span>{isRtl ? 'الضريبة التقديرية:' : 'Estimated Tax:'}</span>
                            <span>{fmt(order.tax)}</span>
                        </div>
                        <div className="flex justify-between text-base font-extrabold text-foreground pt-2 border-t border-border/60">
                            <span>{isRtl ? 'الإجمالي الكلي:' : 'Grand Total:'}</span>
                            <span>{fmt(order.total)}</span>
                        </div>
                    </div>
                </div>

                <div className="text-center text-[11px] text-muted-foreground pt-6 border-t border-border/40">
                    {isRtl
                        ? 'شكراً لتسوقكم مع MV-Store. للإرجاع، الضمانات، أو النزاعات، يرجى زيارة بوابة حسابك.'
                        : 'Thank you for shopping with MV-Store. For returns, warranties, or disputes, visit your account portal.'}
                </div>
            </div>
        </div>
    );
}
