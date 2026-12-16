import { Link, usePage } from '@inertiajs/react';
import type { PropsWithChildren } from 'react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { useLocale } from '@/hooks/use-locale';
import { cn, toUrl } from '@/lib/utils';
import { edit as editAppearance } from '@/routes/appearance';
import { edit } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import StorefrontLayout from '@/layouts/storefront-layout';
import PanelLayout from '@/layouts/panel-layout';
import {
    User,
    ShieldCheck,
    Palette,
    Package,
    RotateCcw,
    MapPin,
    CreditCard,
    Wallet,
    Sparkles,
    UserCog,
    ChevronRight,
} from 'lucide-react';

export default function SettingsLayout({ children }: PropsWithChildren) {
    const { isCurrentOrParentUrl } = useCurrentUrl();
    const { t, isRtl } = useLocale();
    const page = usePage();
    const auth = (page.props as any).auth;
    const user = auth?.user;
    const role: 'admin' | 'vendor' | 'customer_service' | 'user' = user?.role || 'user';

    const settingsNavItems = [
        {
            title: t('settings.profile', 'Profile'),
            href: edit(),
            icon: User,
        },
        {
            title: t('settings.security', 'Security'),
            href: editSecurity(),
            icon: ShieldCheck,
        },
        {
            title: t('settings.appearance', 'Appearance'),
            href: editAppearance(),
            icon: Palette,
        },
    ];

    const customerNavItems = [
        {
            title: t('profile.my_orders', 'My Orders'),
            href: '/orders',
            icon: Package,
        },
        {
            title: t('profile.my_returns', 'Returns & Refunds'),
            href: '/returns',
            icon: RotateCcw,
        },
        {
            title: t('profile.addresses', 'Saved Addresses'),
            href: '/addresses',
            icon: MapPin,
        },
        {
            title: t('profile.payment_methods', 'Payment Methods'),
            href: '/payment-methods',
            icon: CreditCard,
        },
        {
            title: t('profile.wallet', 'Wallet & Gift Cards'),
            href: '/wallet',
            icon: Wallet,
        },
        {
            title: t('profile.loyalty', 'Loyalty Rewards'),
            href: '/loyalty',
            icon: Sparkles,
        },
    ];

    const content = (
        <div className="flex flex-col lg:flex-row gap-6 sm:gap-8 items-start">
            {/* Settings Sidebar Navigation */}
            <aside className="w-full lg:w-64 shrink-0 rounded-3xl border border-border/80 bg-card p-4 sm:p-5 shadow-2xs space-y-5">
                {/* User quick badge */}
                {user && (
                    <div className="flex items-center gap-3 pb-3 border-b border-border/60">
                        <div className="size-10 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-sm border border-primary/20 shrink-0">
                            {user.name?.slice(0, 2).toUpperCase() || 'U'}
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-foreground truncate">{user.name}</p>
                            <p className="text-[11px] text-muted-foreground truncate">{user.email}</p>
                        </div>
                    </div>
                )}

                {/* Settings Section */}
                <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-2.5">
                        {t('settings.title', 'Account Settings')}
                    </span>
                    <nav className="flex flex-col space-y-1 pt-1" aria-label={t('settings.title', 'Account Settings')}>
                        {settingsNavItems.map((item, index) => {
                            const active = isCurrentOrParentUrl(item.href);
                            const Icon = item.icon;
                            return (
                                <Button
                                    key={`${toUrl(item.href)}-${index}`}
                                    size="sm"
                                    variant="ghost"
                                    asChild
                                    className={cn(
                                        'w-full justify-start h-9 rounded-xl font-medium text-xs gap-2.5 transition-all cursor-pointer',
                                        active
                                            ? 'bg-primary/10 text-primary font-bold shadow-2xs hover:bg-primary/15 hover:text-primary'
                                            : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                                    )}
                                >
                                    <Link href={item.href}>
                                        <Icon className="size-4 shrink-0" />
                                        <span className="flex-1 text-start">{item.title}</span>
                                        {active && <ChevronRight className={cn("size-3.5 opacity-70", isRtl && "rotate-180")} />}
                                    </Link>
                                </Button>
                            );
                        })}
                    </nav>
                </div>

                {/* Customer Account shortcuts for normal users */}
                {role === 'user' && (
                    <>
                        <Separator className="bg-border/60" />
                        <div className="space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-2.5">
                                {t('settings.marketplace_account', 'Customer Account')}
                            </span>
                            <nav className="flex flex-col space-y-1 pt-1" aria-label={t('settings.marketplace_account', 'Customer Account')}>
                                {customerNavItems.map((item, index) => {
                                    const active = isCurrentOrParentUrl(item.href);
                                    const Icon = item.icon;
                                    return (
                                        <Button
                                            key={`${toUrl(item.href)}-${index}`}
                                            size="sm"
                                            variant="ghost"
                                            asChild
                                            className={cn(
                                                'w-full justify-start h-9 rounded-xl font-medium text-xs gap-2.5 transition-all cursor-pointer',
                                                active
                                                    ? 'bg-primary/10 text-primary font-bold shadow-2xs'
                                                    : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                                            )}
                                        >
                                            <Link href={item.href}>
                                                <Icon className="size-4 shrink-0" />
                                                <span className="flex-1 text-start">{item.title}</span>
                                            </Link>
                                        </Button>
                                    );
                                })}
                            </nav>
                        </div>
                    </>
                )}
            </aside>

            {/* Settings Inner Content */}
            <div className="flex-1 w-full rounded-3xl border border-border/80 bg-card p-6 sm:p-8 shadow-2xs">
                <div className="max-w-2xl">
                    {children}
                </div>
            </div>
        </div>
    );

    // If Admin, render within Admin Portal Layout
    if (role === 'admin') {
        return (
            <PanelLayout variant="admin" title={t('settings.title', 'Account Settings')}>
                <div className="p-4 sm:p-6 lg:p-8 space-y-6">
                    {content}
                </div>
            </PanelLayout>
        );
    }

    // If Vendor, render within Vendor Portal Layout
    if (role === 'vendor') {
        return (
            <PanelLayout variant="vendor" title={t('settings.title', 'Account Settings')}>
                <div className="p-4 sm:p-6 lg:p-8 space-y-6">
                    {content}
                </div>
            </PanelLayout>
        );
    }

    // If Customer Service, render within CS Portal Layout
    if (role === 'customer_service') {
        return (
            <PanelLayout variant="cs" title={t('settings.title', 'Account Settings')}>
                <div className="p-4 sm:p-6 lg:p-8 space-y-6">
                    {content}
                </div>
            </PanelLayout>
        );
    }

    // Normal User / Customer: Render within StorefrontLayout
    return (
        <StorefrontLayout>
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
                {/* Header */}
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                        <UserCog className="size-6 text-primary" />
                        <span>{t('settings.title', 'Account Settings')}</span>
                    </h1>
                    <p className="text-xs text-muted-foreground mt-1">
                        {t('settings.subtitle', 'Manage your personal profile, security credentials, and preferences')}
                    </p>
                </div>

                {content}
            </div>
        </StorefrontLayout>
    );
}
