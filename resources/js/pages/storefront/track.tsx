import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
    Truck,
    Search,
    Package,
    CheckCircle2,
    Clock,
    MapPin,
    AlertCircle,
} from 'lucide-react';

interface TrackingEvent {
    status: string;
    description: string;
    location?: string;
    timestamp: string;
}

interface ShipmentData {
    id: number;
    carrier: string;
    carrier_service: string;
    tracking_number: string;
    awb_number: string;
    status: string;
    weight_kg: number | string;
    estimated_delivery_at?: string | null;
    shipped_at?: string | null;
    delivered_at?: string | null;
    sender_address?: {
        name?: string;
        city?: string;
        country?: string;
    } | null;
    recipient_address?: {
        name?: string;
        city?: string;
        country?: string;
    } | null;
    tracking_history?: TrackingEvent[] | null;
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

interface OrderTrackingProps {
    trackingNumber?: string | null;
    shipment?: ShipmentData | null;
}

export default function OrderTrackingPage({ trackingNumber = '', shipment }: OrderTrackingProps) {
    const { resolveBilingual, isRtl } = useLocale();
    const [query, setQuery] = useState(trackingNumber || '');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (query.trim()) {
            router.get(`/track/${encodeURIComponent(query.trim())}`);
        }
    };

    const steps = [
        { key: 'label_created', label: isRtl ? 'تم إنشاء البوليصة' : 'Label Created' },
        { key: 'picked_up', label: isRtl ? 'تم الاستلام' : 'Picked Up' },
        { key: 'in_transit', label: isRtl ? 'قيد النقل' : 'In Transit' },
        { key: 'out_for_delivery', label: isRtl ? 'خرج للتوصيل' : 'Out for Delivery' },
        { key: 'delivered', label: isRtl ? 'تم التوصيل' : 'Delivered' },
    ];

    const getStepIndex = (status?: string) => {
        switch (status) {
            case 'label_created': return 0;
            case 'picked_up': return 1;
            case 'in_transit': return 2;
            case 'out_for_delivery': return 3;
            case 'delivered': return 4;
            default: return 0;
        }
    };

    const formatEventStatus = (status: string) => {
        switch (status) {
            case 'label_created': return isRtl ? 'تم إنشاء بوليصة الشحن الإلكترونية' : 'Label Created';
            case 'picked_up': return isRtl ? 'تم استلام الشحنة من التاجر' : 'Picked Up';
            case 'in_transit': return isRtl ? 'الشحنة قيد النقل بين المراكز' : 'In Transit';
            case 'out_for_delivery': return isRtl ? 'الشحنة مع مندوب التوصيل' : 'Out for Delivery';
            case 'delivered': return isRtl ? 'تم توصيل الشحنة بنجاح' : 'Delivered';
            default: return status.replace(/_/g, ' ');
        }
    };

    const currentStepIdx = getStepIndex(shipment?.status);

