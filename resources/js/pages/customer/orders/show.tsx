import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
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
    Package,
    ChevronRight,
    ChevronLeft,
    Clock,
    CheckCircle2,
    Truck,
    AlertCircle,
    ArrowLeft,
    ArrowRight,
    MapPin,
    CreditCard,
    Store as StoreIcon,
    ShieldCheck,
    Receipt,
    RotateCcw,
    PackageCheck,
    ShieldAlert,
} from 'lucide-react';
import { toast } from 'sonner';

interface OrderItemData {
    id: number;
    order_id: number;
    store_id: number;
    product_id: number;
    product_name: Record<string, string>;
    price: string | number;
    quantity: number;
    vendor_earning: string | number;
    fulfillment_status: string;
    product?: {
        id: number;
        name: Record<string, string>;
        slug: string;
        thumbnail?: string | null;
    };
    store?: {
        id: number;
        name: Record<string, string>;
        slug: string;
        logo?: string | null;
    };
}

interface OrderDetailsProps {
    order: {
        id: number;
        order_number: string;
        status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'completed' | 'cancelled' | 'declined';
        currency: string;
        subtotal: string | number;
        tax: string | number;
        shipping_fee: string | number;
        discount: string | number;
        total: string | number;
        payment_method: string;
        payment_status: 'unpaid' | 'paid' | 'refunded';
        shipping_address: any;
        notes?: string | null;
        created_at: string;
        delivered_at?: string | null;
        is_eligible_for_return?: boolean;
        return_days_remaining?: number;
        delivery_date_formatted?: string | null;
        items?: OrderItemData[];
        return_requests?: Array<{
            id: number;
            return_number: string;
            status: string;
            reason: string;
            refund_amount: string | number;
            created_at: string;
            items?: Array<{
                id: number;
                quantity: number;
                subtotal: string | number;
                order_item?: {
                    product?: {
                        name: Record<string, string>;
                        thumbnail?: string | null;
                    };
                };
            }>;
        }>;
        disputes?: Array<{
            id: number;
            dispute_number: string;
            status: string;
            reason: string;
            description: string;
            vendor_reply?: string | null;
            admin_resolution?: string | null;
            refund_amount?: string | number | null;
            store?: { name: Record<string, string> };
        }>;
    };
}

