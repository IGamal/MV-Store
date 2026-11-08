import { Link, usePage, router } from '@inertiajs/react';
import { useLocale } from '@/hooks/use-locale';
import { useRealtimeNotifications } from '@/hooks/use-realtime-notifications';
import { Toaster } from '@/components/ui/sonner';
import LanguageThemeControls from '@/components/language-theme-controls';
import StoreLogo from '@/components/store-logo';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    LayoutDashboard,
    FolderTree,
    Tag,
    Users,
    Store,
    Package,
    ShoppingCart,
    Star,
    Ticket,
    Bell,
    UserCheck,
    LogOut,
    ExternalLink,
    Menu,
    X,
    MessageSquare,
    Search,
    Headphones,
    RotateCcw,
    CheckCheck,
    DollarSign,
    BarChart3,
    ShieldAlert,
    Flame,
    Image as ImageIcon,
    Activity,
} from 'lucide-react';
import { useState } from 'react';

interface NotificationItem {
    id: string;
    type: string;
    title: string;
    message: string;
    url: string;
    read: boolean;
    created_at: string;
}

interface SharedPageProps {
    auth: { user: { name: string; email: string; role: string; avatar?: string } };
    pendingReviewsCount?: number;
    notifications?: {
        unreadCount: number;
        list: NotificationItem[];
    };
    [key: string]: unknown;
}

interface PanelLayoutProps {
    variant: 'admin' | 'vendor' | 'cs';
    title?: string;
    newOrdersCount?: number;
    openChatsCount?: number;
    children: React.ReactNode;
}

interface PanelNavItem {
    label: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number | string;
}

