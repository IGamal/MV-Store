import React from 'react';
import { Head, Link, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
    CheckCircle2,
    XCircle,
    ExternalLink,
    RotateCcw,
    DollarSign,
    PackageCheck,
    Loader2,
} from 'lucide-react';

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
            fulfillment_status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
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
}

export default function VendorOrderShow({ order }: VendorOrderShowProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const [processingItem, setProcessingItem] = React.useState<{ id: number; action: string } | null>(null);

    const updateStatus = (itemId: number, action: 'accept' | 'decline' | 'ship' | 'deliver') => {
        if (processingItem) return;
        setProcessingItem({ id: itemId, action });
        router.patch(`/vendor/orders/${itemId}/${action}`, {}, {
            preserveScroll: true,
            onFinish: () => setProcessingItem(null),
        });
    };

    const totalVendorEarnings = order.items.reduce((acc, it) => acc + Number(it.vendor_earning || 0), 0);
    const totalItemsRevenue = order.items.reduce((acc, it) => acc + Number(it.price) * it.quantity, 0);

    const getFulfillmentBadge = (status: string) => {
        switch (status) {
            case 'pending':
                return (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 gap-1">
                        <Clock className="size-3" />
                        <span>Pending</span>
                    </Badge>
                );
            case 'processing':
                return (
                    <Badge variant="outline" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 gap-1">
                        <Package className="size-3" />
                        <span>Processing</span>
                    </Badge>
                );
            case 'shipped':
                return (
                    <Badge variant="outline" className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20 gap-1">
                        <Truck className="size-3" />
                        <span>Shipped</span>
                    </Badge>
                );
            case 'delivered':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 gap-1">
                        <CheckCircle2 className="size-3" />
                        <span>Delivered</span>
                    </Badge>
                );
            case 'cancelled':
            case 'declined':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20 gap-1">
                        <XCircle className="size-3" />
                        <span className="capitalize">{status}</span>
                    </Badge>
                );
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    return (
        <PanelLayout variant="vendor" title={`Order #${order.order_number}`}>
            <Head title={`Order #${order.order_number} - Vendor Portal`} />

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
                                <span>Back to Customer Orders</span>
                            </Link>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                                <ShoppingCart className="size-6 text-primary" />
                                <span>Order #{order.order_number}</span>
                            </h1>
                            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 uppercase">
                                Overall Order: {order.status}
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Placed by customer on {new Date(order.created_at).toLocaleString()}
                        </p>
                    </div>
                </div>

                {/* 3-Column Info Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Customer Info */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-3">
                        <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                            <User className="size-4 text-primary" />
                            <span>Customer Information</span>
                        </div>
                        <div className="text-xs space-y-1.5 text-muted-foreground">
                            <div>
                                <span className="font-semibold text-foreground">Name:</span> {order.user?.name || 'Customer'}
                            </div>
                            <div>
                                <span className="font-semibold text-foreground">Email:</span> {order.user?.email || '—'}
                            </div>
                            {order.user?.phone && (
                                <div>
                                    <span className="font-semibold text-foreground">Phone:</span> {order.user.phone}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Shipping Address */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-3">
                        <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                            <MapPin className="size-4 text-primary" />
                            <span>Delivery Destination</span>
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
                                        <div className="pt-1 text-[11px]">Phone: {order.shipping_address.phone}</div>
                                    )}
                                </>
                            ) : (
                                <span className="text-muted-foreground italic">Standard digital / store fulfillment</span>
                            )}
                        </div>
                    </div>

                    {/* Financial Summary */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-3">
                        <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                            <DollarSign className="size-4 text-primary" />
                            <span>Vendor Payout Summary</span>
                        </div>
                        <div className="text-xs space-y-1.5">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Store Items Gross:</span>
                                <span className="font-medium text-foreground">${totalItemsRevenue.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Items Count:</span>
                                <span className="font-medium text-foreground">{order.items.length} product(s)</span>
                            </div>
                            <div className="flex justify-between font-bold text-sm pt-2 border-t border-border/80 text-foreground">
                                <span>Your Net Payout:</span>
                                <span className="text-emerald-600 dark:text-emerald-400">${totalVendorEarnings.toFixed(2)}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Vendor Items & Inline Fulfillment Actions */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <div className="p-4 sm:p-5 border-b border-border/60">
                        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                            <Package className="size-4 text-primary" />
                            <span>Items to Fulfill ({order.items.length})</span>
                        </h2>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            Process, pack, and mark order items as shipped or delivered directly.
                        </p>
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
                                                <span>SKU: <strong className="text-foreground">{it.product?.sku || 'N/A'}</strong></span>
                                                <span>Quantity: <strong className="text-foreground">{it.quantity}</strong></span>
                                                <span>Unit Price: <strong>${Number(it.price).toFixed(2)}</strong></span>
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
                                            <div className="text-[11px] text-muted-foreground">Your Net Payout:</div>
                                            <div className="font-bold text-base text-emerald-600 dark:text-emerald-400">
                                                ${Number(it.vendor_earning).toFixed(2)}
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
                                                        <span>Accept</span>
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
                                                        <span>Decline</span>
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
                                                    <span>Mark as Shipped</span>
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
                                                    <span>Mark as Delivered</span>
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
                                <span>Associated Return Requests ({order.return_requests.length})</span>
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
                                            <Badge variant="outline" className="capitalize">{ret.status}</Badge>
                                        </div>
                                        <div className="text-muted-foreground">
                                            Reason: <span className="font-medium text-foreground capitalize">{ret.reason.replace(/_/g, ' ')}</span>
                                            {' • '}
                                            Requested on: {new Date(ret.requested_at || ret.created_at).toLocaleDateString()}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <div className="text-start sm:text-end">
                                            <div className="text-[11px] text-muted-foreground">Refund Claim:</div>
                                            <div className="font-bold text-emerald-600 dark:text-emerald-400">
                                                ${Number(ret.refund_amount).toFixed(2)}
                                            </div>
                                        </div>
                                        <Button size="sm" variant="outline" asChild className="h-8 text-xs gap-1">
                                            <Link href={`/vendor/returns/${ret.return_number}`}>
                                                <span>Inspect Return</span>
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
