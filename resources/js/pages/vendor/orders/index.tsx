import { Head, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { ShoppingCart, CheckCircle2, XCircle, Truck, PackageCheck, User, MapPin } from 'lucide-react';

interface OrderItemData {
    id: number;
    price: string;
    quantity: number;
    vendor_earning: string;
    fulfillment_status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
    created_at: string;
    product_name: { en: string; ar: string };
    product?: { sku: string };
    order: {
        order_number: string;
        created_at: string;
        shipping_address?: {
            city?: string;
            street?: string;
            country?: string;
        };
        user?: {
            name: string;
            email: string;
            phone?: string;
        };
    };
}

export default function VendorOrders({ orderItems = [] }: { orderItems: OrderItemData[] }) {
    const { t, resolveBilingual } = useLocale();

    const updateStatus = (id: number, status: string) => {
        router.patch(`/vendor/orders/${id}/status`, { status });
    };

    return (
        <PanelLayout variant="vendor" title="Customer Orders">
            <Head title="Orders - Vendor Portal" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <ShoppingCart className="size-6 text-primary" />
                            <span>{t('panel.orders')}</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            Customer orders containing items from your store. Accept orders to begin packaging and shipment.
                        </p>
                    </div>
                </div>

                {/* Orders List */}
                <div className="space-y-4">
                    {orderItems.length === 0 ? (
                        <div className="rounded-2xl border border-border/70 bg-card p-12 text-center text-xs text-muted-foreground">
                            No orders placed for your store products yet.
                        </div>
                    ) : (
                        orderItems.map((item) => (
                            <div
                                key={item.id}
                                className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 shadow-xs space-y-4"
                            >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border/60">
                                    <div>
                                        <div className="flex items-center gap-2.5">
                                            <span className="font-bold text-base text-foreground">
                                                Order #{item.order?.order_number}
                                            </span>
                                            <span
                                                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                                                    item.fulfillment_status === 'pending'
                                                        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                                        : item.fulfillment_status === 'processing'
                                                        ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                                                        : item.fulfillment_status === 'shipped'
                                                        ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20'
                                                        : item.fulfillment_status === 'delivered'
                                                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                                        : 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
                                                }`}
                                            >
                                                {item.fulfillment_status}
                                            </span>
                                        </div>
                                        <div className="text-xs text-muted-foreground mt-0.5">
                                            Received on {new Date(item.created_at).toLocaleDateString()}
                                        </div>
                                    </div>

                                    <div className="text-start sm:text-end">
                                        <div className="text-sm font-semibold text-muted-foreground">
                                            Your Net Earning:
                                        </div>
                                        <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                                            ${Number(item.vendor_earning).toFixed(2)}
                                        </div>
                                    </div>
                                </div>

                                {/* Product details */}
                                <div className="p-3.5 rounded-xl bg-muted/40 border border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                                    <div>
                                        <div className="font-bold text-sm text-foreground">
                                            {resolveBilingual(item.product_name, 'Product')}
                                        </div>
                                        <div className="text-muted-foreground mt-0.5">
                                            Qty: <span className="font-semibold text-foreground">{item.quantity}</span> • Unit Price: ${Number(item.price).toFixed(2)}
                                        </div>
                                    </div>

                                    {/* Action Buttons to Accept or Decline */}
                                    <div className="flex flex-wrap items-center gap-2 pt-2 sm:pt-0">
                                        {item.fulfillment_status === 'pending' && (
                                            <>
                                                <Button
                                                    size="sm"
                                                    onClick={() => updateStatus(item.id, 'processing')}
                                                    className="h-8 gap-1.5 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                                                >
                                                    <CheckCircle2 className="size-3.5" />
                                                    <span>Accept Order</span>
                                                </Button>

                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => updateStatus(item.id, 'cancelled')}
                                                    className="h-8 gap-1.5 font-semibold text-destructive border-destructive/30 hover:bg-destructive/10"
                                                >
                                                    <XCircle className="size-3.5" />
                                                    <span>Decline</span>
                                                </Button>
                                            </>
                                        )}

                                        {item.fulfillment_status === 'processing' && (
                                            <Button
                                                size="sm"
                                                onClick={() => updateStatus(item.id, 'shipped')}
                                                className="h-8 gap-1.5 font-semibold"
                                            >
                                                <Truck className="size-3.5" />
                                                <span>Mark as Shipped</span>
                                            </Button>
                                        )}

                                        {item.fulfillment_status === 'shipped' && (
                                            <Button
                                                size="sm"
                                                onClick={() => updateStatus(item.id, 'delivered')}
                                                className="h-8 gap-1.5 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                                            >
                                                <PackageCheck className="size-3.5" />
                                                <span>Mark as Delivered</span>
                                            </Button>
                                        )}
                                    </div>
                                </div>

                                {/* Customer & Shipping Info */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-muted-foreground">
                                    <div className="flex items-center gap-2">
                                        <User className="size-3.5 text-primary" />
                                        <span>
                                            Customer: <span className="font-semibold text-foreground">{item.order?.user?.name}</span> ({item.order?.user?.email})
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <MapPin className="size-3.5 text-primary" />
                                        <span>
                                            Ship to: {item.order?.shipping_address?.street}, {item.order?.shipping_address?.city}
                                        </span>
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
