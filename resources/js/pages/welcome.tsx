import { Head, Link, usePage } from '@inertiajs/react';
import StoreTopBar from '@/components/store-top-bar';
import StoreLogo from '@/components/store-logo';
import { GoogleIcon, FacebookIcon, XIcon } from '@/components/social-auth-buttons';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/hooks/use-locale';
import { dashboard, login, register } from '@/routes';
import {
    ArrowRight,
    ArrowLeft,
    Store as StoreIcon,
    ShieldCheck,
    Zap,
    Sparkles,
    Star,
    ShoppingBag,
    CheckCircle,
} from 'lucide-react';

interface StoreItem {
    id: number;
    name: Record<string, string>;
    slug: string;
    description?: Record<string, string>;
}

interface ProductItem {
    id: number;
    name: Record<string, string>;
    slug: string;
    short_description?: Record<string, string>;
    price: string;
    compare_at_price?: string;
    rating_cache: string;
    reviews_count: number;
    stock_quantity: number;
    store?: {
        id: number;
        name: Record<string, string>;
        slug: string;
    };
    category?: {
        id: number;
        name: Record<string, string>;
        slug: string;
    };
}

interface WelcomeProps {
    featuredStores?: StoreItem[];
    featuredProducts?: ProductItem[];
}

export default function Welcome({ featuredStores = [], featuredProducts = [] }: WelcomeProps) {
    const { auth } = usePage<{ auth: { user?: { name: string; email: string; role?: string } } }>().props;
    const { t, isRtl, resolveBilingual } = useLocale();

    const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

    return (
        <>
            <Head title={`MV-Store - ${t('store.hero_badge')}`} />

            <div className="min-h-screen bg-linear-to-b from-background via-muted/30 to-background text-foreground flex flex-col selection:bg-primary selection:text-primary-foreground">
                {/* 1. Above Top Bar: Multi-Vendor Announcement & Theme/Language Switcher */}
                <StoreTopBar />

                {/* 2. Main Store Navigation Bar */}
                <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-md">
                    <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                        <Link href="/" className="transition-opacity hover:opacity-90">
                            <StoreLogo />
                        </Link>

                        <nav className="flex items-center gap-3">
                            {auth?.user ? (
                                <Button asChild className="gap-2 font-semibold">
                                    <Link href={dashboard()}>
                                        <span>{t('nav.dashboard')} ({auth.user.name})</span>
                                        <ArrowIcon className="size-4" />
                                    </Link>
                                </Button>
                            ) : (
                                <>
                                    <Button variant="ghost" asChild className="font-medium text-xs sm:text-sm">
                                        <Link href={login()}>{t('nav.signin')}</Link>
                                    </Button>
                                    <Button asChild className="gap-1.5 font-semibold shadow-xs text-xs sm:text-sm">
                                        <Link href={register()}>
                                            <span>{t('nav.signup')}</span>
                                            <ArrowIcon className="size-3.5" />
                                        </Link>
                                    </Button>
                                </>
                            )}
                        </nav>
                    </div>
                </header>

                {/* 3. Hero Section */}
                <main className="flex-1">
                    <section className="relative overflow-hidden pt-12 pb-16 sm:pt-20 sm:pb-24">
                        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                            <div className="text-center max-w-3xl mx-auto">
                                <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-1.5 text-xs font-semibold text-primary mb-6 shadow-xs">
                                    <Sparkles className="size-3.5 text-primary" />
                                    <span>{t('store.hero_badge')}</span>
                                </div>

                                <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl text-foreground">
                                    {t('store.hero_title')}
                                </h1>

                                <p className="mt-5 text-base sm:text-lg text-muted-foreground leading-relaxed">
                                    {t('store.hero_desc')}
                                </p>

                                {/* Action Buttons */}
                                <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
                                    <Button size="lg" asChild className="w-full sm:w-auto h-12 px-7 text-base font-semibold shadow-md">
                                        <Link href={login()}>
                                            <span>{t('nav.signin')} / {t('nav.signup')}</span>
                                            <ArrowIcon className="size-4 ms-1.5" />
                                        </Link>
                                    </Button>
                                    <Button size="lg" variant="outline" asChild className="w-full sm:w-auto h-12 px-7 text-base font-medium">
                                        <Link href={register()}>
                                            <StoreIcon className="size-4 me-2 text-primary" />
                                            <span>{t('store.become_vendor_cta')}</span>
                                        </Link>
                                    </Button>
                                </div>

                                {/* Fast 1-Click Social Sign In & Sign Up */}
                                <div className="mt-10 pt-8 border-t border-border/60">
                                    <p className="text-xs uppercase tracking-wider font-semibold text-muted-foreground mb-4">
                                        {t('auth.social_signin')} (Google, Facebook, X)
                                    </p>
                                    <div className="flex flex-wrap items-center justify-center gap-3">
                                        <Link
                                            href={login()}
                                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border/80 bg-card hover:bg-muted/70 transition-all text-xs font-medium shadow-xs"
                                        >
                                            <GoogleIcon className="size-4" />
                                            <span>Google</span>
                                        </Link>
                                        <Link
                                            href={login()}
                                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border/80 bg-card hover:bg-muted/70 transition-all text-xs font-medium shadow-xs"
                                        >
                                            <FacebookIcon className="size-4" />
                                            <span>Facebook</span>
                                        </Link>
                                        <Link
                                            href={login()}
                                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border/80 bg-card hover:bg-muted/70 transition-all text-xs font-medium shadow-xs"
                                        >
                                            <XIcon className="size-4" />
                                            <span>X (Twitter)</span>
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* 4. Featured Verified Stores Showcase */}
                    {featuredStores.length > 0 && (
                        <section className="py-12 bg-muted/30 border-y border-border/60">
                            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                                <div className="flex items-center justify-between mb-8">
                                    <div>
                                        <h2 className="text-2xl font-bold tracking-tight text-foreground">
                                            {t('store.featured_vendors')}
                                        </h2>
                                        <p className="text-sm text-muted-foreground mt-1">
                                            Independent verified vendors with guaranteed customer protection.
                                        </p>
                                    </div>
                                    <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                                        <ShieldCheck className="size-4 text-emerald-500" />
                                        <span>100% Verified Merchants</span>
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
                                    {featuredStores.map((st) => (
                                        <div
                                            key={st.id}
                                            className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs transition-all hover:shadow-md hover:border-primary/50"
                                        >
                                            <div className="flex items-center gap-3 mb-3">
                                                <div className="size-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-lg">
                                                    {resolveBilingual(st.name, 'Store').charAt(0)}
                                                </div>
                                                <div>
                                                    <h3 className="font-bold text-base leading-snug">
                                                        {resolveBilingual(st.name, 'Store')}
                                                    </h3>
                                                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                                                        <CheckCircle className="size-3" />
                                                        Verified Vendor
                                                    </span>
                                                </div>
                                            </div>
                                            <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                                                {resolveBilingual(st.description, 'Premium seller')}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </section>
                    )}

                    {/* 5. Trending Bilingual Products */}
                    {featuredProducts.length > 0 && (
                        <section className="py-16">
                            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                                <div className="flex items-center justify-between mb-8">
                                    <div>
                                        <h2 className="text-2xl font-bold tracking-tight text-foreground">
                                            {t('store.featured_products')}
                                        </h2>
                                        <p className="text-sm text-muted-foreground mt-1">
                                            Authentic products delivered directly from certified vendor warehouses.
                                        </p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {featuredProducts.map((p) => (
                                        <div
                                            key={p.id}
                                            className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs flex flex-col justify-between transition-all hover:border-primary/50 hover:shadow-md"
                                        >
                                            <div>
                                                {/* Vendor and In-Stock Badges */}
                                                <div className="flex items-center justify-between text-xs mb-3">
                                                    <span className="inline-flex items-center gap-1 font-semibold text-primary bg-primary/10 px-2.5 py-1 rounded-md">
                                                        <StoreIcon className="size-3" />
                                                        {resolveBilingual(p.store?.name, 'Vendor')}
                                                    </span>
                                                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                                                        {t('store.in_stock')} ({p.stock_quantity})
                                                    </span>
                                                </div>

                                                <h3 className="font-bold text-lg tracking-tight text-foreground line-clamp-2 mb-2">
                                                    {resolveBilingual(p.name, 'Product')}
                                                </h3>

                                                <p className="text-xs text-muted-foreground line-clamp-2 mb-4">
                                                    {resolveBilingual(p.short_description, '')}
                                                </p>

                                                {/* Rating & Reviews */}
                                                <div className="flex items-center gap-1.5 text-xs mb-4">
                                                    <div className="flex items-center text-amber-500">
                                                        <Star className="size-3.5 fill-current" />
                                                        <span className="font-semibold ms-1 text-foreground">
                                                            {Number(p.rating_cache).toFixed(1)}
                                                        </span>
                                                    </div>
                                                    <span className="text-muted-foreground">
                                                        ({p.reviews_count} {t('store.reviews')})
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Price and Add to Cart */}
                                            <div className="pt-4 border-t border-border/60 flex items-center justify-between">
                                                <div>
                                                    <span className="text-xl font-bold text-foreground">
                                                        ${Number(p.price).toFixed(2)}
                                                    </span>
                                                    {p.compare_at_price && (
                                                        <span className="ms-2 text-xs text-muted-foreground line-through">
                                                            ${Number(p.compare_at_price).toFixed(2)}
                                                        </span>
                                                    )}
                                                </div>

                                                <Button size="sm" asChild className="gap-1.5 font-semibold">
                                                    <Link href={login()}>
                                                        <ShoppingBag className="size-3.5" />
                                                        <span>{t('store.add_to_cart')}</span>
                                                    </Link>
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </section>
                    )}

                    {/* 6. Multi-Vendor Platform Pillars */}
                    <section className="py-16 bg-muted/40 border-t border-border/60">
                        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs">
                                    <div className="size-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4">
                                        <StoreIcon className="size-6" />
                                    </div>
                                    <h3 className="text-lg font-bold">Multi-Vendor Architecture</h3>
                                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                                        Each vendor operates an independent storefront with individual products, orders, inventory, and payouts.
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs">
                                    <div className="size-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4">
                                        <Zap className="size-6" />
                                    </div>
                                    <h3 className="text-lg font-bold">Bilingual Arabic & English (RTL/LTR)</h3>
                                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                                        Full native support for Arabic and English with seamless RTL layout flipping and custom Cairo font typography.
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs">
                                    <div className="size-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4">
                                        <ShieldCheck className="size-6" />
                                    </div>
                                    <h3 className="text-lg font-bold">Light & Dark Mode</h3>
                                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                                        Change style and language from above with smooth, persistent client-side preference switching.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </section>
                </main>

                {/* 7. Footer */}
                <footer className="border-t border-border/60 py-8 bg-background">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
                        <div className="flex items-center gap-2">
                            <StoreLogo />
                        </div>
                        <p>© 2026 MV-Store. {t('store.footer_copy')}</p>
                    </div>
                </footer>
            </div>
        </>
    );
}