export default function OrderShow({ order }: OrderDetailsProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const ArrowIcon = isRtl ? ChevronLeft : ChevronRight;
    const BackIcon = isRtl ? ArrowRight : ArrowLeft;

    const [disputeModalOpen, setDisputeModalOpen] = useState(false);
    const [disputeReason, setDisputeReason] = useState('Damaged or Defective Item');
    const [disputeDesc, setDisputeDesc] = useState('');
    const [disputeStoreId, setDisputeStoreId] = useState<string>(
        order.items && order.items[0] ? String(order.items[0].store_id) : ''
    );
    const [isSubmittingDispute, setIsSubmittingDispute] = useState(false);

    const createdDate = new Date(order.created_at).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });

    const statusBadge = (status: string) => {
        switch (status) {
            case 'delivered':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                        <PackageCheck className="size-3.5" />
                        <span>Delivered</span>
                    </Badge>
                );
            case 'completed':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                        <CheckCircle2 className="size-3.5" />
                        <span>Completed</span>
                    </Badge>
                );
            case 'shipped':
                return (
                    <Badge variant="outline" className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                        <Truck className="size-3.5" />
                        <span>Shipped</span>
                    </Badge>
                );
            case 'processing':
                return (
                    <Badge variant="outline" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                        <Truck className="size-3.5" />
                        <span>Processing</span>
                    </Badge>
                );
            case 'cancelled':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                        <AlertCircle className="size-3.5" />
                        <span>Cancelled</span>
                    </Badge>
                );
            default:
                return (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                        <Clock className="size-3.5" />
                        <span>Pending</span>
                    </Badge>
                );
        }
    };

    // Stepper logic
    const steps = [
        { key: 'pending', label: 'Order Placed', icon: Clock },
        { key: 'processing', label: 'Processing', icon: Package },
        { key: 'shipped', label: 'Shipped', icon: Truck },
        { key: 'delivered', label: 'Delivered', icon: PackageCheck },
    ];

    const currentStepIndex =
        order.status === 'delivered' || order.status === 'completed'
            ? 3
            : order.status === 'shipped'
            ? 2
            : order.status === 'processing'
            ? 1
            : order.status === 'cancelled'
            ? -1
            : 0;

    const shipping = order.shipping_address || {};

    return (
        <StorefrontLayout>
            <Head title={`Order ${order.order_number} | MV-Store`} />

            {/* Breadcrumb Navigation */}
            <nav className="bg-muted/30 border-b border-border/60 py-3.5 text-xs">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center gap-2 text-muted-foreground">
                    <Link href="/" className="hover:text-foreground transition-colors font-medium">
                        {t('nav.home')}
                    </Link>
                    <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                    <Link href="/orders" className="hover:text-foreground transition-colors font-medium">
                        {t('orders.title')}
                    </Link>
                    <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                    <span className="font-semibold text-foreground font-mono">{order.order_number}</span>
                </div>
            </nav>

            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
                {/* Back button & Page title */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-border/60">
                    <div>
                        <Button variant="ghost" size="sm" asChild className="mb-2 -ms-2 rounded-full gap-1.5 text-xs text-muted-foreground hover:text-foreground">
                            <Link href="/orders">
                                <BackIcon className="size-3.5" />
                                <span>{t('orders.back_to_orders')}</span>
                            </Link>
                        </Button>
                        <div className="flex items-center gap-3 flex-wrap">
                            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground font-mono">
                                {order.order_number}
                            </h1>
                            {statusBadge(order.status)}
                            {order.return_requests && order.return_requests.length > 0 && (
                                <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                                    <RotateCcw className="size-3.5" />
                                    <span>
                                        {order.return_requests.some(r => r.status === 'completed') ? 'Returned' : 'Return Requested'}
                                    </span>
                                </Badge>
                            )}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                            {t('orders.date')}: {createdDate}
                        </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                        <Button variant="outline" size="sm" asChild className="rounded-full gap-1.5 text-xs">
                            <a href={`/orders/${order.order_number}/invoice`} target="_blank" rel="noreferrer">
                                <Receipt className="size-3.5" />
                                <span>Official Invoice</span>
                            </a>
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDisputeModalOpen(true)}
                            className="rounded-full gap-1.5 text-xs text-amber-600 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/10 cursor-pointer"
                        >
                            <ShieldAlert className="size-3.5" />
                            <span>File Claim / Dispute</span>
                        </Button>
                    </div>
                </div>

                {/* Active Dispute Information Card (Feature 12) */}
                {order.disputes && order.disputes.length > 0 && (
                    <div className="my-6 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 space-y-3">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 font-bold text-amber-700 dark:text-amber-300 text-sm">
                                <ShieldAlert className="size-5" />
                                <span>Dispute #{order.disputes[0].dispute_number}</span>
                            </div>
                            <Badge variant="outline" className="uppercase text-[10px] font-bold">
                                {order.disputes[0].status.replace('_', ' ')}
                            </Badge>
                        </div>
                        <p className="text-xs text-foreground/90">
                            Reason: <strong>{order.disputes[0].reason}</strong> – {order.disputes[0].description}
                        </p>
                        {order.disputes[0].vendor_reply && (
                            <div className="p-3 rounded-xl bg-card border border-border/60 text-xs">
                                <span className="font-semibold text-foreground">Merchant Response: </span>
                                <span className="text-muted-foreground">{order.disputes[0].vendor_reply}</span>
                            </div>
                        )}
                        {order.disputes[0].admin_resolution && (
                            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
                                <span>Administration Decision: {order.disputes[0].admin_resolution}</span>
                                {order.disputes[0].refund_amount && (
                                    <span> • ${Number(order.disputes[0].refund_amount).toFixed(2)} refunded to wallet.</span>
                                )}
                            </div>
                        )}
                        {order.disputes[0].status !== 'escalated' && !order.disputes[0].admin_resolution && (
                            <div className="pt-2 flex justify-end">
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                        router.post(`/disputes/${order.disputes![0].id}/escalate`, {}, {
                                            preserveScroll: true,
                                            onSuccess: () => toast.success('Dispute escalated to administration.'),
                                        });
                                    }}
                                    className="text-xs h-7 text-purple-600 border-purple-500/30 hover:bg-purple-500/10"
                                >
                                    Escalate to Platform Admin
                                </Button>
                            </div>
                        )}
                    </div>
                )}

                {/* Status Timeline Stepper (if not cancelled) */}
                {order.status !== 'cancelled' ? (
                    <div className="my-8 rounded-2xl border border-border/70 bg-card p-6 shadow-2xs">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {steps.map((step, idx) => {
                                const isPassed = idx <= currentStepIndex;
                                const isCurrent = idx === currentStepIndex;
                                const StepIcon = step.icon;

                                return (
                                    <div key={step.key} className="flex flex-col items-center text-center">
                                        <div
                                            className={`size-10 rounded-full flex items-center justify-center font-bold text-xs transition-colors mb-2 ${
                                                isPassed
                                                    ? 'bg-primary text-primary-foreground shadow-xs'
                                                    : 'bg-muted text-muted-foreground'
                                            } ${isCurrent ? 'ring-4 ring-primary/20' : ''}`}
                                        >
                                            <StepIcon className="size-4" />
                                        </div>
                                        <span className={`text-xs font-semibold ${isPassed ? 'text-foreground' : 'text-muted-foreground'}`}>
                                            {step.label}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ) : (
                    <div className="my-8 rounded-2xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-600 dark:text-red-400 flex items-center gap-3">
                        <AlertCircle className="size-5 shrink-0" />
                        <span>This order was cancelled. Any charged amounts will be refunded to your original payment method.</span>
                    </div>
                )}

                {/* 30-Day Return Eligibility Banner (Hidden if return already requested) */}
                {order.status === 'delivered' && order.is_eligible_for_return && (!order.return_requests || order.return_requests.length === 0) && (
                    <div className="my-6 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-3.5">
                            <div className="size-10 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                                <RotateCcw className="size-5" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="font-bold text-foreground text-sm sm:text-base">
                                        {t('returns.policy_card_title')}
                                    </h3>
                                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300">
                                        {order.return_days_remaining} {t('returns.days_left')}
                                    </span>
                                </div>
                                <p className="text-xs text-muted-foreground mt-1 max-w-xl">
                                    This order was delivered on{' '}
                                    <span className="font-medium text-foreground">
                                        {order.delivered_at ? new Date(order.delivered_at).toLocaleDateString() : 'recent date'}
                                    </span>
                                    . You are covered under our 30-day guarantee to return or exchange eligible items.
                                </p>
                            </div>
                        </div>

                        <Button asChild size="default" className="rounded-full gap-2 shadow-xs shrink-0 bg-primary text-primary-foreground font-semibold hover:bg-primary/90">
                            <Link href={`/orders/${order.order_number}/return`}>
                                <RotateCcw className="size-4" />
                                <span>{t('returns.request_return')}</span>
                            </Link>
                        </Button>
                    </div>
                )}

                {/* Return Window Closed Notice */}
                {order.status === 'delivered' && !order.is_eligible_for_return && (
                    <div className="my-6 rounded-2xl border border-border/70 bg-muted/30 p-4 text-xs text-muted-foreground flex items-center gap-2.5">
                        <RotateCcw className="size-4 text-muted-foreground/60 shrink-0" />
                        <span>The 30-day return window for this order has expired. Delivered on {order.delivered_at ? new Date(order.delivered_at).toLocaleDateString() : 'N/A'}.</span>
                    </div>
                )}

                {/* Active or Past Return Requests Section for this Order */}
                {order.return_requests && order.return_requests.length > 0 && (
                    <div className="my-6 rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-xs space-y-3">
                        <div className="flex items-center justify-between pb-3 border-b border-border/60">
                            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                                <RotateCcw className="size-4 text-primary" />
                                <span>Return Requests for This Order ({order.return_requests.length})</span>
                            </h3>
                            <Button variant="ghost" size="sm" asChild className="h-7 text-xs text-primary gap-1">
                                <Link href="/returns">
                                    <span>All Returns</span>
                                    <ArrowIcon className="size-3" />
                                </Link>
                            </Button>
                        </div>

                        <div className="divide-y divide-border/60">
                            {order.return_requests.map((ret) => (
                                <div key={ret.id} className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono font-bold text-xs text-foreground">
                                                {ret.return_number}
                                            </span>
                                            <Badge variant="outline" className="text-[10px] uppercase font-bold px-2 py-0.5">
                                                {ret.status}
                                            </Badge>
                                        </div>
                                        <div className="text-xs text-muted-foreground mt-1">
                                            Refund: <span className="font-bold text-foreground">${Number(ret.refund_amount).toFixed(2)}</span>
                                            {ret.reason && <span className="capitalize"> • {ret.reason.replace(/_/g, ' ')}</span>}
                                        </div>
                                    </div>

                                    <Button variant="outline" size="sm" asChild className="rounded-full text-xs gap-1.5 h-8">
                                        <Link href={`/returns/${ret.return_number}`}>
                                            <Package className="size-3.5" />
                                            <span>Track Return</span>
                                            <ArrowIcon className="size-3" />
                                        </Link>
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* 2-Column Details Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left 2 Cols: Order Items */}
                    <div className="lg:col-span-2 space-y-4">
                        <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs">
                            <h2 className="text-base font-bold text-foreground mb-4 flex items-center gap-2">
                                <Package className="size-5 text-primary" />
                                <span>{t('orders.items')} ({order.items?.length || 0})</span>
                            </h2>

                            <div className="divide-y divide-border/60">
                                {order.items?.map((item) => {
                                    const productName = resolveBilingual(item.product_name, 'Product');
                                    const storeName = item.store ? resolveBilingual(item.store.name, 'Store') : null;
                                    const thumb =
                                        item.product?.thumbnail ||
                                        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&auto=format&fit=crop';

                                    return (
                                        <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex items-start gap-4">
                                            <div className="size-16 sm:size-20 rounded-xl border border-border/70 bg-muted/30 overflow-hidden shrink-0">
                                                <img src={thumb} alt={productName} className="size-full object-cover" />
                                            </div>

                                            <div className="flex-1 min-w-0">
                                                {item.product?.slug ? (
                                                    <Link
                                                        href={`/products/${item.product.slug}`}
                                                        className="font-bold text-foreground hover:text-primary transition-colors text-sm line-clamp-1"
                                                    >
                                                        {productName}
                                                    </Link>
                                                ) : (
                                                    <span className="font-bold text-foreground text-sm line-clamp-1">
                                                        {productName}
                                                    </span>
                                                )}

                                                {storeName && (
                                                    <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                                                        <StoreIcon className="size-3 text-muted-foreground/80" />
                                                        <span>{storeName}</span>
                                                    </div>
                                                )}

                                                <div className="mt-2 text-xs text-muted-foreground">
                                                    <span>${Number(item.price).toFixed(2)} × {item.quantity}</span>
                                                </div>
                                            </div>

                                            <div className="text-end font-bold text-foreground text-sm">
                                                ${(Number(item.price) * item.quantity).toFixed(2)}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Customer Notes */}
                        {order.notes && (
                            <div className="rounded-2xl border border-border/80 bg-card p-5 text-xs text-muted-foreground">
                                <span className="font-bold text-foreground block mb-1">Order Notes:</span>
                                {order.notes}
                            </div>
                        )}
                    </div>

                    {/* Right 1 Col: Summary & Address */}
                    <div className="space-y-6">
                        {/* Financial Breakdown */}
                        <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-3.5">
                            <h2 className="text-base font-bold text-foreground pb-2 border-b border-border/60">
                                {t('orders.order_details')}
                            </h2>

                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>{t('orders.subtotal')}</span>
                                <span className="font-semibold text-foreground">${Number(order.subtotal).toFixed(2)}</span>
                            </div>

                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>{t('orders.shipping')}</span>
                                <span className="font-semibold text-foreground">
                                    {Number(order.shipping_fee) === 0 ? 'Free' : `$${Number(order.shipping_fee).toFixed(2)}`}
                                </span>
                            </div>

                            {Number(order.discount) > 0 && (
                                <div className="flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                                    <span>{t('orders.discount')}</span>
                                    <span>-${Number(order.discount).toFixed(2)}</span>
                                </div>
                            )}

                            {Number(order.tax) > 0 && (
                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                    <span>{t('orders.tax')}</span>
                                    <span className="font-semibold text-foreground">${Number(order.tax).toFixed(2)}</span>
                                </div>
                            )}

                            <div className="pt-3 border-t border-border/60 flex items-center justify-between font-extrabold text-base text-foreground">
                                <span>{t('orders.total')}</span>
                                <span className="text-primary">${Number(order.total).toFixed(2)}</span>
                            </div>
                        </div>

                        {/* Shipping Address */}
                        <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs">
                            <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                                <MapPin className="size-4 text-primary" />
                                <span>{t('orders.shipping_address')}</span>
                            </h3>

                            <div className="text-xs text-muted-foreground space-y-1">
                                <p className="font-bold text-foreground">{shipping.full_name || 'Customer'}</p>
                                <p>{shipping.phone}</p>
                                <p>{shipping.street_address}</p>
                                <p>
                                    {[shipping.district, shipping.city, shipping.country]
                                        .filter(Boolean)
                                        .join(', ')}
                                </p>
                                {shipping.postal_code && <p className="font-mono">{shipping.postal_code}</p>}
                            </div>
                        </div>

                        {/* Payment Info */}
                        <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs">
                            <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                                <CreditCard className="size-4 text-primary" />
                                <span>{t('orders.payment_info')}</span>
                            </h3>

                            <div className="flex items-center justify-between text-xs">
                                <span className="text-muted-foreground">{t('orders.payment_method')}:</span>
                                <span className="font-semibold text-foreground capitalize">
                                    {order.payment_method?.replace(/_/g, ' ') || 'Cash On Delivery'}
                                </span>
                            </div>

                            <div className="mt-2 flex items-center justify-between text-xs">
                                <span className="text-muted-foreground">{t('orders.payment_status')}:</span>
                                <span className="font-semibold text-foreground capitalize">
                                    {order.payment_status}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* File Dispute Modal (Feature 12) */}
            <Dialog open={disputeModalOpen} onOpenChange={setDisputeModalOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <ShieldAlert className="size-5 text-amber-500" />
                            <span>File Order Dispute / Claim</span>
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            Submit a formal claim for Order #{order.order_number}. The merchant will be given an opportunity to resolve before administrative mediation.
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (!disputeDesc.trim()) return;

                            setIsSubmittingDispute(true);
                            router.post(
                                `/orders/${order.id}/disputes`,
                                {
                                    store_id: disputeStoreId || (order.items?.[0]?.store_id),
                                    reason: disputeReason,
                                    description: disputeDesc,
                                },
                                {
                                    preserveScroll: true,
                                    onSuccess: () => {
                                        setDisputeModalOpen(false);
                                        setDisputeDesc('');
                                        toast.success('Dispute logged successfully.');
                                    },
                                    onError: () => toast.error('Failed to log dispute.'),
                                    onFinish: () => setIsSubmittingDispute(false),
                                }
                            );
                        }}
                        className="space-y-4 pt-2"
                    >
                        <div className="space-y-1.5">
                            <Label className="text-xs">Claim Reason</Label>
                            <select
                                value={disputeReason}
                                onChange={(e) => setDisputeReason(e.target.value)}
                                className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-xs"
                            >
                                <option value="Item Damaged or Defective">Item Damaged or Defective</option>
                                <option value="Item Not Received / Delayed">Item Not Received / Delayed</option>
                                <option value="Significantly Not as Described">Significantly Not as Described</option>
                                <option value="Missing Parts or Accessories">Missing Parts or Accessories</option>
                                <option value="Other Fulfillment Issue">Other Fulfillment Issue</option>
                            </select>
                        </div>

                        {order.items && order.items.length > 1 && (
                            <div className="space-y-1.5">
                                <Label className="text-xs">Merchant Storefront</Label>
                                <select
                                    value={disputeStoreId}
                                    onChange={(e) => setDisputeStoreId(e.target.value)}
                                    className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-xs"
                                >
                                    {order.items.map((item) => (
                                        <option key={item.id} value={item.store_id}>
                                            {item.store ? resolveBilingual(item.store.name) : `Store #${item.store_id}`} ({resolveBilingual(item.product_name)})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <Label htmlFor="disp_desc" className="text-xs">
                                Statement of Fact & Requested Resolution
                            </Label>
                            <Textarea
                                id="disp_desc"
                                rows={4}
                                placeholder="Describe what occurred, package condition, and what resolution you require..."
                                value={disputeDesc}
                                onChange={(e) => setDisputeDesc(e.target.value)}
                                required
                                className="text-xs"
                            />
                        </div>

                        <DialogFooter className="gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                disabled={isSubmittingDispute}
                                onClick={() => setDisputeModalOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={isSubmittingDispute || !disputeDesc.trim()}
                                className="font-bold"
                            >
                                {isSubmittingDispute ? 'Submitting...' : 'Submit Claim'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </StorefrontLayout>
    );
}
