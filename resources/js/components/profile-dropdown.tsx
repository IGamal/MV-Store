import { useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { useLocale } from '@/hooks/use-locale';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    LayoutDashboard,
    Package,
    MapPin,
    CreditCard,
    UserCog,
    LogOut,
    ChevronDown,
    Shield,
    Store,
    User as UserIcon,
    HelpCircle,
    Headphones,
    RotateCcw,
    Wallet,
    Sparkles,
    Truck,
} from 'lucide-react';

interface AuthUser {
    id: number;
    name: string;
    email: string;
    role?: 'admin' | 'vendor' | 'customer_service' | 'user';
    avatar?: string | null;
}

export default function ProfileDropdown() {
    const { t, isRtl } = useLocale();
    const page = usePage();
    const user = (page.props as any).auth?.user as AuthUser | null;
    const [isOpen, setIsOpen] = useState(false);

    if (!user) {
        return null;
    }

    // Determine dashboard URL based on role
    const dashboardUrl =
        user.role === 'admin'
            ? '/admin/dashboard'
            : user.role === 'vendor'
            ? '/vendor/dashboard'
            : user.role === 'customer_service'
            ? '/cs/dashboard'
            : null;

    // Role badge styling & label
    const roleConfig = {
        admin: {
            label: t('profile.admin'),
            icon: Shield,
            badgeClass: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
        },
        vendor: {
            label: t('profile.vendor'),
            icon: Store,
            badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
        },
        customer_service: {
            label: isRtl ? 'خدمة العملاء' : 'Customer Service',
            icon: Headphones,
            badgeClass: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
        },
        user: {
            label: t('profile.customer'),
            icon: UserIcon,
            badgeClass: 'bg-primary/10 text-primary border-primary/20',
        },
    };

    const roleInfo = roleConfig[user.role || 'user'] || roleConfig.user;
    const RoleIcon = roleInfo.icon;

    // Get user initials
    const initials = user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();

    const handleLogout = () => {
        router.post('/logout');
    };

    return (
        <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    className="flex items-center gap-2 rounded-full border border-border/80 bg-card p-1 sm:pe-3 hover:bg-muted/70 transition-all cursor-pointer shadow-2xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
                    aria-label={isRtl ? 'قائمة حساب المستخدم' : 'User Account Menu'}
                >
                    <Avatar className="size-7 sm:size-8 border border-border/60">
                        {user.avatar ? (
                            <AvatarImage src={user.avatar} alt={user.name} />
                        ) : null}
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                            {initials}
                        </AvatarFallback>
                    </Avatar>

                    <div className="hidden sm:flex flex-col text-start leading-tight max-w-[120px]">
                        <span className="text-xs font-bold text-foreground truncate">
                            {user.name}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-medium truncate">
                            {roleInfo.label}
                        </span>
                    </div>

                    <ChevronDown
                        className={`size-3.5 text-muted-foreground transition-transform duration-200 hidden sm:block ${
                            isOpen ? 'rotate-180' : ''
                        }`}
                    />
                </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent
                align={isRtl ? 'start' : 'end'}
                sideOffset={8}
                className="w-64 p-2 shadow-xl border-border/80 rounded-2xl bg-card"
            >
                {/* User Header Details */}
                <DropdownMenuLabel className="p-2 font-normal">
                    <div className="flex items-center gap-3">
                        <Avatar className="size-10 border border-border/60">
                            {user.avatar ? (
                                <AvatarImage src={user.avatar} alt={user.name} />
                            ) : null}
                            <AvatarFallback className="bg-primary/10 text-primary text-sm font-bold">
                                {initials}
                            </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col min-w-0 flex-1">
                            <span className="text-sm font-bold text-foreground truncate">
                                {user.name}
                            </span>
                            <span className="text-xs text-muted-foreground truncate">
                                {user.email}
                            </span>
                            <div className="mt-1 flex items-center gap-1">
                                <span
                                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${roleInfo.badgeClass}`}
                                >
                                    <RoleIcon className="size-3" />
                                    {roleInfo.label}
                                </span>
                            </div>
                        </div>
                    </div>
                </DropdownMenuLabel>

                <DropdownMenuSeparator className="my-1.5" />

                {/* Dashboard Shortcut (Admins & Vendors only) */}
                {dashboardUrl && (
                    <>
                        <DropdownMenuGroup>
                            <DropdownMenuItem asChild className="cursor-pointer rounded-xl py-2 px-2.5">
                                <Link href={dashboardUrl} className="flex items-center gap-2.5 w-full">
                                    <LayoutDashboard className="size-4 text-primary" />
                                    <span className="text-xs font-semibold">{t('profile.dashboard')}</span>
                                </Link>
                            </DropdownMenuItem>
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator className="my-1.5" />
                    </>
                )}

                {/* Account Navigation Group */}
                <DropdownMenuGroup>
                    {/* Orders */}
                    <DropdownMenuItem asChild className="cursor-pointer rounded-xl py-2 px-2.5">
                        <Link href="/orders" className="flex items-center gap-2.5 w-full">
                            <Package className="size-4 text-muted-foreground" />
                            <span className="text-xs font-semibold">{t('profile.my_orders')}</span>
                        </Link>
                    </DropdownMenuItem>

                    {/* Track Shipment */}
                    <DropdownMenuItem asChild className="cursor-pointer rounded-xl py-2 px-2.5">
                        <Link href="/track" className="flex items-center gap-2.5 w-full">
                            <Truck className="size-4 text-muted-foreground" />
                            <span className="text-xs font-semibold">{t('nav.track')}</span>
                        </Link>
                    </DropdownMenuItem>

                    {/* Returns */}
                    <DropdownMenuItem asChild className="cursor-pointer rounded-xl py-2 px-2.5">
                        <Link href="/returns" className="flex items-center gap-2.5 w-full">
                            <RotateCcw className="size-4 text-muted-foreground" />
                            <span className="text-xs font-semibold">{t('profile.my_returns')}</span>
                        </Link>
                    </DropdownMenuItem>

                    {/* Wallet & Gift Cards */}
                    <DropdownMenuItem asChild className="cursor-pointer rounded-xl py-2 px-2.5">
                        <Link href="/wallet" className="flex items-center gap-2.5 w-full">
                            <Wallet className="size-4 text-muted-foreground" />
                            <span className="text-xs font-semibold">{t('profile.wallet')}</span>
                        </Link>
                    </DropdownMenuItem>

                    {/* Loyalty Points */}
                    <DropdownMenuItem asChild className="cursor-pointer rounded-xl py-2 px-2.5">
                        <Link href="/loyalty" className="flex items-center gap-2.5 w-full">
                            <Sparkles className="size-4 text-muted-foreground" />
                            <span className="text-xs font-semibold">{t('profile.loyalty')}</span>
                        </Link>
                    </DropdownMenuItem>

                    {/* Addresses */}
                    <DropdownMenuItem asChild className="cursor-pointer rounded-xl py-2 px-2.5">
                        <Link href="/addresses" className="flex items-center gap-2.5 w-full">
                            <MapPin className="size-4 text-muted-foreground" />
                            <span className="text-xs font-semibold">{t('profile.addresses')}</span>
                        </Link>
                    </DropdownMenuItem>

                    {/* Payment Methods */}
                    <DropdownMenuItem asChild className="cursor-pointer rounded-xl py-2 px-2.5">
                        <Link href="/payment-methods" className="flex items-center gap-2.5 w-full">
                            <CreditCard className="size-4 text-muted-foreground" />
                            <span className="text-xs font-semibold">{t('profile.payment_methods')}</span>
                        </Link>
                    </DropdownMenuItem>

                    {/* Edit Profile */}
                    <DropdownMenuItem asChild className="cursor-pointer rounded-xl py-2 px-2.5">
                        <Link href="/settings/profile" className="flex items-center gap-2.5 w-full">
                            <UserCog className="size-4 text-muted-foreground" />
                            <span className="text-xs font-semibold">{t('profile.edit_profile')}</span>
                        </Link>
                    </DropdownMenuItem>

                    {/* Help Center */}
                    <DropdownMenuItem asChild className="cursor-pointer rounded-xl py-2 px-2.5">
                        <Link href="/help" className="flex items-center gap-2.5 w-full">
                            <HelpCircle className="size-4 text-primary" />
                            <span className="text-xs font-semibold text-primary">{t('nav.help_me')}</span>
                        </Link>
                    </DropdownMenuItem>
                </DropdownMenuGroup>

                <DropdownMenuSeparator className="my-1.5" />

                {/* Logout Button */}
                <DropdownMenuItem
                    onClick={handleLogout}
                    className="cursor-pointer rounded-xl py-2 px-2.5 text-red-600 dark:text-red-400 focus:bg-red-500/10 focus:text-red-600 dark:focus:text-red-400"
                >
                    <div className="flex items-center gap-2.5 w-full">
                        <LogOut className="size-4" />
                        <span className="text-xs font-semibold">{t('profile.logout')}</span>
                    </div>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
