import { Head, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { translateStatus } from '@/lib/labels';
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
    const { format } = useCurrency();
    const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
    const vendorStores = stores && stores.length > 0 ? stores : (store ? [store] : []);

    return (
        <PanelLayout variant="vendor" title={isRtl ? 'بوابة التاجر' : 'Vendor Portal'} newOrdersCount={newOrdersCount}>
            <Head title={`${isRtl ? 'لوحة تحكم التاجر' : 'Vendor Dashboard'} - MV-Store`} />

            <div className="space-y-6">
                {/* Top Corner Notification Banner when new orders arrive */}
                {newOrdersCount > 0 && (
                    <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="size-10 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
                                <Bell className="size-5 animate-bounce" />
                            </div>
                            <div>
                                <h3 className="font-bold text-sm text-foreground">
                                    {newOrdersCount} {t('panel.new_orders_alert')}
                                </h3>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    {isRtl
                                        ? 'قام العملاء بتقديم طلبات شراء لمنتجات من متجرك. راجع الطلبات واقبلها لبدء التجهيز والشحن.'
                                        : 'Customers have placed orders for products in your store. Review and accept them to begin fulfillment.'}
                                </p>
                            </div>
                        </div>

                        <Button size="sm" asChild className="shrink-0 font-semibold shadow-xs">
                            <Link href="/vendor/orders">
                                <span>{isRtl ? 'مراجعة الطلبات' : 'Review Orders'}</span>
                                <ArrowIcon className="size-3.5 ms-1.5" />
                            </Link>
                        </Button>
                    </div>
                )}

                {/* Return Requests Banner when pending returns arrive */}
                {pendingReturnsCount > 0 && (
                    <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="size-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
                                <RotateCcw className="size-5" />
                            </div>
                            <div>
                                <h3 className="font-bold text-sm text-foreground">
                                    {pendingReturnsCount} {isRtl ? 'طلبات إرجاع في انتظار المراجعة' : `Return Request${pendingReturnsCount > 1 ? 's' : ''} Awaiting Review`}
                                </h3>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    {isRtl
                                        ? 'قام العملاء بتقديم طلبات إرجاع لمنتجات من متجرك. قم بمعاينتها والموافقة عليها أو رفضها.'
                                        : 'Customers have submitted return requests for items from your store. Inspect and approve or reject them.'}
                                </p>
                            </div>
                        </div>

                        <Button size="sm" asChild className="shrink-0 font-semibold shadow-xs bg-amber-600 hover:bg-amber-700 text-white">
                            <Link href="/vendor/returns">
                                <span>{isRtl ? 'مراجعة طلبات الإرجاع' : 'Review Returns'}</span>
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
                                {resolveBilingual(store?.name, isRtl ? 'متجر التاجر' : 'Vendor Store')}
                            </h1>
                            <span
                                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                                    store?.status === 'approved'
                                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                        : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                }`}
                            >
                                {store?.status === 'approved'
                                    ? (isRtl ? 'معتمد' : 'approved')
                                    : (isRtl ? 'قيد المراجعة' : store?.status)}
                            </span>
                            {vendorStores.length > 1 && (
                                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                                    {vendorStores.length} {isRtl ? 'متاجر نشطة' : 'Active Storefronts'}
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {isRtl
                                ? `دعم المتاجر المتعددة مفعّل • نسبة العمولة: ${store?.commission_rate}% • إدارة المنتجات عبر جميع متاجرك.`
                                : `Multi-Storefront Enabled • Commission rate: ${store?.commission_rate}% • Manage your catalog across stores.`}
                        </p>
                    </div>

                    {/* Top Corner: Manage Stores, Edit Profile & Add Product */}
                    <div className="flex items-center gap-2 flex-wrap">
                        <Button variant="outline" size="sm" asChild className="h-9 text-xs font-semibold">
                            <Link href="/vendor/stores">
                                <StoreIcon className="size-3.5 me-1.5 text-primary" />
                                <span>{t('panel.my_stores', isRtl ? 'متاجري' : 'My Stores')}</span>
                            </Link>
                        </Button>

                        <Button variant="outline" size="sm" asChild className="h-9 text-xs font-semibold">
                            <Link href="/vendor/profile">
                                <UserCheck className="size-3.5 me-1.5 text-primary" />
                                <span>{t('panel.edit_profile', isRtl ? 'تعديل الملف الشخصي' : 'Edit Profile')}</span>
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
                                {isRtl ? 'رصيد المتجر' : 'Store Balance'}
                            </span>
                            <div className="text-2xl font-bold mt-1 text-foreground">
                                {format(stats.storeBalance)}
                            </div>
                            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                                {isRtl ? 'جاهز للسحب' : 'Ready for payout'}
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
                                {stats.publishedProducts} {isRtl ? 'نشط في المتجر' : 'active in store'}
                            </span>
                        </div>
                        <div className="size-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                            <Package className="size-5" />
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                        <div>
                            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                {isRtl ? 'طلبات معلقة' : 'Pending Orders'}
                            </span>
                            <div className="text-2xl font-bold mt-1 text-foreground">
                                {stats.pendingOrders}
                            </div>
                            <Link href="/vendor/orders" className="text-[11px] text-red-600 dark:text-red-400 font-semibold hover:underline">
                                {isRtl ? 'مطلوب اتخاذ إجراء ←' : 'Action required →'}
                            </Link>
                        </div>
                        <div className="size-11 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center">
                            <Clock className="size-5" />
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                        <div>
                            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                {isRtl ? 'إجمالي المنتجات المباعة' : 'Total Items Sold'}
                            </span>
                            <div className="text-2xl font-bold mt-1 text-foreground">
                                {stats.totalOrderItems}
                            </div>
                            <span className="text-[11px] text-muted-foreground">
                                {isRtl ? 'إجمالي وحدات الطلبات' : 'Total ordered units'}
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
                                <span>{t('panel.my_stores', isRtl ? 'متاجري' : 'My Storefronts')}</span>
                                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                                    {vendorStores.length}
                                </span>
                            </h2>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                {isRtl
                                    ? 'يمكنك تشغيل متاجر متعددة بعلامات تجارية مختلفة تحت حساب تاجر واحد. خصص المنتجات وتتبع الطلبات لكل متجر.'
                                    : 'You can run multiple branded storefronts under one vendor account. Assign products and track orders per store.'}
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <Button size="sm" asChild className="gap-1.5 font-bold shadow-xs">
                                <Link href="/vendor/stores?action=create">
                                    <Plus className="size-3.5" />
                                    <span>{isRtl ? 'إنشاء متجر جديد' : 'Create Storefront'}</span>
                                </Link>
                            </Button>
                            <Button variant="outline" size="sm" asChild className="text-xs font-semibold">
                                <Link href="/vendor/stores">
                                    <span>{isRtl ? 'إدارة الكل' : 'Manage All'}</span>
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
                                                        {isRtl ? (titleAr || titleEn) : titleEn}
                                                    </h3>
                                                    {isRtl ? (
                                                        titleAr && titleEn && (
                                                            <p className="text-xs text-muted-foreground font-sans">
                                                                {titleEn}
                                                            </p>
                                                        )
                                                    ) : (
                                                        titleAr && (
                                                            <p className="text-xs text-muted-foreground font-arabic">
                                                                {titleAr}
                                                            </p>
                                                        )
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
                                                {isApproved ? (isRtl ? 'معتمد' : 'approved') : (isRtl ? 'قيد المراجعة' : s.status)}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-border/60">
                                            <div className="text-muted-foreground flex items-center gap-1">
                                                <Package className="size-3.5 text-primary" />
                                                <span className="font-semibold text-foreground">{s.products_count ?? 0}</span> {isRtl ? 'منتج' : 'products'}
                                            </div>
                                            <div className="text-muted-foreground flex items-center gap-1">
                                                <DollarSign className="size-3.5 text-emerald-600" />
                                                <span className="font-semibold text-foreground">{format(s.balance || 0)}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-1.5 pt-3 mt-3 border-t border-border/60">
                                        <Button size="sm" variant="outline" asChild className="h-7 text-xs flex-1">
                                            <Link href={`/vendor/products?store_id=${s.id}`}>
                                                <Package className="size-3 me-1" />
                                                <span>{isRtl ? 'المنتجات' : 'Products'}</span>
                                            </Link>
                                        </Button>
                                        <Button size="sm" variant="ghost" asChild className="h-7 text-xs px-2" title={t('action.edit')}>
                                            <Link href="/vendor/stores" aria-label={t('action.edit')}>
                                                <Edit2 className="size-3" />
                                            </Link>
                                        </Button>
                                        <Button size="sm" variant="ghost" asChild className="h-7 text-xs px-2" title={isRtl ? 'عرض المتجر العام' : 'View public storefront'}>
                                            <a href={`/stores/${s.slug}`} target="_blank" rel="noopener noreferrer" aria-label={isRtl ? 'عرض المتجر العام' : 'View public storefront'}>
                                                <ExternalLink className="size-3" />
                                            </a>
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
                                {isRtl ? 'أحدث طلبات العملاء' : 'Recent Customer Orders'}
                            </h2>
                            <Button variant="ghost" size="sm" asChild className="text-xs h-7">
                                <Link href="/vendor/orders">
                                    <span>{isRtl ? 'إدارة الطلبات' : 'Manage Orders'}</span>
                                    <ArrowIcon className="size-3 ms-1" />
                                </Link>
                            </Button>
                        </div>

                        <div className="divide-y divide-border/60">
                            {recentOrderItems.length === 0 ? (
                                <p className="py-6 text-center text-xs text-muted-foreground">
                                    {isRtl ? 'لا توجد طلبات عملاء حتى الآن.' : 'No customer orders yet.'}
                                </p>
                            ) : (
                                recentOrderItems.map((item) => {
                                    const orderHref = item.order?.order_number ? `/vendor/orders/${item.order.order_number}` : null;
                                    const statusClasses =
                                        item.fulfillment_status === 'delivered'
                                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                            : item.fulfillment_status === 'shipped'
                                            ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20'
                                            : item.fulfillment_status === 'processing'
                                            ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                                            : ['cancelled', 'declined', 'refunded'].includes(item.fulfillment_status)
                                            ? 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
                                            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20';

                                    return (
                                        <div key={item.id} className="py-3 flex items-center justify-between gap-3 hover:bg-muted/30 px-2 rounded-xl transition-colors">
                                            <div>
                                                {orderHref ? (
                                                    <Link
                                                        href={orderHref}
                                                        className="font-semibold text-xs text-foreground hover:text-primary hover:underline transition-colors block"
                                                    >
                                                        {resolveBilingual(item.product_name, isRtl ? 'منتج' : 'Product')}
                                                    </Link>
                                                ) : (
                                                    <span className="font-semibold text-xs text-foreground block">
                                                        {resolveBilingual(item.product_name, isRtl ? 'منتج' : 'Product')}
                                                    </span>
                                                )}
                                                <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                                                    {orderHref ? (
                                                        <Link
                                                            href={orderHref}
                                                            className="font-mono text-primary hover:underline font-bold"
                                                        >
                                                            #{item.order?.order_number}
                                                        </Link>
                                                    ) : (
                                                        <span className="font-mono font-bold">—</span>
                                                    )}
                                                    <span>• {isRtl ? 'الكمية:' : 'Qty:'} {item.quantity} • {format(item.price)}</span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${statusClasses}`}>
                                                    {translateStatus(item.fulfillment_status, isRtl)}
                                                </span>
                                                {orderHref && (
                                                    <Button variant="ghost" size="sm" asChild className="h-7 w-7 p-0">
                                                        <Link href={orderHref} title={isRtl ? 'عرض تفاصيل الطلب' : 'View Order Details'}>
                                                            <ExternalLink className="size-3 text-muted-foreground" />
                                                        </Link>
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    {/* Vendor's Products */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-base font-bold text-foreground">
                                {isRtl ? 'منتجاتي في المتجر' : 'My Products'}
                            </h2>
                            <Button variant="ghost" size="sm" asChild className="text-xs h-7">
                                <Link href="/vendor/products">
                                    <span>{isRtl ? 'جميع المنتجات' : 'All Products'}</span>
                                    <ArrowIcon className="size-3 ms-1" />
                                </Link>
                            </Button>
                        </div>

                        <div className="divide-y divide-border/60">
                            {recentProducts.length === 0 ? (
                                <p className="py-6 text-center text-xs text-muted-foreground">
                                    {isRtl ? 'لا توجد منتجات في متجرك حتى الآن.' : 'No products in your store yet.'}
                                </p>
                            ) : (
                                recentProducts.map((p) => (
                                    <div key={p.id} className="py-3 flex items-center justify-between">
                                        <div>
                                            <div className="font-semibold text-xs text-foreground">
                                                {resolveBilingual(p.name, isRtl ? 'منتج' : 'Product')}
                                            </div>
                                            <div className="text-[11px] text-muted-foreground">
                                                {isRtl ? 'المخزون:' : 'Stock:'} {p.stock_quantity} • {format(p.price)}
                                            </div>
                                        </div>
                                        <span
                                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                                p.status === 'active' || p.status === 'published'
                                                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                                    : p.status === 'declined'
                                                    ? 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
                                                    : 'bg-muted text-muted-foreground border border-border'
                                            }`}
                                        >
                                            {p.status === 'active' || p.status === 'published'
                                                ? (isRtl ? 'معروض للبيع' : 'Published')
                                                : p.status === 'declined'
                                                ? (isRtl ? 'مرفوض' : 'Declined')
                                                : p.status === 'archived'
                                                ? (isRtl ? 'مؤرشف' : 'Archived')
                                                : (isRtl ? 'مسودة' : p.status)}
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
