import { Head, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { Button } from '@/components/ui/button';
import {
    Users,
    Store,
    Package,
    ShoppingCart,
    FolderTree,
    Tag,
    Clock,
    DollarSign,
    CheckCircle2,
    AlertCircle,
    ArrowRight,
    ArrowLeft,
} from 'lucide-react';

interface AdminDashboardProps {
    stats: {
        totalVendors: number;
        totalStores: number;
        pendingStores: number;
        totalProducts: number;
        pendingProducts: number;
        totalCategories: number;
        totalBrands: number;
        totalOrders: number;
        totalRevenue: number;
    };
    recentStores: Array<{
        id: number;
        name: Record<string, string>;
        status: string;
        user: { name: string; email: string };
    }>;
    recentProducts: Array<{
        id: number;
        name: Record<string, string>;
        price: string;
        status: string;
        store: { name: Record<string, string> };
    }>;
    recentOrders: Array<{
        id: number;
        order_number: string;
        total: string;
        status: string;
        user: { name: string; email: string };
    }>;
}

export default function AdminDashboard({
    stats,
    recentStores = [],
    recentProducts = [],
    recentOrders = [],
}: AdminDashboardProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();
    const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

    return (
        <PanelLayout variant="admin" title={t('panel.admin_title', isRtl ? 'لوحة تحكم الإدارة' : 'Admin Dashboard')}>
            <Head title={`${isRtl ? 'لوحة تحكم الإدارة' : 'Admin Dashboard'} - MV-Store`} />

            <div className="space-y-6">
                {/* Header Welcome */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground">
                            {t('panel.admin_title', isRtl ? 'لوحة تحكم الإدارة' : 'Admin Dashboard')}
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            {isRtl
                                ? 'إدارة متاجر التجار، الموافقة على المنتجات، ضبط الأقسام ومراجعة طلبات العملاء.'
                                : 'Manage multi-vendor stores, approve products, configure categories and review customer orders.'}
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button asChild size="sm" className="font-semibold shadow-xs">
                            <Link href="/admin/vendors">
                                <span>{t('action.add_vendor')}</span>
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* KPI Metrics Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                        <div>
                            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                {t('panel.vendors')}
                            </span>
                            <div className="text-2xl font-bold mt-1 text-foreground">{stats.totalVendors}</div>
                            <span className="text-[11px] text-muted-foreground mt-1 inline-block">
                                {stats.totalStores} {isRtl ? 'متاجر مسجلة' : 'registered stores'}
                            </span>
                        </div>
                        <div className="size-11 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                            <Users className="size-5" />
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                        <div>
                            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                {isRtl ? 'متاجر قيد المراجعة' : 'Pending Stores'}
                            </span>
                            <div className="text-2xl font-bold mt-1 text-foreground">{stats.pendingStores}</div>
                            <Link href="/admin/stores" className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold hover:underline">
                                {isRtl ? 'مراجعة المتاجر ←' : 'Review stores →'}
                            </Link>
                        </div>
                        <div className="size-11 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
                            <Store className="size-5" />
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                        <div>
                            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                {t('panel.products')}
                            </span>
                            <div className="text-2xl font-bold mt-1 text-foreground">{stats.totalProducts}</div>
                            <span className={`text-[11px] font-medium ${stats.pendingProducts > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                {stats.pendingProducts > 0
                                    ? (isRtl ? `${stats.pendingProducts} بانتظار المراجعة` : `${stats.pendingProducts} pending review`)
                                    : (isRtl ? 'نشط في الكتالوج' : 'Active in catalog')}
                            </span>
                        </div>
                        <div className="size-11 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
                            <Package className="size-5" />
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                        <div>
                            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                {isRtl ? 'إجمالي المبيعات' : 'Total Sales'}
                            </span>
                            <div className="text-2xl font-bold mt-1 text-foreground">
                                {format(stats.totalRevenue)}
                            </div>
                            <span className="text-[11px] text-muted-foreground">
                                {isRtl
                                    ? `عبر ${stats.totalOrders} طلبات عملاء`
                                    : `Across ${stats.totalOrders} customer orders`}
                            </span>
                        </div>
                        <div className="size-11 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                            <DollarSign className="size-5" />
                        </div>
                    </div>
                </div>

                {/* Grid of Quick Actions & Recent Tables */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Recent Stores */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-base font-bold text-foreground">
                                {isRtl ? 'أحدث المتاجر' : 'Recent Stores'}
                            </h2>
                            <Button variant="ghost" size="sm" asChild className="text-xs h-7">
                                <Link href="/admin/stores">
                                    <span>{isRtl ? 'عرض الكل' : 'View All'}</span>
                                    <ArrowIcon className="size-3 ms-1" />
                                </Link>
                            </Button>
                        </div>

                        <div className="divide-y divide-border/60">
                            {recentStores.length === 0 ? (
                                <p className="py-6 text-center text-xs text-muted-foreground">
                                    {isRtl ? 'لا توجد متاجر مضافة بعد.' : 'No stores created yet.'}
                                </p>
                            ) : (
                                recentStores.map((st) => (
                                    <div key={st.id} className="py-3 flex items-center justify-between gap-2">
                                        <div className="min-w-0">
                                            <div className="font-semibold text-xs text-foreground truncate">
                                                {resolveBilingual(st.name, isRtl ? 'متجر' : 'Store')}
                                            </div>
                                            <div className="text-[11px] text-muted-foreground truncate">
                                                {isRtl ? 'المالك:' : 'Owner:'} {st.user?.name} (<span dir="ltr">{st.user?.email}</span>)
                                            </div>
                                        </div>
                                        <span
                                            className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                                st.status === 'approved'
                                                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                                    : st.status === 'suspended' || st.status === 'blocked' || st.status === 'rejected'
                                                    ? 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
                                                    : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                            }`}
                                        >
                                            {st.status === 'approved'
                                                ? (isRtl ? 'معتمد' : 'Approved')
                                                : st.status === 'pending'
                                                ? (isRtl ? 'قيد الانتظار' : 'Pending')
                                                : st.status === 'rejected'
                                                ? (isRtl ? 'مرفوض' : 'Rejected')
                                                : st.status === 'suspended' || st.status === 'blocked'
                                                ? (isRtl ? 'محظور' : 'Blocked')
                                                : st.status}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Recent Customer Orders */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-base font-bold text-foreground">
                                {isRtl ? 'أحدث طلبات العملاء' : 'Recent Customer Orders'}
                            </h2>
                            <Button variant="ghost" size="sm" asChild className="text-xs h-7">
                                <Link href="/admin/orders">
                                    <span>{isRtl ? 'عرض الكل' : 'View All'}</span>
                                    <ArrowIcon className="size-3 ms-1" />
                                </Link>
                            </Button>
                        </div>

                        <div className="divide-y divide-border/60">
                            {recentOrders.length === 0 ? (
                                <p className="py-6 text-center text-xs text-muted-foreground">
                                    {isRtl ? 'لا توجد طلبات عملاء بعد.' : 'No customer orders yet.'}
                                </p>
                            ) : (
                                recentOrders.map((ord) => (
                                    <div key={ord.id} className="py-3 flex items-center justify-between">
                                        <div>
                                            <div className="font-semibold text-xs text-foreground">
                                                {ord.order_number}
                                            </div>
                                            <div className="text-[11px] text-muted-foreground">
                                                {ord.user?.name} • {format(ord.total)}
                                            </div>
                                        </div>
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 uppercase">
                                            {t(`status.${ord.status}` as any) !== `status.${ord.status}`
                                                ? t(`status.${ord.status}` as any)
                                                : ord.status}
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
