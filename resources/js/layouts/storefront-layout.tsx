import React, { useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import StoreTopBar from '@/components/store-top-bar';
import StoreLogo from '@/components/store-logo';
import CatalogMenuDropdown from '@/components/catalog-menu-dropdown';
import StoreSearchBar from '@/components/store-search-bar';
import CartDrawer from '@/components/cart-drawer';
import ProfileDropdown from '@/components/profile-dropdown';
import { useCart } from '@/hooks/use-cart';
import { useWishlist } from '@/hooks/use-wishlist';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import {
    ShoppingBag,
    Heart,
    ArrowRight,
    ArrowLeft,
    ShieldCheck,
    Truck,
    Award,
    Lock,
    HelpCircle,
    Store as StoreIcon,
    Flame,
} from 'lucide-react';

interface StorefrontLayoutProps {
    children: React.ReactNode;
    initialSearchQuery?: string;
}

export default function StorefrontLayout({
    children,
    initialSearchQuery = '',
}: StorefrontLayoutProps) {
    const { t, isRtl } = useLocale();
    const { totalCount, toggleCart } = useCart();
    const { totalCount: wishlistCount } = useWishlist();
    const page = usePage();
    const auth = (page.props as any).auth as {
        user?: {
            id: number;
            name: string;
            role: 'admin' | 'vendor' | 'user';
        } | null;
    } | undefined;

    const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col selection:bg-primary selection:text-primary-foreground antialiased font-sans">
            {/* 1. Announcement Bar & Language / Theme Controls */}
            <StoreTopBar />

            {/* 2. Main Storefront Navigation Header */}
            <header className="sticky top-0 z-40 border-b border-border/70 bg-card/95 backdrop-blur-md transition-all shadow-xs">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
                    {/* Far Left: Three Lines Menu + Store Logo */}
                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <CatalogMenuDropdown />
                        <Link href="/" className="transition-opacity hover:opacity-90 shrink-0">
                            <StoreLogo />
                        </Link>
                        <Link
                            href="/stores"
                            className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors"
                        >
                            <StoreIcon className="size-3.5 text-primary" />
                            <span>{t('nav.stores', 'Stores')}</span>
                        </Link>
                        <Link
                            href="/flash-deals"
                            className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors"
                        >
                            <Flame className="size-3.5" />
                            <span>Flash Deals</span>
                        </Link>
                    </div>

                    {/* Search Bar (Desktop) */}
                    <div className="flex-1 max-w-lg mx-2 hidden md:block">
                        <StoreSearchBar initialQuery={initialSearchQuery} />
                    </div>

                    {/* Right Actions: Cart & Auth */}
                    <div className="flex items-center gap-2.5 sm:gap-3">
                        {/* Wishlist Button with Reactive Badge */}
                        <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="relative h-9 gap-1.5 px-3 rounded-full border-border/80 bg-card hover:bg-muted/70 shadow-2xs cursor-pointer"
                            aria-label="View Wishlist"
                        >
                            <Link href="/wishlist">
                                <Heart
                                    className={`size-4 transition-colors ${
                                        wishlistCount > 0
                                            ? 'text-red-500 fill-red-500'
                                            : 'text-muted-foreground'
                                    }`}
                                />
                                <span className="hidden sm:inline text-xs font-semibold">
                                    {t('nav.wishlist')}
                                </span>
                                {wishlistCount > 0 && (
                                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white animate-in zoom-in-75">
                                        {wishlistCount}
                                    </span>
                                )}
                            </Link>
                        </Button>

                        {/* Shopping Cart Button with Reactive Badge */}
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => toggleCart(true)}
                            className="relative h-9 gap-1.5 px-3 rounded-full border-border/80 bg-card hover:bg-muted/70 shadow-2xs cursor-pointer"
                            aria-label="Open Shopping Cart"
                        >
                            <ShoppingBag className="size-4 text-primary" />
                            <span className="hidden sm:inline text-xs font-semibold">
                                {t('store.cart')}
                            </span>
                            {totalCount > 0 && (
                                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground animate-in zoom-in-75">
                                    {totalCount}
                                </span>
                            )}
                        </Button>

                        {/* User Authentication Actions / Profile Dropdown */}
                        {auth?.user ? (
                            <ProfileDropdown />
                        ) : (
                            <div className="flex items-center gap-1.5">
                                <Button variant="ghost" size="sm" asChild className="font-medium text-xs rounded-full">
                                    <Link href="/login">{t('nav.signin')}</Link>
                                </Button>
                                <Button size="sm" asChild className="gap-1.5 font-semibold text-xs rounded-full shadow-xs">
                                    <Link href="/register">
                                        <span>{t('nav.signup')}</span>
                                        <ArrowIcon className="size-3" />
                                    </Link>
                                </Button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Mobile Search Input */}
                <div className="p-3 border-t border-border/60 md:hidden bg-card/60">
                    <StoreSearchBar initialQuery={initialSearchQuery} size="sm" />
                </div>
            </header>

            {/* Shopping Cart Drawer */}
            <CartDrawer />

            {/* 3. Main Page Content (Full width with proper spacing) */}
            <main className="flex-1 w-full">
                {children}
            </main>

            {/* 4. Multi-Vendor Platform Trust & Guarantee Badges */}
            <section className="py-12 bg-muted/20 border-t border-border/60">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        <div className="rounded-3xl border border-border/70 bg-card p-6 shadow-xs flex flex-col items-center text-center">
                            <div className="size-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-3">
                                <ShieldCheck className="size-6" />
                            </div>
                            <h3 className="font-bold text-sm mb-1">{t('store.escrow_protection')}</h3>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                {t('store.escrow_protection_sub')}
                            </p>
                        </div>

                        <div className="rounded-3xl border border-border/70 bg-card p-6 shadow-xs flex flex-col items-center text-center">
                            <div className="size-12 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mb-3">
                                <Truck className="size-6" />
                            </div>
                            <h3 className="font-bold text-sm mb-1">{t('store.fast_delivery')}</h3>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                {t('store.fast_delivery_sub')}
                            </p>
                        </div>

                        <div className="rounded-3xl border border-border/70 bg-card p-6 shadow-xs flex flex-col items-center text-center">
                            <div className="size-12 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mb-3">
                                <Award className="size-6" />
                            </div>
                            <h3 className="font-bold text-sm mb-1">{t('store.authentic_guarantee')}</h3>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                {t('store.authentic_guarantee_sub')}
                            </p>
                        </div>

                        <div className="rounded-3xl border border-border/70 bg-card p-6 shadow-xs flex flex-col items-center text-center">
                            <div className="size-12 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center mb-3">
                                <Lock className="size-6" />
                            </div>
                            <h3 className="font-bold text-sm mb-1">{t('store.support_247')}</h3>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                {t('store.support_247_sub')}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 5. Multi-Vendor Footer */}
            <footer className="bg-card border-t border-border/70 py-12 text-xs">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 mb-10">
                        <div>
                            <StoreLogo />
                            <p className="mt-3 text-muted-foreground leading-relaxed">
                                Next-generation multi-vendor e-commerce platform offering verified merchant storefronts with full Arabic/English bilingual capability and escrow security.
                            </p>
                        </div>

                        <div>
                            <h4 className="font-bold text-sm text-foreground mb-3">Quick Navigation</h4>
                            <ul className="space-y-2 text-muted-foreground">
                                <li>
                                    <Link href="/" className="hover:text-primary transition-colors">
                                        {t('nav.home')}
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/stores" className="hover:text-primary transition-colors">
                                        {t('nav.stores')}
                                    </Link>
                                </li>
                                <li>
                                    <a href="/#sales-section" className="hover:text-primary transition-colors">
                                        {t('store.flash_deals')}
                                    </a>
                                </li>
                                <li>
                                    <a href="/#all-products-section" className="hover:text-primary transition-colors">
                                        {t('store.all_products')}
                                    </a>
                                </li>
                                <li>
                                    <Link href="/wishlist" className="hover:text-primary transition-colors">
                                        {t('nav.wishlist')}
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/register" className="hover:text-primary transition-colors">
                                        {t('nav.become_vendor')}
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/help" className="hover:text-primary transition-colors flex items-center gap-1.5 font-semibold text-primary">
                                        <HelpCircle className="size-3.5" />
                                        <span>{t('nav.help_me')}</span>
                                    </Link>
                                </li>
                            </ul>
                        </div>

                        <div>
                            <h4 className="font-bold text-sm text-foreground mb-3">Customer Protection</h4>
                            <ul className="space-y-2 text-muted-foreground">
                                <li>Verified Merchant Escrow</li>
                                <li>14-Day Return & Refund Guarantee</li>
                                <li>Track Shipments in Real Time</li>
                                <li>
                                    <Link href="/help" className="hover:text-primary transition-colors flex items-center gap-1">
                                        <span>{t('help.live_support')}</span>
                                    </Link>
                                </li>
                            </ul>
                        </div>

                        <div>
                            <h4 className="font-bold text-sm text-foreground mb-3">Accepted Payment Methods</h4>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-muted-foreground">
                                <span className="px-2.5 py-1 rounded-md bg-muted/70 border border-border/60">Visa</span>
                                <span className="px-2.5 py-1 rounded-md bg-muted/70 border border-border/60">Mastercard</span>
                                <span className="px-2.5 py-1 rounded-md bg-muted/70 border border-border/60">Apple Pay</span>
                                <span className="px-2.5 py-1 rounded-md bg-muted/70 border border-border/60">Mada</span>
                                <span className="px-2.5 py-1 rounded-md bg-muted/70 border border-border/60">Cash on Delivery</span>
                            </div>
                        </div>
                    </div>

                    <div className="pt-8 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-muted-foreground">
                        <p>© 2026 MV-Store. {t('store.footer_copy')}</p>
                        <div className="flex items-center gap-3">
                            <span>Multi-Vendor E-Commerce</span>
                            <span>•</span>
                            <span>Arabic & English (RTL/LTR)</span>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
}
