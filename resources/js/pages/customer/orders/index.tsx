import { Head, Link, router } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { PaginationBar } from '@/components/pagination-bar';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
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
    ShoppingBag,
    Eye,
    Calendar,
    DollarSign,
    Store as StoreIcon,
    RotateCcw,
    PackageCheck,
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
        images?: Array<{
            id: number;
            image_path: string;
            is_primary: boolean;
        }>;
    };
    store?: {
        id: number;
        name: Record<string, string>;
        slug: string;
        logo?: string | null;
    };
}

interface OrderData {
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
    return_requests?: Array<{
        id: number;
        return_number: string;
        status: string;
        refund_amount: string | number;
    }>;
    items?: OrderItemData[];
}

interface OrdersIndexProps {
    orders: {
        data: OrderData[];
        current_page: number;
        last_page: number;
        total: number;
        links: Array<{ url: string | null; label: string; active: boolean }>;
    };
    activeStatus?: string;
}

export default function OrdersIndex({ orders, activeStatus = 'all' }: OrdersIndexProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();
    const selectedStatus = activeStatus || 'all';

    const ArrowIcon = isRtl ? ChevronLeft : ChevronRight;

    const handleStatusSelect = (status: string) => {
        router.get('/orders', status === 'all' ? {} : { status }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const filteredOrders = orders.data;

    const statusBadge = (status: string) => {
        switch (status) {
            case 'delivered':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 gap-1 px-2.5 py-0.5 text-xs font-semibold">
                        <PackageCheck className="size-3.5" />
                        <span>{isRtl ? 'تم التوصيل' : 'Delivered'}</span>
                    </Badge>
                );
            case 'completed':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 gap-1 px-2.5 py-0.5 text-xs font-semibold">
                        <CheckCircle2 className="size-3.5" />
                        <span>{isRtl ? 'مكتمل' : 'Completed'}</span>
                    </Badge>
                );
            case 'shipped':
                return (
                    <Badge variant="outline" className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30 gap-1 px-2.5 py-0.5 text-xs font-semibold">
                        <Truck className="size-3.5" />
                        <span>{isRtl ? 'تم الشحن' : 'Shipped'}</span>
                    </Badge>
                );
            case 'processing':
                return (
                    <Badge variant="outline" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30 gap-1 px-2.5 py-0.5 text-xs font-semibold">
                        <Truck className="size-3.5" />
                        <span>{isRtl ? 'قيد المعالجة' : 'Processing'}</span>
                    </Badge>
                );
            case 'cancelled':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30 gap-1 px-2.5 py-0.5 text-xs font-semibold">
                        <AlertCircle className="size-3.5" />
                        <span>{isRtl ? 'ملغي' : 'Cancelled'}</span>
                    </Badge>
                );
            case 'declined':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30 gap-1 px-2.5 py-0.5 text-xs font-semibold">
                        <AlertCircle className="size-3.5" />
                        <span>{isRtl ? 'مرفوض' : 'Declined'}</span>
                    </Badge>
                );
            default:
                return (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 gap-1 px-2.5 py-0.5 text-xs font-semibold">
                        <Clock className="size-3.5" />
                        <span>{isRtl ? 'قيد الانتظار' : 'Pending'}</span>
                    </Badge>
                );
        }
    };

    const paymentBadge = (paymentStatus: string) => {
        switch (paymentStatus) {
            case 'paid':
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold px-2 py-0.5">
                        {isRtl ? 'مدفوع' : 'Paid'}
                    </span>
                );
            case 'refunded':
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/10 text-purple-700 dark:text-purple-300 text-[11px] font-semibold px-2 py-0.5">
                        {isRtl ? 'مسترجع' : 'Refunded'}
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted text-muted-foreground text-[11px] font-semibold px-2 py-0.5">
                        {isRtl ? 'غير مدفوع' : 'Unpaid'}
                    </span>
                );
        }
    };

    return (
        <StorefrontLayout>
            <Head title={`${t('orders.title')} | MV-Store`} />

            {/* Breadcrumb Navigation */}
            <nav className="bg-muted/30 border-b border-border/60 py-3.5 text-xs">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center gap-2 text-muted-foreground">
                    <Link href="/" className="hover:text-foreground transition-colors font-medium">
                        {t('nav.home')}
                    </Link>
                    <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                    <span className="font-semibold text-foreground">{t('orders.title')}</span>
                </div>
            </nav>

            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
                {/* Header Title & Subtitle */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-border/60">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2.5">
                            <Package className="size-7 text-primary" />
                            <span>{t('orders.title')}</span>
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {t('orders.subtitle')}
                        </p>
                    </div>

                    {/* Quick navigation pill links */}
                    <div className="flex items-center gap-2 flex-wrap">
                        <Button variant="outline" size="sm" asChild className="rounded-full text-xs gap-1.5">
                            <Link href="/returns">
                                <RotateCcw className="size-3.5 text-primary" />
                                <span>{t('returns.title')}</span>
                            </Link>
                        </Button>
                        <Button variant="outline" size="sm" asChild className="rounded-full text-xs">
                            <Link href="/addresses">{t('profile.addresses')}</Link>
                        </Button>
                        <Button variant="outline" size="sm" asChild className="rounded-full text-xs">
                            <Link href="/payment-methods">{t('profile.payment_methods')}</Link>
                        </Button>
                    </div>
                </div>

                {/* Filter Tabs */}
                <div className="mt-6 flex items-center gap-1.5 overflow-x-auto pb-2">
                    {[
                        { id: 'all', label: isRtl ? 'جميع الطلبات' : 'All Orders' },
                        { id: 'delivered', label: isRtl ? 'تم التوصيل' : 'Delivered' },
                        { id: 'shipped', label: isRtl ? 'تم الشحن' : 'Shipped' },
                        { id: 'processing', label: isRtl ? 'قيد المعالجة' : 'Processing' },
                        { id: 'pending', label: isRtl ? 'قيد الانتظار' : 'Pending' },
                        { id: 'completed', label: isRtl ? 'مكتمل' : 'Completed' },
                        { id: 'cancelled', label: isRtl ? 'ملغي' : 'Cancelled' },
                        { id: 'declined', label: isRtl ? 'مرفوض' : 'Declined' },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => handleStatusSelect(tab.id)}
                            className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                                selectedStatus === tab.id
                                    ? 'bg-primary text-primary-foreground shadow-xs'
                                    : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Orders List / Empty State */}
                {filteredOrders.length === 0 ? (
                    <div className="mt-10 rounded-3xl border border-dashed border-border/80 bg-card p-12 text-center shadow-xs">
                        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-4">
                            <Package className="size-8" />
                        </div>
                        <h3 className="text-lg font-bold text-foreground">
                            {t('orders.empty')}
                        </h3>
                        <p className="mt-2 text-sm text-muted-foreground max-w-md mx-auto">
                            {t('orders.empty_desc')}
                        </p>
                        <div className="mt-6">
                            <Button asChild className="rounded-full gap-2 px-6 shadow-sm">
                                <Link href="/">
                                    <ShoppingBag className="size-4" />
                                    <span>{t('orders.start_shopping')}</span>
                                </Link>
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="mt-6 space-y-4">
                        {filteredOrders.map((order) => {
                            const itemCount = order.items?.reduce((acc, i) => acc + i.quantity, 0) || 0;
                            const activeReturnRequests = (order.return_requests || []).filter((r) => r.status !== 'cancelled');
                            const createdDate = new Date(order.created_at).toLocaleDateString(isRtl ? 'ar-EG' : undefined, {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                            });

                            return (
                                <div
                                    key={order.id}
                                    className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-xs transition-all hover:border-primary/40 hover:shadow-md"
                                >
                                    {/* Order Card Header */}
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-border/50">
                                        <div className="flex items-center gap-3 flex-wrap">
                                            <span className="text-base font-extrabold text-foreground font-mono">
                                                {order.order_number}
                                            </span>
                                            {statusBadge(order.status)}
                                            {activeReturnRequests.length > 0 && (
                                                <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 gap-1 px-2.5 py-0.5 text-xs font-semibold">
                                                    <RotateCcw className="size-3" />
                                                    <span>
                                                        {activeReturnRequests.some(r => r.status === 'completed')
                                                            ? (isRtl ? 'تم الإرجاع' : 'Returned')
                                                            : (isRtl ? 'تم طلب إرجاع' : 'Return Requested')}
                                                    </span>
                                                </Badge>
                                            )}
                                            {paymentBadge(order.payment_status)}
                                        </div>

                                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                            <div className="flex items-center gap-1.5">
                                                <Calendar className="size-3.5 text-muted-foreground/70" />
                                                <span>{createdDate}</span>
                                            </div>
                                            <div className="flex items-center gap-1 font-bold text-foreground text-sm">
                                                <span>{format(order.total)}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Order Items Preview */}
                                    <div className="py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                                        <div className="flex items-center gap-3 flex-wrap">
                                            {order.items?.slice(0, 4).map((item) => {
                                                const thumb =
                                                    item.product?.thumbnail ||
                                                    item.product?.images?.find(i => i.is_primary)?.image_path ||
                                                    item.product?.images?.[0]?.image_path;
                                                const pName = resolveBilingual(item.product_name, 'Product');
                                                return (
                                                    <div
                                                        key={item.id}
                                                        className="relative size-14 rounded-xl border border-border/60 bg-muted/30 overflow-hidden shrink-0 flex items-center justify-center"
                                                        title={pName}
                                                    >
                                                        {thumb ? (
                                                            <img
                                                                src={thumb}
                                                                alt={pName}
                                                                className="size-full object-cover"
                                                            />
                                                        ) : (
                                                            <Package className="size-5 text-muted-foreground/60" />
                                                        )}
                                                        {item.quantity > 1 && (
                                                            <span className="absolute bottom-1 end-1 rounded-md bg-foreground/80 px-1 text-[10px] font-bold text-background leading-none py-0.5">
                                                                x{item.quantity}
                                                            </span>
                                                        )}
                                                    </div>
                                                );
                                            })}

                                            {order.items && order.items.length > 4 && (
                                                <div className="size-14 rounded-xl border border-dashed border-border/80 bg-muted/40 flex items-center justify-center text-xs font-bold text-muted-foreground">
                                                    +{order.items.length - 4}
                                                </div>
                                            )}

                                            <div className="text-xs text-muted-foreground ms-1">
                                                <span className="font-semibold text-foreground">
                                                    {itemCount}
                                                </span>{' '}
                                                {isRtl
                                                    ? (itemCount === 1 ? 'عنصر واحد' : 'عناصر')
                                                    : (itemCount === 1 ? 'item' : 'items')}
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex items-center gap-2 shrink-0 flex-wrap">
                                            {/* Return Action if Delivered & Eligible (Hidden if active return already requested) */}
                                            {order.status === 'delivered' && order.is_eligible_for_return && activeReturnRequests.length === 0 && (
                                                <Button
                                                    variant="secondary"
                                                    size="sm"
                                                    asChild
                                                    className="rounded-full gap-1.5 text-xs font-semibold bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/20 cursor-pointer"
                                                >
                                                    <Link href={`/orders/${order.order_number}/return`}>
                                                        <RotateCcw className="size-3.5" />
                                                        <span>{t('returns.request_return')}</span>
                                                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/20 font-bold">
                                                            {order.return_days_remaining}{isRtl ? 'ي' : 'd'}
                                                        </span>
                                                    </Link>
                                                </Button>
                                            )}

                                            {/* Existing Returns Pill */}
                                            {activeReturnRequests.length > 0 && (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    asChild
                                                    className="rounded-full gap-1.5 text-xs font-semibold text-primary hover:bg-primary/10 cursor-pointer"
                                                >
                                                    <Link href={`/returns/${activeReturnRequests[0].return_number}`}>
                                                        <RotateCcw className="size-3.5" />
                                                        <span>
                                                            {isRtl
                                                                ? `طلب إرجاع #${activeReturnRequests[0].return_number}`
                                                                : `Return #${activeReturnRequests[0].return_number}`}
                                                        </span>
                                                    </Link>
                                                </Button>
                                            )}

                                            <Button
                                                variant="outline"
                                                size="sm"
                                                asChild
                                                className="rounded-full gap-1.5 text-xs font-semibold cursor-pointer border-primary/30 text-primary hover:bg-primary/10"
                                            >
                                                <Link href={`/orders/${order.order_number}?track=1`}>
                                                    <Truck className="size-3.5" />
                                                    <span>{isRtl ? 'تتبع الشحنة' : 'Track Order'}</span>
                                                </Link>
                                            </Button>

                                            <Button
                                                variant="outline"
                                                size="sm"
                                                asChild
                                                className="rounded-full gap-1.5 text-xs font-semibold cursor-pointer"
                                            >
                                                <Link href={`/orders/${order.order_number}`}>
                                                    <Eye className="size-3.5" />
                                                    <span>{t('orders.view_details')}</span>
                                                    <ArrowIcon className="size-3" />
                                                </Link>
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                        <PaginationBar links={orders.links} />
                    </div>
                )}
            </div>
        </StorefrontLayout>
    );
}