    return (
        <StorefrontLayout>
            <Head
                title={
                    shipment
                        ? `${isRtl ? 'تتبع الشحنة' : 'Track Package'} ${shipment.tracking_number}`
                        : isRtl
                        ? 'تتبع شحنتك - المتجر'
                        : 'Track Your Shipment - Storefront'
                }
            />

            <div className="max-w-4xl mx-auto px-4 py-8 sm:py-12 space-y-8">
                {/* Search Bar Header */}
                <div className="text-center space-y-3">
                    <div className="inline-flex items-center justify-center p-3 bg-primary/10 text-primary rounded-2xl mb-1">
                        <Truck className="size-8" />
                    </div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
                        {isRtl ? 'التتبع الحي والمباشر لشحنات الطرود' : 'Live Courier Package Tracking'}
                    </h1>
                    <p className="text-sm text-muted-foreground max-w-lg mx-auto">
                        {isRtl
                            ? 'تتبع شحناتك في الوقت الفعلي عبر أرامكس، دي إتش إل، سمسا، وفيديكس مع تحديثات المعالم المباشرة.'
                            : 'Track your shipments across DHL, Aramex, SMSA, and FedEx with live real-time milestone updates.'}
                    </p>

                    <form onSubmit={handleSearch} className="max-w-md mx-auto flex items-center gap-2 mt-4">
                        <div className="relative flex-1">
                            <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                            <Input
                                className="ps-9 h-11 text-sm bg-card border-border/80 rounded-xl"
                                placeholder={isRtl ? 'أدخل رقم التتبع أو بوليصة الشحن AWB...' : 'Enter Tracking Number or AWB...'}
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                            />
                        </div>
                        <Button type="submit" className="h-11 px-5 rounded-xl font-semibold">
                            {isRtl ? 'تتبع' : 'Track'}
                        </Button>
                    </form>
                </div>

                {/* Shipment Result */}
                {shipment ? (
                    <div className="bg-card border rounded-2xl p-6 sm:p-8 shadow-sm space-y-8">
                        {/* Top Details Banner */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b">
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <Badge className="uppercase font-bold tracking-wider text-xs bg-primary text-primary-foreground">
                                        {shipment.carrier}
                                    </Badge>
                                    <span className="text-xs text-muted-foreground">{shipment.carrier_service}</span>
                                </div>
                                <h2 className="text-xl font-mono font-extrabold text-foreground tracking-wide">
                                    {shipment.tracking_number}
                                </h2>
                                <div className="text-xs text-muted-foreground mt-0.5">
                                    {isRtl ? 'بوليصة الشحن: ' : 'Air Waybill: '}
                                    <span className="font-mono">{shipment.awb_number}</span>
                                    {shipment.order && (
                                        <span className="ms-3">
                                            {isRtl ? 'الطلب: ' : 'Order: '}
                                            <strong>#{shipment.order.order_number}</strong>
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="text-start sm:text-end">
                                <span className="text-xs text-muted-foreground">{isRtl ? 'الحالة' : 'Status'}</span>
                                <div className="text-lg font-bold capitalize text-primary">
                                    {steps.find((s) => s.key === shipment.status)?.label || shipment.status.replace(/_/g, ' ')}
                                </div>
                                {shipment.estimated_delivery_at && (
                                    <div className="text-xs text-muted-foreground mt-0.5">
                                        {isRtl ? 'موعد التسليم المتوقع: ' : 'Est. Delivery: '}
                                        {new Date(shipment.estimated_delivery_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Interactive Step Progress Bar */}
                        <div className="py-2">
                            <div className="relative flex justify-between items-center">
                                <div className="absolute top-1/2 start-0 end-0 -translate-y-1/2 h-1 bg-muted -z-0">
                                    <div
                                        className="h-full bg-primary transition-all duration-500"
                                        style={{ width: `${(currentStepIdx / (steps.length - 1)) * 100}%` }}
                                    />
                                </div>

                                {steps.map((st, idx) => {
                                    const isDone = idx <= currentStepIdx;
                                    const isCurrent = idx === currentStepIdx;

                                    return (
                                        <div key={st.key} className="flex flex-col items-center relative z-10">
                                            <div
                                                className={`size-8 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                                                    isDone
                                                        ? 'bg-primary text-primary-foreground ring-4 ring-primary/20'
                                                        : 'bg-muted text-muted-foreground border'
                                                }`}
                                            >
                                                {isDone ? <CheckCircle2 className="size-4" /> : idx + 1}
                                            </div>
                                            <span
                                                className={`text-[11px] mt-2 font-medium hidden sm:block ${
                                                    isCurrent ? 'text-primary font-bold' : isDone ? 'text-foreground' : 'text-muted-foreground'
                                                }`}
                                            >
                                                {st.label}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Addresses Info */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-muted/40 rounded-xl text-xs">
                            <div className="space-y-1">
                                <span className="text-muted-foreground font-semibold uppercase text-[10px]">
                                    {isRtl ? 'المصدر / الشاحن' : 'Origin / Shipper'}
                                </span>
                                <div className="font-bold text-foreground">
                                    {shipment.store
                                        ? resolveBilingual(shipment.store.name)
                                        : shipment.sender_address?.name || (isRtl ? 'تاجر معتمد' : 'Authorized Merchant')}
                                </div>
                                <div className="text-muted-foreground">
                                    {shipment.sender_address?.city || (isRtl ? 'الرياض' : 'Riyadh')},{' '}
                                    {shipment.sender_address?.country || (isRtl ? 'المملكة العربية السعودية' : 'Saudi Arabia')}
                                </div>
                            </div>

                            <div className="space-y-1">
                                <span className="text-muted-foreground font-semibold uppercase text-[10px]">
                                    {isRtl ? 'الوجهة / المستلم' : 'Destination / Recipient'}
                                </span>
                                <div className="font-bold text-foreground">
                                    {shipment.recipient_address?.name || (isRtl ? 'العميل' : 'Customer')}
                                </div>
                                <div className="text-muted-foreground">
                                    {shipment.recipient_address?.city || (isRtl ? 'مركز التوزيع' : 'Destination Hub')},{' '}
                                    {shipment.recipient_address?.country || (isRtl ? 'المملكة العربية السعودية' : 'Saudi Arabia')}
                                </div>
                            </div>
                        </div>

                        {/* Detailed Timeline Events */}
                        <div className="space-y-3">
                            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                                <Clock className="size-4 text-primary" />
                                <span>{isRtl ? 'سجل المحطات والمراحل' : 'Tracking Timeline Milestones'}</span>
                            </h3>

                            <div className="space-y-4 border-s-2 border-primary/30 ps-4 ms-2">
                                {shipment.tracking_history && shipment.tracking_history.length > 0 ? (
                                    shipment.tracking_history.slice().reverse().map((ev, i) => (
                                        <div key={i} className="relative space-y-1">
                                            <div className="absolute -start-[23px] top-1 size-3 rounded-full bg-primary ring-4 ring-background" />
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs">
                                                <span className="font-bold text-foreground capitalize">
                                                    {formatEventStatus(ev.status)}
                                                </span>
                                                <span className="text-muted-foreground text-[11px]">
                                                    {new Date(ev.timestamp).toLocaleString(isRtl ? 'ar-SA' : 'en-US')}
                                                </span>
                                            </div>
                                            <p className="text-xs text-muted-foreground">{ev.description}</p>
                                            {ev.location && (
                                                <div className="text-[11px] text-primary/80 flex items-center gap-1">
                                                    <MapPin className="size-3" />
                                                    <span>{ev.location}</span>
                                                </div>
                                            )}
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-xs text-muted-foreground italic">
                                        {isRtl
                                            ? 'تم إنشاء بوليصة الشحن الإلكترونية. في انتظار استلام مندوب شركة الشحن.'
                                            : 'Electronic label generated. Courier carrier pickup pending.'}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ) : trackingNumber ? (
                    <div className="text-center py-12 bg-card border rounded-2xl p-8 text-muted-foreground space-y-3">
                        <AlertCircle className="size-10 mx-auto text-amber-500 opacity-60" />
                        <h3 className="font-bold text-base text-foreground">
                            {isRtl ? 'لم يتم العثور على سجل تتبع' : 'No tracking record found'}
                        </h3>
                        <p className="text-xs max-w-sm mx-auto">
                            {isRtl
                                ? `لم نتمكن من العثور على شحنة نشطة برقم "${trackingNumber}". يرجى التحقق من الرقم أو مراجعة المتجر.`
                                : `We couldn't find active shipment details for "${trackingNumber}". Please check the number or verify with the vendor.`}
                        </p>
                    </div>
                ) : null}
            </div>
        </StorefrontLayout>
    );
}
