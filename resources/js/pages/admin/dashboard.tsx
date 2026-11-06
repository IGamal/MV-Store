import { Head, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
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
    const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

    return (
        <PanelLayout variant="admin" title="Admin Dashboard">
            <Head title="Admin Dashboard - MV-Store" />

            <div className="space-y-6">
                {/* Header Welcome */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground">
                            {t('panel.admin_title')}
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            Manage multi-vendor stores, approve products, configure categories and review customer orders.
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
                                {stats.totalStores} registered stores
                            </span>
                        </div>
                        <div className="size-11 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                            <Users className="size-5" />
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                        <div>
                            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                Pending Stores
                            </span>
                            <div className="text-2xl font-bold mt-1 text-foreground">{stats.pendingStores}</div>
                            <Link href="/admin/stores" className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold hover:underline">
                                Review stores &rarr;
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
                            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                                Active in catalog
                            </span>
                        </div>
                        <div className="size-11 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
                            <Package className="size-5" />
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                        <div>
                            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                Total Sales
                            </span>
                            <div className="text-2xl font-bold mt-1 text-foreground">
                                ${stats.totalRevenue.toFixed(2)}
                            </div>
                            <span className="text-[11px] text-muted-foreground">
                                Across {stats.totalOrders} customer orders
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
                                Recent Stores
                            </h2>
                            <Button variant="ghost" size="sm" asChild className="text-xs h-7">
                                <Link href="/admin/stores">
                                    <span>View All</span>
                                    <ArrowIcon className="size-3 ms-1" />
                                </Link>
                            </Button>
                        </div>

                        <div className="divide-y divide-border/60">
                            {recentStores.length === 0 ? (
                                <p className="py-6 text-center text-xs text-muted-foreground">No stores created yet.</p>
                            ) : (
                                recentStores.map((st) => (
                                    <div key={st.id} className="py-3 flex items-center justify-between">
                                        <div>
                                            <div className="font-semibold text-xs text-foreground">
                                                {resolveBilingual(st.name, 'Store')}
                                            </div>
                                            <div className="text-[11px] text-muted-foreground">
                                                Owner: {st.user?.name} ({st.user?.email})
                                            </div>
                                        </div>
                                        <span
                                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                                st.status === 'approved'
                                                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                                    : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                            }`}
                                        >
                                            {st.status}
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
                                Recent Customer Orders
                            </h2>
                            <Button variant="ghost" size="sm" asChild className="text-xs h-7">
                                <Link href="/admin/orders">
                                    <span>View All</span>
                                    <ArrowIcon className="size-3 ms-1" />
                                </Link>
                            </Button>
                        </div>

                        <div className="divide-y divide-border/60">
                            {recentOrders.length === 0 ? (
                                <p className="py-6 text-center text-xs text-muted-foreground">No customer orders yet.</p>
                            ) : (
                                recentOrders.map((ord) => (
                                    <div key={ord.id} className="py-3 flex items-center justify-between">
                                        <div>
                                            <div className="font-semibold text-xs text-foreground">
                                                {ord.order_number}
                                            </div>
                                            <div className="text-[11px] text-muted-foreground">
                                                {ord.user?.name} • ${Number(ord.total).toFixed(2)}
                                            </div>
                                        </div>
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 uppercase">
                                            {ord.status}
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
