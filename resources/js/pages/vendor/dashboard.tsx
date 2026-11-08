import { Head, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import {
    Store as StoreIcon,
    Package,
    ShoppingCart,
    DollarSign,
    UserCheck,
    Bell,
    CheckCircle2,
    Clock,
    Plus,
    ArrowRight,
    ArrowLeft,
    AlertCircle,
    RotateCcw,
    ExternalLink,
    Edit2,
    Layers,
} from 'lucide-react';

interface StoreData {
    id: number;
    name: { en: string; ar: string };
    slug: string;
    description?: { en: string; ar: string };
    status: string;
    balance: string | number;
    commission_rate: string | number;
    products_count?: number;
    logo?: string | null;
    banner?: string | null;
}

interface VendorDashboardProps {
    store: StoreData;
    stores?: StoreData[];
    stats: {
        storeBalance: number;
        totalStores?: number;
        totalProducts: number;
        publishedProducts: number;
        pendingOrders: number;
        pendingReturns?: number;
        totalOrderItems: number;
    };
    newOrdersCount: number;
    pendingReturnsCount?: number;
    recentOrderItems: Array<{
        id: number;
        product_name: { en: string; ar: string };
        price: string;
        quantity: number;
        fulfillment_status: string;
        created_at: string;
        store?: { id: number; name: { en: string; ar: string }; slug: string };
        order?: {
            order_number: string;
            user?: { name: string; email: string };
        };
    }>;
    recentProducts: Array<{
        id: number;
        name: { en: string; ar: string };
        price: string;
        stock_quantity: number;
        status: string;
        store?: { id: number; name: { en: string; ar: string }; slug: string };
        category?: { name: { en: string; ar: string } };
    }>;
}

export default function VendorDashboard({
    store,
    stores = [],
    stats,
    newOrdersCount = 0,
    pendingReturnsCount = 0,
    recentOrderItems = [],
    recentProducts = [],
}: VendorDashboardProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
    const vendorStores = stores && stores.length > 0 ? stores : (store ? [store] : []);

    return (
        <PanelLayout variant="vendor" title="Vendor Portal" newOrdersCount={newOrdersCount}>
            <Head title="Vendor Dashboard - MV-Store" />

            <div className="space-y-6">
                {/* Top Corner Notification Banner when new orders arrive */}
                {newOrdersCount > 0 && (
                    <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 sm:p-5 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="size-10 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
                                <Bell className="size-5 animate-bounce" />
                            </div>
                            <div>
                                <h3 className="font-bold text-sm text-foreground">
                                    {newOrdersCount} {t('panel.new_orders_alert')}
                                </h3>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Customers have placed orders for products in your store. Review and accept them to begin fulfillment.
                                </p>
                            </div>
                        </div>

                        <Button size="sm" asChild className="shrink-0 font-semibold shadow-xs">
                            <Link href="/vendor/orders">
                                <span>Review Orders</span>
                                <ArrowIcon className="size-3.5 ms-1.5" />
                            </Link>
                        </Button>
                    </div>
                )}

                {/* Return Requests Banner when pending returns arrive */}
                {pendingReturnsCount > 0 && (
                    <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 sm:p-5 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="size-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
                                <RotateCcw className="size-5" />
                            </div>
                            <div>
                                <h3 className="font-bold text-sm text-foreground">
                                    {pendingReturnsCount} Return Request{pendingReturnsCount > 1 ? 's' : ''} Awaiting Review
                                </h3>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Customers have submitted return requests for items from your store. Inspect and approve or reject them.
                                </p>
                            </div>
                        </div>

                        <Button size="sm" asChild className="shrink-0 font-semibold shadow-xs bg-amber-600 hover:bg-amber-700 text-white">
                            <Link href="/vendor/returns">
                                <span>Review Returns</span>
                                <ArrowIcon className="size-3.5 ms-1.5" />
                            </Link>
                        </Button>
                    </div>
                )}

                {/* Store Header & Top Corner Actions */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-border/70 bg-card p-6 shadow-xs">
                    <div>
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <h1 className="text-2xl font-bold tracking-tight text-foreground">
                                {resolveBilingual(store?.name, 'Vendor Store')}
                            </h1>
                            <span
                                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                                    store?.status === 'approved'
                                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                        : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                }`}
                            >
                                {store?.status}
                            </span>
                            {vendorStores.length > 1 && (
                                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                                    {vendorStores.length} Active Storefronts
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Multi-Storefront Enabled • Commission rate: {store?.commission_rate}% • Manage your catalog across stores.
                        </p>
                    </div>

                    {/* Top Corner: Manage Stores, Edit Profile & Add Product */}
                    <div className="flex items-center gap-2 flex-wrap">
                        <Button variant="outline" size="sm" asChild className="h-9 text-xs font-semibold">
                            <Link href="/vendor/stores">
                                <StoreIcon className="size-3.5 me-1.5 text-primary" />
                                <span>{t('panel.my_stores', 'My Stores')}</span>
                            </Link>
                        </Button>

                        <Button variant="outline" size="sm" asChild className="h-9 text-xs font-semibold">
                            <Link href="/vendor/profile">
                                <UserCheck className="size-3.5 me-1.5 text-primary" />
                                <span>{t('panel.edit_profile')}</span>
                            </Link>
                        </Button>

                        <Button size="sm" asChild className="h-9 gap-1.5 font-semibold shadow-xs">
                            <Link href="/vendor/products">
                                <Plus className="size-4" />
                                <span>{t('action.add_product')}</span>
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Metrics Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                        <div>
                            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                Store Balance
                            </span>
                            <div className="text-2xl font-bold mt-1 text-foreground">
                                ${stats.storeBalance.toFixed(2)}
                            </div>
                            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                                Ready for payout
                            </span>
                        </div>
                        <div className="size-11 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                            <DollarSign className="size-5" />
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                        <div>
                            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                {t('panel.products')}
                            </span>
                            <div className="text-2xl font-bold mt-1 text-foreground">
                                {stats.totalProducts}
                            </div>
                            <span className="text-[11px] text-primary font-medium">
                                {stats.publishedProducts} active in store
                            </span>
                        </div>
                        <div className="size-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                            <Package className="size-5" />
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                        <div>
                            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                Pending Orders
                            </span>
                            <div className="text-2xl font-bold mt-1 text-foreground">
                                {stats.pendingOrders}
                            </div>
                            <Link href="/vendor/orders" className="text-[11px] text-red-600 dark:text-red-400 font-semibold hover:underline">
                                Action required &rarr;
                            </Link>
                        </div>
                        <div className="size-11 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center">
                            <Clock className="size-5" />
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                        <div>
                            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                Total Items Sold
                            </span>
                            <div className="text-2xl font-bold mt-1 text-foreground">
                                {stats.totalOrderItems}
                            </div>
                            <span className="text-[11px] text-muted-foreground">
                                Fulfilled orders
                            </span>
                        </div>
                        <div className="size-11 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                            <ShoppingCart className="size-5" />
                        </div>
                    </div>
                </div>

                {/* My Storefronts Showcase Section */}
                <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                                <StoreIcon className="size-5 text-primary" />
                                <span>{t('panel.my_stores', 'My Storefronts')}</span>
                                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                                    {vendorStores.length}
                                </span>
                            </h2>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                You can run multiple branded storefronts under one vendor account. Assign products and track orders per store.
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <Button size="sm" asChild className="gap-1.5 font-bold shadow-xs">
                                <Link href="/vendor/stores?action=create">
                                    <Plus className="size-3.5" />
                                    <span>Create Storefront</span>
                                </Link>
                            </Button>
                            <Button variant="outline" size="sm" asChild className="text-xs font-semibold">
                                <Link href="/vendor/stores">
                                    <span>Manage All</span>
                                    <ArrowIcon className="size-3.5 ms-1" />
                                </Link>
                            </Button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {vendorStores.map((s) => {
                            const titleEn = s.name?.en || (typeof s.name === 'string' ? s.name : 'Store');
                            const titleAr = s.name?.ar || '';
                            const isApproved = s.status === 'approved';

                            return (
                                <div
                                    key={s.id}
                                    className="rounded-xl border border-border/80 bg-background/50 hover:bg-background p-4 flex flex-col justify-between transition-all hover:border-primary/50 group"
                                >
                                    <div className="space-y-2">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex items-center gap-2.5">
                                                <div className="size-9 rounded-lg bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0">
                                                    {titleEn.charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                                                        {titleEn}
                                                    </h3>
                                                    {titleAr && (
                                                        <p className="text-xs text-muted-foreground font-arabic">
                                                            {titleAr}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            <span
                                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                                    isApproved
                                                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                                        : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                                }`}
                                            >
                                                {s.status}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-border/60">
                                            <div className="text-muted-foreground flex items-center gap-1">
                                                <Package className="size-3.5 text-primary" />
                                                <span className="font-semibold text-foreground">{s.products_count ?? 0}</span> products
                                            </div>
                                            <div className="text-muted-foreground flex items-center gap-1">
                                                <DollarSign className="size-3.5 text-emerald-600" />
                                                <span className="font-semibold text-foreground">${Number(s.balance || 0).toFixed(2)}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-1.5 pt-3 mt-3 border-t border-border/60">
                                        <Button size="sm" variant="outline" asChild className="h-7 text-xs flex-1">
                                            <Link href={`/vendor/products?store_id=${s.id}`}>
                                                <Package className="size-3 me-1" />
                                                <span>Products</span>
                                            </Link>
                                        </Button>
                                        <Button size="sm" variant="ghost" asChild className="h-7 text-xs px-2">
                                            <Link href="/vendor/stores">
                                                <Edit2 className="size-3" />
                                            </Link>
                                        </Button>
                                        <Button size="sm" variant="ghost" asChild className="h-7 text-xs px-2" title="View public storefront">
                                            <Link href={`/stores/${s.slug}`} target="_blank">
                                                <ExternalLink className="size-3" />
                                            </Link>
                                        </Button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Recent Products & Recent Orders Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Recent Order Items to Accept */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-base font-bold text-foreground">
                                Recent Customer Orders
                            </h2>
                            <Button variant="ghost" size="sm" asChild className="text-xs h-7">
                                <Link href="/vendor/orders">
                                    <span>Manage Orders</span>
                                    <ArrowIcon className="size-3 ms-1" />
                                </Link>
                            </Button>
                        </div>

                        <div className="divide-y divide-border/60">
                            {recentOrderItems.length === 0 ? (
                                <p className="py-6 text-center text-xs text-muted-foreground">
                                    No customer orders yet.
                                </p>
                            ) : (
                                recentOrderItems.map((item) => (
                                    <div key={item.id} className="py-3 flex items-center justify-between gap-3 hover:bg-muted/30 px-2 rounded-xl transition-colors">
                                        <div>
                                            <Link
                                                href={`/vendor/orders/${item.order?.order_number}`}
                                                className="font-semibold text-xs text-foreground hover:text-primary hover:underline transition-colors block"
                                            >
                                                {resolveBilingual(item.product_name, 'Product')}
                                            </Link>
                                            <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                                                <Link
                                                    href={`/vendor/orders/${item.order?.order_number}`}
                                                    className="font-mono text-primary hover:underline font-bold"
                                                >
                                                    #{item.order?.order_number}
                                                </Link>
                                                <span>• Qty: {item.quantity} • ${Number(item.price).toFixed(2)}</span>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span
                                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                                    item.fulfillment_status === 'pending'
                                                        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                                        : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                                }`}
                                            >
                                                {item.fulfillment_status}
                                            </span>
                                            <Button variant="ghost" size="sm" asChild className="h-7 w-7 p-0">
                                                <Link href={`/vendor/orders/${item.order?.order_number}`} title="View Order Details">
                                                    <ExternalLink className="size-3 text-muted-foreground" />
                                                </Link>
                                            </Button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Vendor's Products */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-base font-bold text-foreground">
                                My Products
                            </h2>
                            <Button variant="ghost" size="sm" asChild className="text-xs h-7">
                                <Link href="/vendor/products">
                                    <span>All Products</span>
                                    <ArrowIcon className="size-3 ms-1" />
                                </Link>
                            </Button>
                        </div>

                        <div className="divide-y divide-border/60">
                            {recentProducts.length === 0 ? (
                                <p className="py-6 text-center text-xs text-muted-foreground">
                                    No products in your store yet.
                                </p>
                            ) : (
                                recentProducts.map((p) => (
                                    <div key={p.id} className="py-3 flex items-center justify-between">
                                        <div>
                                            <div className="font-semibold text-xs text-foreground">
                                                {resolveBilingual(p.name, 'Product')}
                                            </div>
                                            <div className="text-[11px] text-muted-foreground">
                                                Stock: {p.stock_quantity} • ${Number(p.price).toFixed(2)}
                                            </div>
                                        </div>
                                        <span
                                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                                p.status === 'active'
                                                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                                    : 'bg-muted text-muted-foreground border border-border'
                                            }`}
                                        >
                                            {p.status === 'active' ? 'Published' : p.status}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </PanelLayout>
    );
}
