import { Head, Link } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
} from 'lucide-react';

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
        status: 'pending' | 'processing' | 'completed' | 'cancelled';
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
        items?: OrderItemData[];
    };
}

export default function OrderShow({ order }: OrderDetailsProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const ArrowIcon = isRtl ? ChevronLeft : ChevronRight;
    const BackIcon = isRtl ? ArrowRight : ArrowLeft;

    const createdDate = new Date(order.created_at).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });

    const statusBadge = (status: string) => {
        switch (status) {
            case 'completed':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 gap-1.5 px-3 py-1 text-xs font-bold">
                        <CheckCircle2 className="size-3.5" />
                        <span>Completed</span>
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
        { key: 'completed', label: 'Delivered', icon: CheckCircle2 },
    ];

    const currentStepIndex =
        order.status === 'completed'
            ? 3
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
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                            {t('orders.date')}: {createdDate}
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => window.print()} className="rounded-full gap-1.5 text-xs">
                            <Receipt className="size-3.5" />
                            <span>Print Receipt</span>
                        </Button>
                    </div>
                </div>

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
        </StorefrontLayout>
    );
}
