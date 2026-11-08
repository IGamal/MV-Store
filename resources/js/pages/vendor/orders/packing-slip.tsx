import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import {
    Printer,
    ArrowLeft,
    Package,
    Store as StoreIcon,
    MapPin,
    Calendar,
} from 'lucide-react';

interface PackingSlipProps {
    order: {
        id: number;
        order_number: string;
        created_at: string;
        shipping_address?: {
            full_name?: string;
            street?: string;
            city?: string;
            state?: string;
            country?: string;
            postal_code?: string;
            phone?: string;
        } | null;
        user?: {
            name: string;
            email: string;
            phone?: string | null;
        } | null;
        items: Array<{
            id: number;
            product_name: { en: string; ar: string } | string;
            price: string | number;
            quantity: number;
            fulfillment_status: string;
            product?: {
                sku: string;
            } | null;
            store?: {
                name: { en: string; ar: string } | string;
                address?: string | null;
                phone?: string | null;
            } | null;
        }>;
    };
}

export default function VendorPackingSlip({ order }: PackingSlipProps) {
    const { resolveBilingual } = useLocale();

    return (
        <div className="min-h-screen bg-muted/20 py-8 px-4 sm:px-6 text-foreground print:bg-white print:p-0">
            <Head title={`Packing Slip #${order.order_number} - Vendor`} />

            <div className="max-w-4xl mx-auto mb-6 flex items-center justify-between no-print">
                <Link
                    href={`/vendor/orders/${order.order_number}`}
                    className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-semibold"
                >
                    <ArrowLeft className="size-3.5" />
                    <span>Back to Vendor Order</span>
                </Link>

                <Button onClick={() => window.print()} size="sm" className="gap-2 font-bold shadow-xs">
                    <Printer className="size-4" />
                    <span>Print Packing Slip</span>
                </Button>
            </div>

            <div className="max-w-4xl mx-auto bg-card print:bg-white border border-border/80 print:border-none rounded-3xl p-8 sm:p-12 shadow-sm print:shadow-none space-y-8">
                <div className="flex justify-between items-start border-b border-border/60 pb-6">
                    <div>
                        <div className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <Package className="size-5 text-primary" />
                            <span>Merchant Fulfillment Packing Slip</span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            Warehouse dispatch manifest & parcel insert
                        </p>
                    </div>
                    <div className="text-end">
                        <div className="text-lg font-mono font-bold text-foreground">
                            #{order.order_number}
                        </div>
                        <div className="text-xs text-muted-foreground">
                            Order Date: {new Date(order.created_at).toLocaleDateString()}
                        </div>
                    </div>
                </div>

                <div className="p-4 rounded-2xl bg-muted/30 border border-border/50 text-xs space-y-1">
                    <div className="font-bold text-muted-foreground uppercase text-[10px] tracking-wider flex items-center gap-1">
                        <MapPin className="size-3 text-primary" />
                        <span>Ship To Customer</span>
                    </div>
                    <div className="font-bold text-foreground text-sm pt-0.5">
                        {order.shipping_address?.full_name || order.user?.name}
                    </div>
                    <div className="text-muted-foreground">{order.shipping_address?.street}</div>
                    <div className="text-muted-foreground">
                        {order.shipping_address?.city}, {order.shipping_address?.country}
                    </div>
                    {order.shipping_address?.phone && (
                        <div className="text-muted-foreground">Contact: {order.shipping_address.phone}</div>
                    )}
                </div>

                <div className="border border-border/60 rounded-2xl overflow-hidden">
                    <table className="w-full text-xs text-start">
                        <thead className="bg-muted/50 border-b border-border/60 text-muted-foreground font-semibold uppercase text-[11px]">
                            <tr>
                                <th className="py-3 px-4 text-start">Item Description</th>
                                <th className="py-3 px-4 text-start font-mono">SKU</th>
                                <th className="py-3 px-4 text-center">Fulfill Qty</th>
                                <th className="py-3 px-4 text-center">Verification Check</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {order.items.map((item) => {
                                const prodName = typeof item.product_name === 'object'
                                    ? resolveBilingual(item.product_name)
                                    : item.product_name;

                                return (
                                    <tr key={item.id}>
                                        <td className="py-3.5 px-4 font-bold text-foreground">
                                            {prodName}
                                        </td>
                                        <td className="py-3.5 px-4 font-mono text-muted-foreground">
                                            {item.product?.sku || 'N/A'}
                                        </td>
                                        <td className="py-3.5 px-4 text-center font-bold text-sm">
                                            {item.quantity}
                                        </td>
                                        <td className="py-3.5 px-4 text-center">
                                            <div className="size-5 border-2 border-border rounded-md mx-auto" />
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                <div className="pt-6 border-t border-border/40 text-[11px] text-muted-foreground flex justify-between items-center">
                    <span>Packed by Merchant Handler: ____________________</span>
                    <span>Date: ____________________</span>
                </div>
            </div>
        </div>
    );
}
