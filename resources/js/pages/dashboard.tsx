import { Head, usePage } from '@inertiajs/react';
import { useLocale } from '@/hooks/use-locale';
import { dashboard } from '@/routes';
import {
    Store as StoreIcon,
    Package,
    ShoppingCart,
    Shield,
    TrendingUp,
    Users,
    CheckCircle,
} from 'lucide-react';

interface DashboardProps {
    userRole?: 'admin' | 'vendor' | 'user';
    store?: {
        id: number;
        name: Record<string, string>;
        balance: string;
        status: string;
    } | null;
    stats?: {
        totalStores: number;
        totalProducts: number;
        totalOrders: number;
    };
}

export default function Dashboard({
    userRole = 'user',
    store,
    stats = { totalStores: 1, totalProducts: 2, totalOrders: 0 },
}: DashboardProps) {
    const { auth } = usePage<{ auth: { user: { name: string; email: string } } }>().props;
    const { t, resolveBilingual } = useLocale();

    return (
        <>
            <Head title="Dashboard - MV-Store" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Welcome & Role Banner */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-border/80 bg-card p-6 shadow-xs">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <span className="text-2xl font-bold tracking-tight">
                                Welcome, {auth.user.name}
                            </span>
                            <span
                                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full capitalize ${
                                    userRole === 'admin'
                                        ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20'
                                        : userRole === 'vendor'
                                        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                        : 'bg-primary/10 text-primary border border-primary/20'
                                }`}
                            >
                                {userRole} Account
                            </span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            {userRole === 'admin' && 'You have full administration access over vendors, stores, and catalog.'}
                            {userRole === 'vendor' && 'Manage your store products, track inventory, and view earnings.'}
                            {userRole === 'user' && 'Track your orders, view saved items, and manage addresses.'}
                        </p>
                    </div>

                    {store && (
                        <div className="flex items-center gap-3 bg-muted/60 p-3.5 rounded-xl border border-border/60">
                            <StoreIcon className="size-8 text-primary" />
                            <div>
                                <div className="text-xs text-muted-foreground">Store Name</div>
                                <div className="text-sm font-bold">{resolveBilingual(store.name, 'My Store')}</div>
                                <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                                    Balance: ${Number(store.balance).toFixed(2)}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Metrics Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="rounded-xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                        <div>
                            <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                                Platform Stores
                            </span>
                            <div className="text-2xl font-extrabold mt-1">{stats.totalStores}</div>
                            <span className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-1 font-medium">
                                <CheckCircle className="size-3" />
                                Multi-vendor active
                            </span>
                        </div>
                        <div className="size-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                            <StoreIcon className="size-5" />
                        </div>
                    </div>

                    <div className="rounded-xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                        <div>
                            <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                                Total Catalog Products
                            </span>
                            <div className="text-2xl font-extrabold mt-1">{stats.totalProducts}</div>
                            <span className="text-xs text-primary flex items-center gap-1 mt-1 font-medium">
                                <TrendingUp className="size-3" />
                                Bilingual AR / EN
                            </span>
                        </div>
                        <div className="size-11 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
                            <Package className="size-5" />
                        </div>
                    </div>

                    <div className="rounded-xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                        <div>
                            <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                                Customer Orders
                            </span>
                            <div className="text-2xl font-extrabold mt-1">{stats.totalOrders}</div>
                            <span className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                                Escrow checkout enabled
                            </span>
                        </div>
                        <div className="size-11 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                            <ShoppingCart className="size-5" />
                        </div>
                    </div>
                </div>

                {/* Multi-Vendor Quick Info */}
                <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs">
                    <h3 className="font-bold text-base mb-2">Multi-Vendor & Localization Status</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-muted-foreground">
                        <div className="p-3.5 rounded-xl bg-muted/40 border border-border/50">
                            <div className="font-semibold text-foreground mb-1">🌐 Bilingual Engine (AR / EN)</div>
                            <div>
                                Full Arabic and English support is active. Switch language from the top bar at any time to preview complete RTL direction flipping and Arabic translations.
                            </div>
                        </div>
                        <div className="p-3.5 rounded-xl bg-muted/40 border border-border/50">
                            <div className="font-semibold text-foreground mb-1">🌓 Theme Engine (Light / Dark)</div>
                            <div>
                                Instant toggle between Light and Dark mode using the sun/moon icon above. Stored client-side and synchronized seamlessly.
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
