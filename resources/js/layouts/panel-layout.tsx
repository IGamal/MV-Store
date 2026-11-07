import { Link, usePage } from '@inertiajs/react';
import { useLocale } from '@/hooks/use-locale';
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
} from 'lucide-react';
import { useState } from 'react';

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
    const { auth, pendingReviewsCount = 0 } = usePage<{
        auth: { user: { name: string; email: string; role: string; avatar?: string } };
        pendingReviewsCount?: number;
    }>().props;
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
    ];

    const vendorNav: PanelNavItem[] = [
        { label: t('panel.dashboard'), href: '/vendor/dashboard', icon: LayoutDashboard },
        { label: t('panel.products'), href: '/vendor/products', icon: Package },
        {
            label: t('panel.orders'),
            href: '/vendor/orders',
            icon: ShoppingCart,
            badge: newOrdersCount > 0 ? newOrdersCount : undefined,
        },
        { label: t('panel.returns'), href: '/vendor/returns', icon: RotateCcw },
        { label: t('panel.my_store'), href: '/vendor/store', icon: Store },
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
                        <Link href="/" target="_blank">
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

                    {/* Vendor Notifications Bell */}
                    {variant === 'vendor' && (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="sm" className="relative h-8 w-8 p-0 border-border/80 bg-card">
                                    <Bell className="size-4" />
                                    {newOrdersCount > 0 && (
                                        <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white animate-pulse">
                                            {newOrdersCount}
                                        </span>
                                    )}
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align={isRtl ? 'start' : 'end'} className="w-64 p-2">
                                <DropdownMenuLabel className="text-xs font-semibold">
                                    {t('panel.notifications')}
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                {newOrdersCount > 0 ? (
                                    <DropdownMenuItem asChild className="p-2 cursor-pointer">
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
                                    <div className="py-3 text-center text-xs text-muted-foreground">
                                        {t('panel.no_notifications')}
                                    </div>
                                )}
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
                            const isActive = currentPath === item.href || currentPath.startsWith(item.href + '/');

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
                                    const isActive = currentPath === item.href;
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
        </div>
    );
}
