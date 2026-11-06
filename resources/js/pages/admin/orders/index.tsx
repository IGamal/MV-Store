import { Head } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { ShoppingCart, User, Store, MapPin } from 'lucide-react';

interface OrderItem {
    id: number;
    order_number: string;
    status: string;
    currency: string;
    total: string;
    subtotal: string;
    shipping_fee: string;
    payment_method: string;
    payment_status: string;
    created_at: string;
    shipping_address?: {
        city?: string;
        street?: string;
        country?: string;
        full_name?: string;
        phone?: string;
    };
    user?: {
        name: string;
        email: string;
        phone?: string;
    };
    items?: Array<{
        id: number;
        product_name: { en: string; ar: string };
        price: string;
        quantity: number;
        fulfillment_status: string;
        store?: { name: { en: string; ar: string } };
    }>;
}

export default function AdminOrders({ orders = [] }: { orders: OrderItem[] }) {
    const { t, resolveBilingual } = useLocale();

    return (
        <PanelLayout variant="admin" title="Customer Orders">
            <Head title="Orders - Admin Console" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <ShoppingCart className="size-6 text-primary" />
                            <span>{t('panel.orders')}</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            Full visibility into all orders placed by customers across all vendors.
                        </p>
                    </div>
                </div>

                {/* Orders List Cards */}
                <div className="space-y-4">
                    {orders.length === 0 ? (
                        <div className="rounded-2xl border border-border/70 bg-card p-12 text-center text-xs text-muted-foreground">
                            No customer orders placed yet.
                        </div>
                    ) : (
                        orders.map((ord) => (
                            <div
                                key={ord.id}
                                className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 shadow-xs space-y-4"
                            >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border/60">
                                    <div>
                                        <div className="flex items-center gap-2.5">
                                            <span className="font-bold text-base text-foreground">
                                                {ord.order_number}
                                            </span>
                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 uppercase">
                                                {ord.status}
                                            </span>
                                        </div>
                                        <div className="text-xs text-muted-foreground mt-0.5">
                                            Placed on {new Date(ord.created_at).toLocaleDateString()}
                                        </div>
                                    </div>

                                    <div className="text-start sm:text-end">
                                        <div className="text-lg font-bold text-foreground">
                                            ${Number(ord.total).toFixed(2)}
                                        </div>
                                        <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                                            Payment: {ord.payment_status} ({ord.payment_method})
                                        </span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-muted-foreground">
                                    <div className="flex items-start gap-2 bg-muted/30 p-3 rounded-xl border border-border/50">
                                        <User className="size-4 text-primary shrink-0 mt-0.5" />
                                        <div>
                                            <span className="font-semibold text-foreground">Customer:</span>{' '}
                                            {ord.user?.name} ({ord.user?.email})
                                            {ord.user?.phone && <div>Phone: {ord.user.phone}</div>}
                                        </div>
                                    </div>

                                    <div className="flex items-start gap-2 bg-muted/30 p-3 rounded-xl border border-border/50">
                                        <MapPin className="size-4 text-primary shrink-0 mt-0.5" />
                                        <div>
                                            <span className="font-semibold text-foreground">Shipping Address:</span>{' '}
                                            {ord.shipping_address?.street}, {ord.shipping_address?.city}
                                        </div>
                                    </div>
                                </div>

                                {/* Items Breakdown */}
                                <div className="pt-2">
                                    <div className="text-xs font-semibold text-foreground mb-2">
                                        Order Items ({ord.items?.length || 0})
                                    </div>
                                    <div className="divide-y divide-border/50 rounded-xl border border-border/60 bg-background/50">
                                        {ord.items?.map((item) => (
                                            <div
                                                key={item.id}
                                                className="p-3 flex items-center justify-between text-xs"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div>
                                                        <span className="font-semibold text-foreground">
                                                            {resolveBilingual(item.product_name, 'Product')}
                                                        </span>
                                                        <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                                                            <Store className="size-3 text-primary" />
                                                            <span>Vendor: {resolveBilingual(item.store?.name, 'Store')}</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="text-end">
                                                    <div className="font-semibold text-foreground">
                                                        {item.quantity} × ${Number(item.price).toFixed(2)}
                                                    </div>
                                                    <span className="text-[10px] text-muted-foreground uppercase">
                                                        Status: {item.fulfillment_status}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </PanelLayout>
    );
}
