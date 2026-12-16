import React from 'react';
import { Head, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { PaginationBar } from '@/components/pagination-bar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    Truck,
    Package,
    CheckCircle2,
    Clock,
    ExternalLink,
    MapPin,
} from 'lucide-react';

interface ShipmentItem {
    id: number;
    carrier: string;
    carrier_service: string;
    tracking_number: string;
    awb_number: string;
    status: string;
    weight_kg: number | string;
    estimated_delivery_at?: string | null;
    created_at: string;
    order?: {
        id: number;
        order_number: string;
        status: string;
    } | null;
    store?: {
        id: number;
        name: { en: string; ar: string } | string;
        slug: string;
    } | null;
}

interface AdminShipmentsProps {
    shipments: {
        data: ShipmentItem[];
        current_page?: number;
        last_page?: number;
        total?: number;
        links: Array<{ url: string | null; label: string; active: boolean }>;
    };
    metrics: {
        total_shipments: number;
        in_transit: number;
        delivered: number;
        carrier_distribution: Record<string, number>;
    };
}

export default function AdminShipmentsIndex({ shipments, metrics }: AdminShipmentsProps) {
    const { resolveBilingual, isRtl } = useLocale();

    const formatShipmentStatus = (status: string) => {
        switch (status) {
            case 'delivered':
                return {
                    label: isRtl ? 'تم التوصيل' : 'Delivered',
                    className: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
                };
            case 'in_transit':
                return {
                    label: isRtl ? 'قيد النقل' : 'In Transit',
                    className: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
                };
            case 'out_for_delivery':
                return {
                    label: isRtl ? 'خرج للتوصيل' : 'Out for Delivery',
                    className: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
                };
            case 'picked_up':
                return {
                    label: isRtl ? 'تم الاستلام' : 'Picked Up',
                    className: 'bg-purple-500/10 text-purple-600 border-purple-500/20',
                };
            case 'label_created':
                return {
                    label: isRtl ? 'تم إنشاء البوليصة' : 'Label Created',
                    className: 'bg-muted text-muted-foreground',
                };
            case 'cancelled':
                return {
                    label: isRtl ? 'ملغي' : 'Cancelled',
                    className: 'bg-red-500/10 text-red-600 border-red-500/20',
                };
            case 'failed':
                return {
                    label: isRtl ? 'فشل التوصيل' : 'Delivery Failed',
                    className: 'bg-rose-500/10 text-rose-600 border-rose-500/20',
                };
            case 'failed_attempt':
                return {
                    label: isRtl ? 'محاولة توصيل فاشلة' : 'Failed Attempt',
                    className: 'bg-rose-500/10 text-rose-600 border-rose-500/20',
                };
            default:
                return {
                    label: status.replace(/_/g, ' '),
                    className: 'bg-muted text-muted-foreground',
                };
        }
    };

    return (
        <PanelLayout variant="admin" title={isRtl ? 'الخدمات اللوجستية وشحنات الطرود' : 'Courier Logistics & Parcel Shipments'}>
            <Head title={isRtl ? 'الشحنات والخدمات اللوجستية - بوابة الإدارة' : 'Shipments & Logistics - Admin Portal'} />

            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-bold flex items-center gap-2">
                        <Truck className="w-6 h-6 text-primary" />
                        {isRtl ? 'الخدمات اللوجستية والشحنات' : 'Courier Logistics & Shipments'}
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        {isRtl
                            ? 'تتبع تنفيذ طلبات شركات الشحن عبر أرامكس، دي إتش إل، سمسا، وفيديكس.'
                            : 'Track cross-carrier order fulfillment across Aramex, DHL, SMSA, and FedEx.'}
                    </p>
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-4 bg-card border rounded-xl shadow-sm flex items-center gap-3">
                        <div className="p-3 bg-primary/10 text-primary rounded-lg">
                            <Package className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground font-medium">
                                {isRtl ? 'إجمالي الشحنات' : 'Total Shipments'}
                            </div>
                            <div className="text-xl font-bold">{metrics.total_shipments}</div>
                        </div>
                    </div>

                    <div className="p-4 bg-card border rounded-xl shadow-sm flex items-center gap-3">
                        <div className="p-3 bg-amber-500/10 text-amber-600 rounded-lg">
                            <Truck className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground font-medium">
                                {isRtl ? 'قيد النقل' : 'In Transit'}
                            </div>
                            <div className="text-xl font-bold text-amber-600">{metrics.in_transit}</div>
                        </div>
                    </div>

                    <div className="p-4 bg-card border rounded-xl shadow-sm flex items-center gap-3">
                        <div className="p-3 bg-emerald-500/10 text-emerald-600 rounded-lg">
                            <CheckCircle2 className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground font-medium">
                                {isRtl ? 'تم التوصيل' : 'Delivered'}
                            </div>
                            <div className="text-xl font-bold text-emerald-600">{metrics.delivered}</div>
                        </div>
                    </div>

                    <div className="p-4 bg-card border rounded-xl shadow-sm flex items-center gap-3">
                        <div className="p-3 bg-blue-500/10 text-blue-600 rounded-lg">
                            <Clock className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground font-medium">
                                {isRtl ? 'شركات الشحن النشطة' : 'Active Carriers'}
                            </div>
                            <div className="text-sm font-semibold flex flex-wrap items-center gap-1.5 mt-0.5">
                                {Object.keys(metrics.carrier_distribution).length > 0 ? (
                                    Object.keys(metrics.carrier_distribution).map((c) => (
                                        <span key={c} className="uppercase text-[11px] bg-muted px-1.5 py-0.5 rounded font-mono">
                                            {c}
                                        </span>
                                    ))
                                ) : (
                                    <span className="text-xs text-muted-foreground font-normal">
                                        {isRtl ? 'لا توجد بيانات' : 'None active'}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Shipments Table */}
                <div className="bg-card border rounded-xl shadow-sm overflow-hidden">
                    <div className="p-4 border-b">
                        <h2 className="font-semibold text-base">
                            {isRtl ? 'شحنات السوق العالمي' : 'Global Marketplace Shipments'}
                        </h2>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-start">
                            <thead className="bg-muted/50 text-xs uppercase font-semibold text-muted-foreground">
                                <tr>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'رقم التتبع وبوليصة الشحن' : 'Tracking Number & AWB'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'شركة الشحن والخدمة' : 'Carrier & Service'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'رقم الطلب' : 'Order #'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'متجر البائع' : 'Vendor Store'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'الحالة' : 'Status'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'الوزن' : 'Weight'}</th>
                                    <th className="py-3 px-4 text-end">{isRtl ? 'إجراءات' : 'Actions'}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {shipments.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="text-center py-8 text-muted-foreground">
                                            {isRtl ? 'لا توجد شحنات مسجلة حالياً.' : 'No shipments found.'}
                                        </td>
                                    </tr>
                                ) : (
                                    shipments.data.map((s) => {
                                        const statusInfo = formatShipmentStatus(s.status);
                                        return (
                                            <tr key={s.id} className="hover:bg-muted/30">
                                                <td className="py-3 px-4 text-start">
                                                    <div className="font-mono font-bold text-foreground">
                                                        {s.tracking_number}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">
                                                        AWB: {s.awb_number}
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4 text-start">
                                                    <Badge className="uppercase font-bold text-[10px] bg-primary text-primary-foreground">
                                                        {s.carrier}
                                                    </Badge>
                                                    <div className="text-xs text-muted-foreground mt-0.5">
                                                        {isRtl ? (
                                                            s.carrier_service === 'Express Priority' ? 'أولوية التوصيل السريع'
                                                            : s.carrier_service === 'Worldwide Express' ? 'شحن دولي سريع'
                                                            : s.carrier_service === 'International Priority' ? 'أولوية دولية'
                                                            : s.carrier_service === 'Domestic First' ? 'محلي ممتاز'
                                                            : s.carrier_service
                                                        ) : s.carrier_service}
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4 font-mono font-semibold text-start">
                                                    {s.order ? (
                                                        <Link
                                                            href={`/admin/orders/${s.order.order_number}`}
                                                            className="inline-flex items-center gap-1.5 text-primary hover:underline group"
                                                            title={isRtl ? `عرض تفاصيل الطلب #${s.order.order_number}` : `View order #${s.order.order_number} details`}
                                                        >
                                                            <span dir="ltr">#{s.order.order_number}</span>
                                                            <ExternalLink className="size-3 text-muted-foreground group-hover:text-primary transition-colors" />
                                                        </Link>
                                                    ) : (
                                                        <span className="text-muted-foreground font-normal">{isRtl ? 'غير متوفر' : 'N/A'}</span>
                                                    )}
                                                </td>
                                                <td className="py-3 px-4 text-xs font-medium text-start">
                                                    {s.store ? (
                                                        <Link
                                                            href={`/admin/stores/${s.store.id}`}
                                                            className="text-foreground hover:text-primary hover:underline"
                                                            title={isRtl ? 'عرض تفاصيل المتجر' : 'View store details'}
                                                        >
                                                            {resolveBilingual(s.store.name)}
                                                        </Link>
                                                    ) : (
                                                        <span className="text-muted-foreground">{isRtl ? 'المتجر' : 'Store'}</span>
                                                    )}
                                                </td>
                                                <td className="py-3 px-4 text-start">
                                                    <Badge
                                                        variant="outline"
                                                        className={`text-xs capitalize ${statusInfo.className}`}
                                                    >
                                                        {statusInfo.label}
                                                    </Badge>
                                                </td>
                                                <td className="py-3 px-4 text-xs font-mono text-start">
                                                    {Number(s.weight_kg).toFixed(2)} {isRtl ? 'كجم' : 'KG'}
                                                </td>
                                                <td className="py-3 px-4 text-end">
                                                    <Button size="sm" variant="outline" asChild className="h-7 text-xs gap-1">
                                                        <a href={`/track/${s.tracking_number}`} target="_blank" rel="noopener noreferrer">
                                                            <span>{isRtl ? 'تتبع' : 'Track'}</span>
                                                            <ExternalLink className="w-3 h-3 text-muted-foreground" />
                                                        </a>
                                                    </Button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                    <PaginationBar data={shipments} itemLabel={{ en: 'shipments', ar: 'شحنة' }} />
                </div>
            </div>
        </PanelLayout>
    );
}
