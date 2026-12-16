import { Link, usePage, router } from '@inertiajs/react';
import { useLocale } from '@/hooks/use-locale';
import { useRealtimeNotifications, localizeNotificationTitle, localizeNotificationMessage } from '@/hooks/use-realtime-notifications';
import { Toaster } from '@/components/ui/sonner';
import LanguageThemeControls from '@/components/language-theme-controls';
import CurrencySwitcher from '@/components/currency-switcher';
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
    Wallet,
    Sparkles,
    Crown,
    Truck,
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
    adminBadges?: {
        pendingStores: number;
        pendingProducts?: number;
        pendingPayouts: number;
        escalatedDisputes: number;
        pendingReturns: number;
        pendingOrders: number;
        pendingGoodwillCredits?: number;
    } | null;
    vendorBadges?: {
        pendingOrders: number;
        pendingReturns: number;
        openDisputes: number;
        unreadMessages: number;
    } | null;
    csBadges?: {
        openChats: number;
        myAcceptedChats: number;
        pendingReturns: number;
        pendingDisputes: number;
    } | null;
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

interface PanelNavSection {
    title?: string;
    items: PanelNavItem[];
}

export default function PanelLayout({
    variant,
    title,
    newOrdersCount = 0,
    openChatsCount = 0,
    children,
}: PanelLayoutProps) {
    const pageProps = usePage<SharedPageProps>().props as any;
    const { auth, pendingReviewsCount = 0, adminBadges, vendorBadges, csBadges, notifications: initialNotifications } = pageProps;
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

    const adminSections: PanelNavSection[] = [
        {
            items: [
                { label: t('panel.dashboard'), href: '/admin/dashboard', icon: LayoutDashboard },
            ],
        },
        {
            title: isRtl ? 'الكتالوج' : 'Catalog',
            items: [
                { label: t('panel.categories'), href: '/admin/categories', icon: FolderTree },
                { label: t('panel.brands'), href: '/admin/brands', icon: Tag },
                {
                    label: t('panel.products'),
                    href: '/admin/products',
                    icon: Package,
                    badge: adminBadges?.pendingProducts || undefined,
                },
            ],
        },
        {
            title: isRtl ? 'المتاجر والثقة' : 'Marketplace & Trust',
            items: [
                { label: t('panel.vendors'), href: '/admin/vendors', icon: Users },
                {
                    label: t('panel.stores'),
                    href: '/admin/stores',
                    icon: Store,
                    badge: adminBadges?.pendingStores || undefined,
                },
                { label: t('panel.tiers', 'Vendor Tiers'), href: '/admin/tiers', icon: Crown },
                {
                    label: t('panel.reviews'),
                    href: '/admin/reviews',
                    icon: Star,
                    badge: pendingReviewsCount > 0 ? pendingReviewsCount : undefined,
                },
            ],
        },
        {
            title: isRtl ? 'الطلبات والدعم' : 'Orders & Support',
            items: [
                {
                    label: t('panel.orders'),
                    href: '/admin/orders',
                    icon: ShoppingCart,
                    badge: adminBadges?.pendingOrders || undefined,
                },
                { label: t('panel.shipments', 'Shipments & Logistics'), href: '/admin/shipments', icon: Truck },
                {
                    label: t('panel.returns', 'Returns'),
                    href: '/admin/returns',
                    icon: RotateCcw,
                    badge: adminBadges?.pendingReturns || undefined,
                },
                {
                    label: t('panel.disputes', 'Disputes'),
                    href: '/admin/disputes',
                    icon: ShieldAlert,
                    badge: adminBadges?.escalatedDisputes || undefined,
                },
                {
                    label: t('panel.goodwill_credits', 'Goodwill Credits'),
                    href: '/admin/goodwill-credits',
                    icon: Wallet,
                    badge: adminBadges?.pendingGoodwillCredits || undefined,
                },
            ],
        },
        {
            title: isRtl ? 'التسويق والمالية' : 'Growth, Finance & Logs',
            items: [
                { label: t('panel.flash_deals', 'Flash Deals'), href: '/admin/flash-deals', icon: Flame },
                { label: t('panel.banners', 'Banners CMS'), href: '/admin/banners', icon: ImageIcon },
                { label: t('panel.ads', 'Ad Campaigns'), href: '/admin/ads', icon: Sparkles },
                { label: t('panel.coupons'), href: '/admin/coupons', icon: Ticket },
                {
                    label: t('panel.payouts', 'Payouts'),
                    href: '/admin/payouts',
                    icon: DollarSign,
                    badge: adminBadges?.pendingPayouts || undefined,
                },
                { label: t('panel.audit_logs', 'Audit Logs'), href: '/admin/audit-logs', icon: Activity },
            ],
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
            badge: (vendorBadges?.pendingOrders || newOrdersCount) || undefined,
        },
        {
            label: t('panel.returns'),
            href: '/vendor/returns',
            icon: RotateCcw,
            badge: vendorBadges?.pendingReturns || undefined,
        },
        { label: t('panel.payouts', 'Payouts'), href: '/vendor/payouts', icon: DollarSign },
        { label: t('panel.analytics', 'Analytics'), href: '/vendor/analytics', icon: BarChart3 },
        {
            label: t('panel.messages', 'Messages'),
            href: '/vendor/messages',
            icon: MessageSquare,
            badge: vendorBadges?.unreadMessages || undefined,
        },
        {
            label: t('panel.disputes', 'Disputes'),
            href: '/vendor/disputes',
            icon: ShieldAlert,
            badge: vendorBadges?.openDisputes || undefined,
        },
        {
            label: t('panel.sponsored_ads', 'Sponsored Ads'),
            href: '/vendor/ads',
            icon: Sparkles,
        },
        {
            label: t('panel.subscription', 'Membership Tier'),
            href: '/vendor/subscription',
            icon: Crown,
        },
    ];

    const csNav: PanelNavItem[] = [
        {
            label: t('cs.dashboard_title', 'My Accepted Chats'),
            href: '/cs/dashboard',
            icon: LayoutDashboard,
            badge: csBadges?.myAcceptedChats && csBadges.myAcceptedChats > 0 ? csBadges.myAcceptedChats : undefined,
        },
        {
            label: t('cs.all_chats', 'All Chats'),
            href: '/cs/chats',
            icon: MessageSquare,
            badge: csBadges?.openChats && csBadges.openChats > 0 ? csBadges.openChats : (openChatsCount > 0 ? openChatsCount : undefined),
        },
        { label: t('cs.order_lookup', 'Order Lookup'), href: '/cs/orders', icon: ShoppingCart },
        { label: t('cs.returns', 'Return Requests'), href: '/cs/returns', icon: RotateCcw, badge: csBadges?.pendingReturns || undefined },
        { label: t('panel.disputes', 'Disputes'), href: '/cs/disputes', icon: ShieldAlert, badge: csBadges?.pendingDisputes || undefined },
        { label: t('cs.analytics', 'Performance & CSAT'), href: '/cs/analytics', icon: BarChart3 },
    ];

    const navSections: PanelNavSection[] =
        variant === 'admin'
            ? adminSections
            : [{ items: variant === 'vendor' ? vendorNav : csNav }];
    const currentPath = url.split('?')[0];

    const isCsActive = (itemHref: string) => {
        if (itemHref === '/cs/dashboard') {
            return currentPath === '/cs/dashboard';
        }
        if (itemHref === '/cs/chats') {
            return currentPath === '/cs/chats' || currentPath.startsWith('/cs/chats/');
        }
        if (itemHref === '/cs/orders') {
            return currentPath === '/cs/orders' || currentPath.startsWith('/cs/orders/');
        }
        if (itemHref === '/cs/returns') {
            return currentPath === '/cs/returns' || currentPath.startsWith('/cs/returns/');
        }
        if (itemHref === '/cs/disputes') {
            return currentPath === '/cs/disputes' || currentPath.startsWith('/cs/disputes/');
        }
        if (itemHref === '/cs/analytics') {
            return currentPath === '/cs/analytics' || currentPath.startsWith('/cs/analytics/');
        }
        return currentPath === itemHref;
    };

    const checkIsActive = (itemHref: string) => {
        if (variant === 'cs') {
            return isCsActive(itemHref);
        }
        return (
            currentPath === itemHref ||
            (itemHref !== '/admin/dashboard' && itemHref !== '/vendor/dashboard' && currentPath.startsWith(itemHref + '/')) ||
            (itemHref === '/vendor/stores' && currentPath === '/vendor/store')
        );
    };

    const panelLabel =
        variant === 'admin'
            ? t('panel.admin_title')
            : variant === 'vendor'
            ? t('panel.vendor_title')
            : t('cs.title');

    return (
        <div className="min-h-screen bg-muted/20 flex flex-col selection:bg-primary selection:text-primary-foreground">
            {/* Top Bar for Panels */}
            <header className="sticky top-0 z-40 h-16 border-b border-border/70 bg-card/95 backdrop-blur-md px-3 sm:px-6 flex items-center justify-between gap-2 overflow-hidden">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                    {/* Mobile toggle */}
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setMobileOpen(!mobileOpen)}
                        className="lg:hidden h-9 w-9 p-0 shrink-0"
                    >
                        {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
                    </Button>

                    <Link href="/" className="flex items-center gap-2 shrink-0">
                        <StoreLogo />
                    </Link>

                    <div className="hidden xl:flex items-center gap-2 ms-3 ps-3 border-s border-border shrink-0">
                        <span
                            className={`text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full whitespace-nowrap ${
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
                <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                    {/* View Storefront */}
                    <Button variant="ghost" size="sm" asChild className="hidden xl:inline-flex text-xs font-medium px-2">
                        <Link href={storefrontUrl} target={storefrontUrl.startsWith('/stores/') ? '_blank' : undefined}>
                            <ExternalLink className="size-3.5 me-1.5" />
                            <span>{t('panel.view_storefront')}</span>
                        </Link>
                    </Button>

                    {/* Vendor: Top Corner Edit Profile Shortcut */}
                    {variant === 'vendor' && (
                        <Button variant="outline" size="sm" asChild className="hidden md:inline-flex h-8 text-xs font-medium border-border/80 bg-card px-2.5">
                            <Link href="/vendor/profile">
                                <UserCheck className="size-3.5 me-1.5 text-primary" />
                                <span>{t('panel.edit_profile')}</span>
                            </Link>
                        </Button>
                    )}

                    {/* CS: Availability Status Toggle (Online / Away) */}
                    {variant === 'cs' && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                const newStatus = (auth?.user?.cs_status || 'online') === 'online' ? 'away' : 'online';
                                router.patch('/cs/agent-status', { status: newStatus }, { preserveScroll: true });
                            }}
                            className="h-8 px-2.5 text-xs font-bold rounded-xl border-border/80 bg-card gap-1.5 cursor-pointer hover:bg-muted/60 transition-all"
                            title={isRtl ? 'تبديل حالة التوافر' : 'Toggle Availability Status'}
                        >
                            <span className={`size-2 rounded-full ${
                                (auth?.user?.cs_status || 'online') === 'online' ? 'bg-emerald-500 shadow-xs shadow-emerald-500/50 animate-pulse' : 'bg-amber-500'
                            }`} />
                            <span className="capitalize">
                                {(auth?.user?.cs_status || 'online') === 'online'
                                    ? (isRtl ? 'متاح' : 'Online')
                                    : (isRtl ? 'غير متواجد' : 'Away')}
                            </span>
                        </Button>
                    )}

                    {/* Real-time Notifications Bell (Admin, Vendor, Customer Service) */}
                    {(variant === 'vendor' || variant === 'admin' || variant === 'cs') && (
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
                                            <span>{isRtl ? 'تحديد الكل كمقروء' : 'Mark all read'}</span>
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
                                                    case 'new_customer_message':
                                                    case 'cs_new_message':
                                                        return (
                                                            <div className="size-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 bg-blue-500/15 text-blue-600 dark:text-blue-400">
                                                                <MessageSquare className="size-3.5" />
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
                                                                    {localizeNotificationTitle(item, isRtl)}
                                                                </span>
                                                                {!item.read && (
                                                                    <span className="size-1.5 rounded-full bg-red-600 shrink-0" />
                                                                )}
                                                            </div>
                                                            <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5 leading-snug">
                                                                {localizeNotificationMessage(item, isRtl)}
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
                                                    {isRtl ? 'اضغط لعرض وقبول طلبات العملاء الجديدة.' : 'Click to view and accept customer orders.'}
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
                                                {isRtl ? 'المتاجر' : 'Stores'}
                                            </Link>
                                            <Link href="/admin/products" className="text-primary hover:underline px-1.5 py-0.5 font-medium">
                                                {isRtl ? 'المنتجات' : 'Products'}
                                            </Link>
                                            <Link href="/admin/reviews" className="text-primary hover:underline px-1.5 py-0.5 font-medium">
                                                {isRtl ? 'التقييمات' : 'Reviews'}
                                            </Link>
                                            <Link href="/admin/orders" className="text-primary hover:underline px-1.5 py-0.5 font-medium">
                                                {isRtl ? 'الطلبات' : 'Orders'}
                                            </Link>
                                        </>
                                    ) : variant === 'cs' ? (
                                        <>
                                            <Link href="/cs/dashboard" className="text-primary hover:underline px-1.5 py-0.5 font-medium">
                                                {isRtl ? 'المحادثات' : 'Chats'}
                                            </Link>
                                            <Link href="/cs/orders" className="text-primary hover:underline px-1.5 py-0.5 font-medium">
                                                {isRtl ? 'الطلبات' : 'Orders'}
                                            </Link>
                                            <Link href="/cs/returns" className="text-primary hover:underline px-1.5 py-0.5 font-medium">
                                                {isRtl ? 'المرتجعات' : 'Returns'}
                                            </Link>
                                            <Link href="/cs/disputes" className="text-primary hover:underline px-1.5 py-0.5 font-medium">
                                                {isRtl ? 'النزاعات' : 'Disputes'}
                                            </Link>
                                        </>
                                    ) : (
                                        <>
                                            <Link href="/vendor/orders" className="text-primary hover:underline px-2 py-0.5 font-medium">
                                                {isRtl ? 'كل الطلبات' : 'All Orders'}
                                            </Link>
                                            <Link href="/vendor/returns" className="text-primary hover:underline px-2 py-0.5 font-medium">
                                                {isRtl ? 'كل المرتجعات' : 'All Returns'}
                                            </Link>
                                            <Link href="/vendor/products" className="text-primary hover:underline px-2 py-0.5 font-medium">
                                                {isRtl ? 'كل المنتجات' : 'All Products'}
                                            </Link>
                                        </>
                                    )}
                                </div>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}

                    {/* Currency Switcher */}
                    <CurrencySwitcher />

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
            <div className="flex flex-1">
                {/* Desktop Sidebar */}
                <aside className="hidden lg:flex flex-col w-64 border-e border-border/70 bg-card p-4 shrink-0">
                    <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-3 mb-3">
                        {panelLabel}
                    </div>

                    <nav className="flex flex-col gap-3 flex-1 overflow-y-auto pe-0.5">
                        {navSections.map((section, sectionIdx) => (
                            <div key={section.title || sectionIdx} className="space-y-1">
                                {section.title && (
                                    <div className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/75">
                                        {section.title}
                                    </div>
                                )}
                                {section.items.map((item) => {
                                    const Icon = item.icon;
                                    const isActive = checkIsActive(item.href);

                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            className={`flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium transition-all ${
                                                isActive
                                                    ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                                                    : 'text-muted-foreground hover:bg-muted/80 hover:text-foreground'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <Icon className="size-4 shrink-0" />
                                                <span className="truncate">{item.label}</span>
                                            </div>
                                            {item.badge && (
                                                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 text-[10px] font-bold text-white shrink-0">
                                                    {item.badge}
                                                </span>
                                            )}
                                        </Link>
                                    );
                                })}
                            </div>
                        ))}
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
                                isRtl ? 'right-0 animate-in slide-in-from-right' : 'left-0 animate-in slide-in-from-left'
                            } w-64 bg-card p-4 shadow-xl z-50 flex flex-col duration-200`}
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

                            <nav className="flex flex-col gap-3 flex-1 overflow-y-auto pe-0.5">
                                {navSections.map((section, sectionIdx) => (
                                    <div key={section.title || sectionIdx} className="space-y-1">
                                        {section.title && (
                                            <div className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/75">
                                                {section.title}
                                            </div>
                                        )}
                                        {section.items.map((item) => {
                                            const Icon = item.icon;
                                            const isActive = checkIsActive(item.href);
                                            return (
                                                <Link
                                                    key={item.href}
                                                    href={item.href}
                                                    onClick={() => setMobileOpen(false)}
                                                    className={`flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium ${
                                                        isActive
                                                            ? 'bg-primary text-primary-foreground font-semibold'
                                                            : 'text-muted-foreground hover:bg-muted/80 hover:text-foreground'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <Icon className="size-4 shrink-0" />
                                                        <span className="truncate">{item.label}</span>
                                                    </div>
                                                    {item.badge && (
                                                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 text-[10px] font-bold text-white shrink-0">
                                                            {item.badge}
                                                        </span>
                                                    )}
                                                </Link>
                                            );
                                        })}
                                    </div>
                                ))}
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