export default function PanelLayout({
    variant,
    title,
    newOrdersCount = 0,
    openChatsCount = 0,
    children,
}: PanelLayoutProps) {
    const pageProps = usePage<SharedPageProps>().props as any;
    const { auth, pendingReviewsCount = 0, notifications: initialNotifications } = pageProps;
    const currentStore = pageProps.store || (pageProps.stores && pageProps.stores[0]);
    const storefrontUrl = currentStore?.slug ? `/stores/${currentStore.slug}` : (variant === 'vendor' ? '/vendor/stores' : '/');

    // Realtime Notifications Hook
    const {
        notifications: liveNotifications,
        unreadCount: realtimeUnreadCount,
        hasPulse,
        markAsRead,
        markAllAsRead,
    } = useRealtimeNotifications(initialNotifications);

    const unreadCount = realtimeUnreadCount ?? 0;
    const { url } = usePage();
    const { t, isRtl } = useLocale();
    const [mobileOpen, setMobileOpen] = useState(false);

    const adminNav: PanelNavItem[] = [
        { label: t('panel.dashboard'), href: '/admin/dashboard', icon: LayoutDashboard },
        { label: t('panel.categories'), href: '/admin/categories', icon: FolderTree },
        { label: t('panel.brands'), href: '/admin/brands', icon: Tag },
        { label: t('panel.vendors'), href: '/admin/vendors', icon: Users },
        { label: t('panel.stores'), href: '/admin/stores', icon: Store },
        { label: t('panel.products'), href: '/admin/products', icon: Package },
        { label: t('panel.orders'), href: '/admin/orders', icon: ShoppingCart },
        { label: t('panel.returns', 'Returns'), href: '/admin/returns', icon: RotateCcw },
        {
            label: t('panel.reviews'),
            href: '/admin/reviews',
            icon: Star,
            badge: pendingReviewsCount > 0 ? pendingReviewsCount : undefined,
        },
        {
            label: t('panel.coupons'),
            href: '/admin/coupons',
            icon: Ticket,
        },
        {
            label: t('panel.payouts', 'Payouts'),
            href: '/admin/payouts',
            icon: DollarSign,
        },
        {
            label: t('panel.disputes', 'Disputes'),
            href: '/admin/disputes',
            icon: ShieldAlert,
        },
        {
            label: 'Flash Deals',
            href: '/admin/flash-deals',
            icon: Flame,
        },
        {
            label: 'Banners CMS',
            href: '/admin/banners',
            icon: ImageIcon,
        },
        {
            label: 'Audit Logs',
            href: '/admin/audit-logs',
            icon: Activity,
        },
    ];

    const vendorNav: PanelNavItem[] = [
        { label: t('panel.dashboard'), href: '/vendor/dashboard', icon: LayoutDashboard },
        { label: t('panel.my_stores', 'My Stores'), href: '/vendor/stores', icon: Store },
        { label: t('panel.products'), href: '/vendor/products', icon: Package },
        {
            label: t('panel.orders'),
            href: '/vendor/orders',
            icon: ShoppingCart,
            badge: newOrdersCount > 0 ? newOrdersCount : undefined,
        },
        { label: t('panel.returns'), href: '/vendor/returns', icon: RotateCcw },
        { label: t('panel.payouts', 'Payouts'), href: '/vendor/payouts', icon: DollarSign },
        { label: t('panel.analytics', 'Analytics'), href: '/vendor/analytics', icon: BarChart3 },
        { label: t('panel.messages', 'Messages'), href: '/vendor/messages', icon: MessageSquare },
        { label: t('panel.disputes', 'Disputes'), href: '/vendor/disputes', icon: ShieldAlert },
    ];

    const csNav: PanelNavItem[] = [
        { label: t('cs.dashboard'), href: '/cs/dashboard', icon: LayoutDashboard },
        {
            label: t('cs.support_chats'),
            href: '/cs/dashboard',
            icon: MessageSquare,
            badge: openChatsCount > 0 ? openChatsCount : undefined,
        },
        { label: t('cs.order_lookup'), href: '/cs/orders', icon: Search },
    ];

    const navItems = variant === 'admin' ? adminNav : variant === 'vendor' ? vendorNav : csNav;
    const currentPath = url.split('?')[0];

    const panelLabel =
        variant === 'admin'
            ? t('panel.admin_title')
            : variant === 'vendor'
            ? t('panel.vendor_title')
            : t('cs.title');

    return (
        <div className="min-h-screen bg-muted/20 flex flex-col selection:bg-primary selection:text-primary-foreground">
            {/* Top Bar for Panels */}
            <header className="sticky top-0 z-40 h-16 border-b border-border/70 bg-card/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    {/* Mobile toggle */}
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setMobileOpen(!mobileOpen)}
                        className="lg:hidden h-9 w-9 p-0"
                    >
                        {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
                    </Button>

                    <Link href="/" className="flex items-center gap-2">
                        <StoreLogo />
                    </Link>

                    <div className="hidden sm:flex items-center gap-2 ms-4 ps-4 border-s border-border">
                        <span
                            className={`text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                                variant === 'admin'
                                    ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20'
                                    : variant === 'vendor'
                                    ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                    : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                            }`}
                        >
                            {panelLabel}
                        </span>
                    </div>
                </div>

                {/* Right / Left actions */}
                <div className="flex items-center gap-2 sm:gap-3">
                    {/* View Storefront */}
                    <Button variant="ghost" size="sm" asChild className="hidden md:inline-flex text-xs font-medium">
                        <Link href={storefrontUrl} target={storefrontUrl.startsWith('/stores/') ? '_blank' : undefined}>
                            <ExternalLink className="size-3.5 me-1.5" />
                            <span>{t('panel.view_storefront')}</span>
                        </Link>
                    </Button>

                    {/* Vendor: Top Corner Edit Profile Shortcut */}
                    {variant === 'vendor' && (
                        <Button variant="outline" size="sm" asChild className="h-8 text-xs font-medium border-border/80 bg-card">
                            <Link href="/vendor/profile">
                                <UserCheck className="size-3.5 me-1.5 text-primary" />
                                <span>{t('panel.edit_profile')}</span>
                            </Link>
                        </Button>
                    )}

                    {/* Real-time Notifications Bell (Admin & Vendor) */}
                    {(variant === 'vendor' || variant === 'admin') && (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className={`relative h-8 w-8 p-0 border-border/80 bg-card transition-all ${
                                        hasPulse ? 'animate-bounce ring-2 ring-primary' : ''
                                    }`}
                                >
                                    <Bell className="size-4" />
                                    {unreadCount > 0 && (
                                        <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white animate-pulse">
                                            {unreadCount > 99 ? '99+' : unreadCount}
                                        </span>
                                    )}
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align={isRtl ? 'start' : 'end'} className="w-80 p-0 rounded-2xl shadow-xl overflow-hidden border border-border">
                                <div className="flex items-center justify-between p-3 border-b border-border/60 bg-muted/40">
                                    <div className="flex items-center gap-1.5">
                                        <Bell className="size-3.5 text-primary" />
                                        <span className="text-xs font-bold text-foreground">{t('panel.notifications')}</span>
                                        {unreadCount > 0 && (
                                            <span className="rounded-full bg-red-500/10 text-red-600 dark:text-red-400 text-[10px] font-semibold px-1.5 py-0.5">
                                                {unreadCount}
                                            </span>
                                        )}
                                    </div>
                                    {unreadCount > 0 && (
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                markAllAsRead();
                                            }}
                                            className="text-[11px] text-muted-foreground hover:text-primary transition-colors flex items-center gap-1 cursor-pointer"
                                        >
                                            <CheckCheck className="size-3" />
                                            <span>Mark all read</span>
                                        </button>
                                    )}
                                </div>

                                <div className="max-h-80 overflow-y-auto divide-y divide-border/40">
                                    {liveNotifications && liveNotifications.length > 0 ? (
                                        liveNotifications.map((item) => {
                                            const getIconBox = () => {
                                                switch (item.type) {
                                                    case 'store_created':
                                                    case 'store_updated':
                                                    case 'store_deleted':
                                                    case 'store_status_updated':
                                                        return (
                                                            <div className="size-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 bg-blue-500/15 text-blue-600 dark:text-blue-400">
                                                                <Store className="size-3.5" />
                                                            </div>
                                                        );
                                                    case 'product_created':
                                                    case 'product_updated':
                                                    case 'product_deleted':
                                                    case 'product_approved':
                                                    case 'product_declined':
                                                        return (
                                                            <div className="size-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                                                                <Package className="size-3.5" />
                                                            </div>
                                                        );
                                                    case 'review_created':
                                                    case 'review_updated':
                                                    case 'review_approved':
                                                        return (
                                                            <div className="size-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 bg-amber-500/15 text-amber-600 dark:text-amber-400">
                                                                <Star className="size-3.5 fill-amber-500" />
                                                            </div>
                                                        );
                                                    case 'order_created':
                                                        return (
                                                            <div className="size-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                                                                <ShoppingCart className="size-3.5" />
                                                            </div>
                                                        );
                                                    case 'return_requested':
                                                    case 'return_request_created':
                                                        return (
                                                            <div className="size-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 bg-rose-500/15 text-rose-600 dark:text-rose-400">
                                                                <RotateCcw className="size-3.5" />
                                                            </div>
                                                        );
                                                    default:
                                                        return (
                                                            <div className="size-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 bg-primary/10 text-primary">
                                                                <Bell className="size-3.5" />
                                                            </div>
                                                        );
                                                }
                                            };

                                            return (
                                                <DropdownMenuItem
                                                    asChild
                                                    key={item.id}
                                                    className="p-0 cursor-pointer focus:bg-muted/60"
                                                >
                                                    <Link
                                                        href={!item.read ? `/notifications/${item.id}/go` : item.url}
                                                        className={`w-full p-3 text-start transition-colors flex items-start gap-2.5 ${
                                                            !item.read ? 'bg-primary/5 dark:bg-primary/10' : ''
                                                        }`}
                                                    >
                                                        {getIconBox()}
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center justify-between gap-1">
                                                                <span className={`text-xs truncate ${!item.read ? 'font-bold text-foreground' : 'font-medium text-muted-foreground'}`}>
                                                                    {item.title}
                                                                </span>
                                                                {!item.read && (
                                                                    <span className="size-1.5 rounded-full bg-red-600 shrink-0" />
                                                                )}
                                                            </div>
                                                            <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5 leading-snug">
                                                                {item.message}
                                                            </p>
                                                            <span className="text-[10px] text-muted-foreground/70 block mt-1">
                                                                {item.created_at}
                                                            </span>
                                                        </div>
                                                    </Link>
                                                </DropdownMenuItem>
                                            );
                                        })
                                    ) : newOrdersCount > 0 ? (
                                        <DropdownMenuItem asChild className="p-3 cursor-pointer">
                                            <Link href="/vendor/orders" className="flex flex-col gap-1">
                                                <span className="font-semibold text-xs text-primary">
                                                    {newOrdersCount} {t('panel.new_orders_alert')}
                                                </span>
                                                <span className="text-[11px] text-muted-foreground">
                                                    Click to view and accept customer orders.
                                                </span>
                                            </Link>
                                        </DropdownMenuItem>
                                    ) : (
                                        <div className="py-8 text-center text-xs text-muted-foreground flex flex-col items-center justify-center gap-1.5">
                                            <Bell className="size-5 text-muted-foreground/40 stroke-1" />
                                            <span>{t('panel.no_notifications')}</span>
                                        </div>
                                    )}
                                </div>

                                <div className="p-2 border-t border-border/60 bg-muted/20 text-center flex items-center justify-between text-[11px]">
                                    {variant === 'admin' ? (
                                        <>
                                            <Link href="/admin/stores" className="text-primary hover:underline px-1.5 py-0.5 font-medium">
                                                Stores
                                            </Link>
                                            <Link href="/admin/products" className="text-primary hover:underline px-1.5 py-0.5 font-medium">
                                                Products
                                            </Link>
                                            <Link href="/admin/reviews" className="text-primary hover:underline px-1.5 py-0.5 font-medium">
                                                Reviews
                                            </Link>
                                            <Link href="/admin/orders" className="text-primary hover:underline px-1.5 py-0.5 font-medium">
                                                Orders
                                            </Link>
                                        </>
                                    ) : (
                                        <>
                                            <Link href="/vendor/orders" className="text-primary hover:underline px-2 py-0.5 font-medium">
                                                All Orders
                                            </Link>
                                            <Link href="/vendor/returns" className="text-primary hover:underline px-2 py-0.5 font-medium">
                                                All Returns
                                            </Link>
                                            <Link href="/vendor/products" className="text-primary hover:underline px-2 py-0.5 font-medium">
                                                All Products
                                            </Link>
                                        </>
                                    )}
                                </div>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}

                    {/* Language & Theme Controls */}
                    <LanguageThemeControls compact />

                    {/* User profile dropdown & logout */}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-9 gap-2 px-2">
                                <div className="size-7 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-xs">
                                    {auth.user.name.charAt(0)}
                                </div>
                                <span className="hidden sm:inline-block text-xs font-medium max-w-[100px] truncate">
                                    {auth.user.name}
                                </span>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align={isRtl ? 'start' : 'end'} className="w-48">
                            <DropdownMenuLabel className="text-xs">
                                <div className="font-semibold truncate">{auth.user.name}</div>
                                <div className="text-[11px] text-muted-foreground truncate font-normal">
                                    {auth.user.email}
                                </div>
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem asChild className="cursor-pointer text-xs text-destructive">
                                <Link href="/logout" method="post" as="button" className="w-full flex items-center gap-2">
                                    <LogOut className="size-3.5" />
                                    <span>{t('panel.logout')}</span>
                                </Link>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </header>

            {/* Layout Body: Dynamic Sidebar (Left in English, Right in Arabic) + Content */}
            <div className={`flex flex-1 ${isRtl ? 'flex-row-reverse' : 'flex-row'}`}>
                {/* Desktop Sidebar */}
                <aside
                    className={`hidden lg:flex flex-col w-64 border-border/70 bg-card p-4 shrink-0 ${
                        isRtl ? 'border-s' : 'border-e'
                    }`}
                >
                    <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-3 mb-3">
                        {panelLabel}
                    </div>

                    <nav className="flex flex-col gap-1 flex-1">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            const isActive = currentPath === item.href ||
                                currentPath.startsWith(item.href + '/') ||
                                (item.href === '/vendor/stores' && currentPath === '/vendor/store');

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    prefetch
                                    preserveScroll
                                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                                        isActive
                                            ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                                            : 'text-muted-foreground hover:bg-muted/80 hover:text-foreground'
                                    }`}
                                >
                                    <div className="flex items-center gap-2.5">
                                        <Icon className="size-4 shrink-0" />
                                        <span>{item.label}</span>
                                    </div>
                                    {item.badge && (
                                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 text-[10px] font-bold text-white">
                                            {item.badge}
                                        </span>
                                    )}
                                </Link>
                            );
                        })}
                    </nav>
                </aside>

                {/* Mobile Drawer Sidebar */}
                {mobileOpen && (
                    <div
                        className="fixed inset-0 z-50 bg-black/50 lg:hidden"
                        onClick={() => setMobileOpen(false)}
                    >
                        <aside
                            className={`fixed inset-y-0 ${
                                isRtl ? 'right-0' : 'left-0'
                            } w-64 bg-card p-4 shadow-xl z-50 flex flex-col`}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex items-center justify-between mb-4 pb-3 border-b border-border">
                                <span className="font-bold text-sm">
                                    {panelLabel}
                                </span>
                                <Button variant="ghost" size="sm" onClick={() => setMobileOpen(false)}>
                                    <X className="size-4" />
                                </Button>
                            </div>

                            <nav className="flex flex-col gap-1.5 flex-1">
                                {navItems.map((item) => {
                                    const Icon = item.icon;
                                    const isActive = currentPath === item.href ||
                                        currentPath.startsWith(item.href + '/') ||
                                        (item.href === '/vendor/stores' && currentPath === '/vendor/store');
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            prefetch
                                            preserveScroll
                                            onClick={() => setMobileOpen(false)}
                                            className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium ${
                                                isActive
                                                    ? 'bg-primary text-primary-foreground font-semibold'
                                                    : 'text-muted-foreground hover:bg-muted/80 hover:text-foreground'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2.5">
                                                <Icon className="size-4" />
                                                <span>{item.label}</span>
                                            </div>
                                            {item.badge && (
                                                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 text-[10px] font-bold text-white">
                                                    {item.badge}
                                                </span>
                                            )}
                                        </Link>
                                    );
                                })}
                            </nav>
                        </aside>
                    </div>
                )}

                {/* Main Content Area */}
                <main className="flex-1 p-4 sm:p-6 md:p-8 min-w-0 overflow-y-auto">
                    {children}
                </main>
            </div>

            {/* In-app Toast Notifications */}
            <Toaster />
        </div>
    );
}
