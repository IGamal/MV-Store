import { useState, useMemo, useEffect } from 'react';
import { Head, Link } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { useCart } from '@/hooks/use-cart';
import { useWishlist } from '@/hooks/use-wishlist';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Search,
    ShoppingBag,
    Heart,
    Store as StoreIcon,
    ShieldCheck,
    Sparkles,
    Star,
    Clock,
    Flame,
    CheckCircle,
    ArrowRight,
    ArrowLeft,
    X,
    Laptop,
    Smartphone,
    Shirt,
    Headphones,
    Watch,
    Gamepad2,
    Book,
    Home,
    Award,
    Truck,
    Check,
} from 'lucide-react';

interface StoreItem {
    id: number;
    user_id: number;
    name: Record<string, string>;
    slug: string;
    description?: Record<string, string>;
    logo?: string | null;
    banner?: string | null;
    is_featured: boolean;
    products_count?: number;
}

interface CategoryItem {
    id: number;
    name: Record<string, string>;
    slug: string;
    icon?: string | null;
    parent_id?: number | null;
    order: number;
    products_count?: number;
}

interface BrandItem {
    id: number;
    name: Record<string, string>;
    slug: string;
    website?: string | null;
    is_featured: boolean;
    products_count?: number;
}

interface ProductItem {
    id: number;
    store_id: number;
    category_id: number;
    brand_id?: number | null;
    name: Record<string, string>;
    slug: string;
    short_description?: Record<string, string>;
    price: string | number;
    compare_at_price?: string | number | null;
    rating_cache: string | number;
    reviews_count: number;
    stock_quantity: number;
    thumbnail?: string | null;
    status: string;
    store?: {
        id: number;
        name: Record<string, string>;
        slug: string;
        logo?: string | null;
    };
    category?: {
        id: number;
        name: Record<string, string>;
        slug: string;
        icon?: string | null;
    };
    brand?: {
        id: number;
        name: Record<string, string>;
        slug: string;
    };
    images?: Array<{
        id: number;
        product_id: number;
        image_path: string;
        is_primary?: boolean;
    }>;
}

interface WelcomeProps {
    products?: ProductItem[];
    categories?: CategoryItem[];
    featuredStores?: StoreItem[];
    brands?: BrandItem[];
    banners?: Array<{
        id: number;
        title: { en: string; ar: string } | string;
        image: string;
        link?: string | null;
        position: string;
    }>;
    flashDeals?: Array<{
        id: number;
        title: { en: string; ar: string } | string;
        slug: string;
        discount_percentage: string | number;
        ends_at: string;
        products: ProductItem[];
    }>;
}

export default function Welcome({
    products = [],
    categories = [],
    featuredStores = [],
    brands = [],
    banners = [],
    flashDeals = [],
}: WelcomeProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();
    const { addItem } = useCart();
    const { isInWishlist, toggleWishlist } = useWishlist();

    const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

    // Filter and search states
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
    const [activeTab, setActiveTab] = useState<'all' | 'sale' | 'rated' | 'under100'>('all');
    const [newsletterEmail, setNewsletterEmail] = useState('');
    const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);

    // Live Flash Sale Countdown Timer (uses active flashDeal.ends_at when available)
    const activeFlashDeal = flashDeals[0];
    const [timeLeft, setTimeLeft] = useState({ hours: 14, minutes: 35, seconds: 48 });

    useEffect(() => {
        if (activeFlashDeal?.ends_at) {
            const updateFromDeal = () => {
                const diff = Math.max(0, new Date(activeFlashDeal.ends_at).getTime() - Date.now());
                const hours = Math.floor(diff / (1000 * 60 * 60));
                const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                const seconds = Math.floor((diff % (1000 * 60)) / 1000);
                setTimeLeft({ hours, minutes, seconds });
            };
            updateFromDeal();
            const timer = setInterval(updateFromDeal, 1000);
            return () => clearInterval(timer);
        }

        const timer = setInterval(() => {
            setTimeLeft((prev) => {
                if (prev.seconds > 0) {
                    return { ...prev, seconds: prev.seconds - 1 };
                } else if (prev.minutes > 0) {
                    return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
                } else if (prev.hours > 0) {
                    return { hours: prev.hours - 1, minutes: 59, seconds: 59 };
                }
                return { hours: 23, minutes: 59, seconds: 59 };
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [activeFlashDeal?.ends_at]);

    // Flash sale products (where compare_at_price > price)
    const flashSaleProducts = useMemo(() => {
        return products.filter((p) => {
            const price = Number(p.price);
            const comparePrice = p.compare_at_price ? Number(p.compare_at_price) : 0;
            return comparePrice > price;
        });
    }, [products]);

    // Filtered products list
    const filteredProducts = useMemo(() => {
        return products.filter((p) => {
            // Category filter
            if (selectedCategory && p.category_id !== selectedCategory) {
                return false;
            }

            // Tab filters
            if (activeTab === 'sale') {
                const price = Number(p.price);
                const compare = p.compare_at_price ? Number(p.compare_at_price) : 0;
                if (compare <= price) return false;
            } else if (activeTab === 'rated') {
                if (Number(p.rating_cache) < 4.5) return false;
            } else if (activeTab === 'under100') {
                if (Number(p.price) >= 100) return false;
            }

            // Text search query (bilingual support)
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase().trim();
                const nameEn = p.name?.en?.toLowerCase() || '';
                const nameAr = p.name?.ar?.toLowerCase() || '';
                const storeNameEn = p.store?.name?.en?.toLowerCase() || '';
                const storeNameAr = p.store?.name?.ar?.toLowerCase() || '';
                const catNameEn = p.category?.name?.en?.toLowerCase() || '';
                const catNameAr = p.category?.name?.ar?.toLowerCase() || '';

                const matches =
                    nameEn.includes(q) ||
                    nameAr.includes(q) ||
                    storeNameEn.includes(q) ||
                    storeNameAr.includes(q) ||
                    catNameEn.includes(q) ||
                    catNameAr.includes(q);

                if (!matches) return false;
            }

            return true;
        });
    }, [products, selectedCategory, activeTab, searchQuery]);

    const handleSubscribe = (e: React.FormEvent) => {
        e.preventDefault();
        if (newsletterEmail.trim()) {
            setNewsletterSubscribed(true);
            setNewsletterEmail('');
            setTimeout(() => setNewsletterSubscribed(false), 5000);
        }
    };

    // Category icon helper
    const renderCategoryIcon = (iconName?: string | null) => {
        switch (iconName) {
            case 'Smartphone':
                return <Smartphone className="size-5" />;
            case 'Laptop':
                return <Laptop className="size-5" />;
            case 'Headphones':
                return <Headphones className="size-5" />;
            case 'Watch':
                return <Watch className="size-5" />;
            case 'Gamepad2':
                return <Gamepad2 className="size-5" />;
            case 'Shirt':
                return <Shirt className="size-5" />;
            case 'Home':
                return <Home className="size-5" />;
            case 'Book':
                return <Book className="size-5" />;
            default:
                return <Sparkles className="size-5" />;
        }
    };

    return (
        <StorefrontLayout>
            <Head title={`MV-Store - ${t('store.hero_badge')}`} />

            {/* 3. Hero Promotional Section & Super Sales Banner */}
                    <section className="relative overflow-hidden bg-gradient-to-b from-primary/5 via-muted/20 to-background pt-10 pb-12 sm:pt-16 sm:pb-16 border-b border-border/60">
                        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                                {/* Left/Start: Promotional Text */}
                                <div className="lg:col-span-7 text-center lg:text-start space-y-5">
                                    <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1 text-xs font-bold text-primary shadow-xs">
                                        <Flame className="size-3.5 text-amber-500 fill-amber-500" />
                                        <span>{isRtl ? 'تخفيضات كبرى متعددة التجار • خصم يصل إلى 60%' : 'MEGA MULTI-VENDOR SALES • UP TO 60% OFF'}</span>
                                    </div>

                                    <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-foreground leading-tight">
                                        {t('store.hero_title')}
                                    </h1>

                                    <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-2xl mx-auto lg:mx-0">
                                        {t('store.hero_desc')}
                                    </p>

                                    {/* Action Buttons */}
                                    <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-3">
                                        <Button
                                            size="lg"
                                            asChild
                                            className="h-11 px-6 rounded-full font-bold shadow-md gap-2"
                                        >
                                            <a href="#sales-section">
                                                <Flame className="size-4 text-amber-300" />
                                                <span>{t('store.flash_deals')}</span>
                                                <ArrowIcon className="size-4" />
                                            </a>
                                        </Button>

                                        <Button
                                            size="lg"
                                            variant="outline"
                                            asChild
                                            className="h-11 px-6 rounded-full font-semibold border-border/80 bg-card hover:bg-muted/70 gap-2"
                                        >
                                            <Link href="/register">
                                                <StoreIcon className="size-4 text-primary" />
                                                <span>{t('store.become_vendor_cta')}</span>
                                            </Link>
                                        </Button>
                                    </div>

                                    {/* Buyer Assurance Pills */}
                                    <div className="pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-4 text-xs text-muted-foreground font-medium">
                                        <span className="flex items-center gap-1.5">
                                            <ShieldCheck className="size-4 text-emerald-500" />
                                            <span>{isRtl ? 'حماية المشتري بالضمان' : 'Buyer Protection Escrow'}</span>
                                        </span>
                                        <span className="flex items-center gap-1.5">
                                            <Award className="size-4 text-primary" />
                                            <span>{isRtl ? 'علامات تجارية أصلية 100%' : '100% Authentic Brands'}</span>
                                        </span>
                                        <span className="flex items-center gap-1.5">
                                            <Truck className="size-4 text-amber-500" />
                                            <span>{isRtl ? 'شحن سريع ومباشر' : 'Express Dispatch'}</span>
                                        </span>
                                    </div>
                                </div>

                                {/* Right/End: Live Flash Sale Countdown Card */}
                                <div className="lg:col-span-5">
                                    <div className="rounded-3xl border border-primary/30 bg-card/90 backdrop-blur-md p-6 sm:p-7 shadow-xl space-y-6 relative overflow-hidden">
                                        {/* Background gradient orb */}
                                        <div className="absolute -top-12 -right-12 size-40 rounded-full bg-primary/10 blur-2xl pointer-events-none" />

                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <div className="size-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
                                                    <Clock className="size-4.5" />
                                                </div>
                                                <div>
                                                    <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                                                        {isRtl ? 'عرض لفترة محدودة' : 'Limited-Time Offer'}
                                                    </span>
                                                    <h3 className="font-bold text-base text-foreground">
                                                        {t('store.flash_deals')}
                                                    </h3>
                                                </div>
                                            </div>
                                            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20" dir="ltr">
                                                -{activeFlashDeal?.discount_percentage ? Math.round(Number(activeFlashDeal.discount_percentage)) : 50}% OFF
                                            </span>
                                        </div>

                                        {/* Countdown Digital Display */}
                                        <div className="flex items-center justify-center gap-2 sm:gap-3 py-2">
                                            <div className="flex flex-col items-center justify-center size-16 sm:size-18 rounded-2xl bg-muted/80 border border-border/80 shadow-inner">
                                                <span className="font-black text-xl sm:text-2xl text-foreground">
                                                    {String(timeLeft.hours).padStart(2, '0')}
                                                </span>
                                                <span className="text-[10px] text-muted-foreground uppercase font-bold">
                                                    {t('store.hours')}
                                                </span>
                                            </div>
                                            <span className="font-bold text-xl text-primary">:</span>
                                            <div className="flex flex-col items-center justify-center size-16 sm:size-18 rounded-2xl bg-muted/80 border border-border/80 shadow-inner">
                                                <span className="font-black text-xl sm:text-2xl text-foreground">
                                                    {String(timeLeft.minutes).padStart(2, '0')}
                                                </span>
                                                <span className="text-[10px] text-muted-foreground uppercase font-bold">
                                                    {t('store.mins')}
                                                </span>
                                            </div>
                                            <span className="font-bold text-xl text-primary">:</span>
                                            <div className="flex flex-col items-center justify-center size-16 sm:size-18 rounded-2xl bg-muted/80 border border-border/80 shadow-inner">
                                                <span className="font-black text-xl sm:text-2xl text-red-500 font-mono">
                                                    {String(timeLeft.seconds).padStart(2, '0')}
                                                </span>
                                                <span className="text-[10px] text-muted-foreground uppercase font-bold">
                                                    {t('store.secs')}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Featured Hero Product Snippet */}
                                        {flashSaleProducts[0] && (
                                            <Link
                                                href={`/products/${flashSaleProducts[0].slug}`}
                                                className="p-3.5 rounded-2xl bg-muted/40 border border-border/70 flex items-center justify-between gap-3 text-xs hover:border-primary/50 hover:bg-muted/70 transition-all group block"
                                            >
                                                <div>
                                                    <span className="font-bold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                                                        {resolveBilingual(flashSaleProducts[0].name, 'Product')}
                                                    </span>
                                                    <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                                                        <StoreIcon className="size-3 text-primary" />
                                                        <span>{resolveBilingual(flashSaleProducts[0].store?.name, 'Store')}</span>
                                                    </div>
                                                </div>
                                                <div className="text-end shrink-0">
                                                    <div className="font-extrabold text-sm text-foreground">
                                                        {format(flashSaleProducts[0].price)}
                                                    </div>
                                                    {flashSaleProducts[0].compare_at_price && (
                                                        <span className="text-[10px] text-muted-foreground line-through">
                                                            {format(flashSaleProducts[0].compare_at_price)}
                                                        </span>
                                                    )}
                                                </div>
                                            </Link>
                                        )}

                                        <Button
                                            size="sm"
                                            onClick={() => flashSaleProducts[0] && addItem(flashSaleProducts[0])}
                                            className="w-full h-10 rounded-xl font-bold gap-2 text-xs"
                                        >
                                            <ShoppingBag className="size-4" />
                                            <span>{isRtl ? 'احصل على العرض الآن' : 'Grab This Deal Now'}</span>
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Dynamic CMS Promotional Banners */}
                    {banners.length > 0 && (
                        <section className="py-6 bg-background border-b border-border/60">
                            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {banners.map((b) => {
                                        const bTitle = typeof b.title === 'object' ? resolveBilingual(b.title) : b.title;
                                        const targetLink = b.link || '#';
                                        const isExternal = targetLink.startsWith('http://') || targetLink.startsWith('https://');

                                        const BannerContent = (
                                            <>
                                                <img
                                                    src={b.image}
                                                    alt={bTitle}
                                                    className="size-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                />
                                                <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/20 to-transparent p-4 flex flex-col justify-end text-white">
                                                    <span className="font-bold text-sm leading-tight drop-shadow-xs">{bTitle}</span>
                                                </div>
                                            </>
                                        );

                                        return isExternal ? (
                                            <a
                                                key={b.id}
                                                href={targetLink}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="group relative rounded-2xl overflow-hidden aspect-21/9 border border-border/70 shadow-xs block"
                                            >
                                                {BannerContent}
                                            </a>
                                        ) : (
                                            <Link
                                                key={b.id}
                                                href={targetLink}
                                                className="group relative rounded-2xl overflow-hidden aspect-21/9 border border-border/70 shadow-xs block"
                                            >
                                                {BannerContent}
                                            </Link>
                                        );
                                    })}
                                </div>
                            </div>
                        </section>
                    )}

                    {/* 4. Super Flash Deals / On Sale Products Section */}
                    {flashSaleProducts.length > 0 && (
                        <section id="sales-section" className="py-12 sm:py-16 bg-muted/20 border-b border-border/60 scroll-mt-20">
                            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="size-3 rounded-full bg-red-500 animate-ping" />
                                            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
                                                <span>{t('store.flash_deals')}</span>
                                                <Flame className="size-6 text-amber-500 fill-amber-500" />
                                            </h2>
                                        </div>
                                        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                                            {t('store.flash_deals_sub')}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-2 bg-card p-2 rounded-2xl border border-border/80 shadow-xs text-xs font-semibold">
                                        <Clock className="size-4 text-red-500" />
                                        <span>{t('store.ends_in')}:</span>
                                        <span className="font-mono text-red-600 dark:text-red-400 font-bold">
                                            {String(timeLeft.hours).padStart(2, '0')}:
                                            {String(timeLeft.minutes).padStart(2, '0')}:
                                            {String(timeLeft.seconds).padStart(2, '0')}
                                        </span>
                                    </div>
                                </div>

                                {/* Flash Deals Grid */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                                    {flashSaleProducts.map((p) => {
                                        const price = Number(p.price);
                                        const compare = p.compare_at_price ? Number(p.compare_at_price) : 0;
                                        const discountPercent =
                                            compare > price ? Math.round(((compare - price) / compare) * 100) : 0;
                                        const imgUrl =
                                            p.thumbnail ||
                                            p.images?.find((img) => img.is_primary)?.image_path ||
                                            p.images?.[0]?.image_path ||
                                            'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop';

                                        return (
                                            <div
                                                key={p.id}
                                                className="group rounded-2xl border border-border/70 bg-card p-4 shadow-xs flex flex-col justify-between transition-all hover:border-primary/50 hover:shadow-lg relative overflow-hidden"
                                            >
                                                {/* Discount percentage badge */}
                                                {discountPercent > 0 && (
                                                    <div className="absolute top-3 start-3 z-10 px-2.5 py-0.5 rounded-full bg-red-600 text-white font-extrabold text-[10px] shadow-sm" dir="ltr">
                                                        -{discountPercent}%
                                                    </div>
                                                )}

                                                {/* Wishlist Heart Toggle Button */}
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        e.stopPropagation();
                                                        toggleWishlist(p.id);
                                                    }}
                                                    className="absolute top-3 end-3 z-10 size-8 rounded-full bg-background/80 backdrop-blur-md border border-border/70 hover:bg-card transition-all flex items-center justify-center shadow-xs cursor-pointer group/heart"
                                                    title={isInWishlist(p.id)
                                                        ? (isRtl ? 'إزالة من المفضلة' : 'Remove from wishlist')
                                                        : (isRtl ? 'إضافة إلى المفضلة' : 'Add to wishlist')}
                                                    aria-label={isInWishlist(p.id)
                                                        ? (isRtl ? 'إزالة من المفضلة' : 'Remove from wishlist')
                                                        : (isRtl ? 'إضافة إلى المفضلة' : 'Add to wishlist')}
                                                >
                                                    <Heart
                                                        className={`size-4 transition-transform group-hover/heart:scale-110 ${
                                                            isInWishlist(p.id)
                                                                ? 'text-red-500 fill-red-500'
                                                                : 'text-muted-foreground group-hover/heart:text-red-500'
                                                        }`}
                                                    />
                                                </button>

                                                <div>
                                                    {/* Product Image Link */}
                                                    <Link
                                                        href={`/products/${p.slug}`}
                                                        className="block relative aspect-square rounded-xl overflow-hidden bg-muted/40 mb-3 border border-border/50 group/img"
                                                    >
                                                        <img
                                                            src={imgUrl}
                                                            alt={resolveBilingual(p.name, 'Product')}
                                                            className="w-full h-full object-cover transition-transform duration-300 group-hover/img:scale-105"
                                                            loading="lazy"
                                                            onError={(e) => {
                                                                (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop';
                                                            }}
                                                        />
                                                    </Link>

                                                    {/* Store badge */}
                                                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mb-2">
                                                        <StoreIcon className="size-3 text-primary" />
                                                        <span className="font-medium truncate">
                                                            {resolveBilingual(p.store?.name, 'Vendor')}
                                                        </span>
                                                    </div>

                                                    {/* Product Name */}
                                                    <h3 className="font-bold text-sm tracking-tight text-foreground line-clamp-2 group-hover:text-primary transition-colors mb-2">
                                                        <Link
                                                            href={`/products/${p.slug}`}
                                                            className="hover:text-primary transition-colors"
                                                        >
                                                            {resolveBilingual(p.name, 'Product')}
                                                        </Link>
                                                    </h3>

                                                    {/* Rating */}
                                                    <div className="flex items-center gap-1 text-xs mb-3 text-amber-500">
                                                        <Star className="size-3.5 fill-current" />
                                                        <span className="font-semibold text-foreground text-xs">
                                                            {Number(p.rating_cache).toFixed(1)}
                                                        </span>
                                                        <span className="text-[11px] text-muted-foreground">
                                                            ({p.reviews_count})
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Price & CTA */}
                                                <div className="pt-3 border-t border-border/60">
                                                    <div className="flex items-baseline gap-2 mb-3">
                                                        <span className="text-xl font-extrabold text-foreground">
                                                            {format(price)}
                                                        </span>
                                                        {compare > price && (
                                                            <span className="text-xs text-muted-foreground line-through">
                                                                {format(compare)}
                                                            </span>
                                                        )}
                                                    </div>

                                                    <Button
                                                        size="sm"
                                                        onClick={() => addItem({ ...p, slug: p.slug })}
                                                        className="w-full gap-1.5 font-bold text-xs h-9 rounded-xl shadow-xs"
                                                    >
                                                        <ShoppingBag className="size-3.5" />
                                                        <span>{t('store.add_to_cart')}</span>
                                                    </Button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </section>
                    )}

                    {/* 5. Shop by Category (Interactive Grid) */}
                    {categories.length > 0 && (
                        <section className="py-12 sm:py-16 border-b border-border/60">
                            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                                    <div>
                                        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                                            {t('store.browse_categories')}
                                        </h2>
                                        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                                            {t('store.browse_categories_sub')}
                                        </p>
                                    </div>

                                    {selectedCategory && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setSelectedCategory(null)}
                                            className="text-xs gap-1.5"
                                        >
                                            <X className="size-3.5" />
                                            <span>{isRtl ? 'إلغاء تصفية الفئة' : 'Clear category filter'}</span>
                                        </Button>
                                    )}
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
                                    {categories.map((cat) => {
                                        const isSelected = selectedCategory === cat.id;

                                        return (
                                            <button
                                                key={cat.id}
                                                type="button"
                                                onClick={() => {
                                                    const nextId = isSelected ? null : cat.id;
                                                    setSelectedCategory(nextId);
                                                    if (nextId !== null) {
                                                        document
                                                            .getElementById('all-products-section')
                                                            ?.scrollIntoView({ behavior: 'smooth' });
                                                    }
                                                }}
                                                className={`p-4 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-2.5 cursor-pointer ${
                                                    isSelected
                                                        ? 'bg-primary text-primary-foreground border-primary shadow-md font-bold'
                                                        : 'bg-card border-border/70 text-foreground hover:border-primary/50 hover:bg-muted/40 shadow-xs'
                                                }`}
                                            >
                                                <div
                                                    className={`size-11 rounded-xl flex items-center justify-center ${
                                                        isSelected
                                                            ? 'bg-primary-foreground/20 text-primary-foreground'
                                                            : 'bg-primary/10 text-primary'
                                                    }`}
                                                >
                                                    {renderCategoryIcon(cat.icon)}
                                                </div>
                                                <span className="text-xs font-semibold line-clamp-1">
                                                    {resolveBilingual(cat.name, 'Category')}
                                                </span>
                                                {cat.products_count !== undefined && (
                                                    <span
                                                        className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                                                            isSelected
                                                                ? 'bg-primary-foreground/20 text-primary-foreground'
                                                                : 'bg-muted text-muted-foreground'
                                                        }`}
                                                    >
                                                        {cat.products_count} {isRtl ? 'منتج' : 'items'}
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </section>
                    )}

                    {/* 6. Featured Verified Multi-Vendor Stores */}
                    {featuredStores.length > 0 && (
                        <section className="py-12 sm:py-16 bg-muted/20 border-b border-border/60">
                            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                                    <div>
                                        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
                                            <span>{t('store.verified_stores_title')}</span>
                                            <ShieldCheck className="size-6 text-emerald-500" />
                                        </h2>
                                        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                                            {t('store.verified_stores_sub')}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <Button variant="outline" size="sm" asChild className="text-xs font-semibold">
                                            <Link href="/stores">
                                                <span>{t('store.view_all_stores', 'Browse All Stores')}</span>
                                                <ArrowIcon className="size-3.5 ms-1" />
                                            </Link>
                                        </Button>
                                        <Button size="sm" asChild className="text-xs font-semibold">
                                            <Link href="/register">
                                                <span>{t('nav.become_vendor')}</span>
                                                <ArrowIcon className="size-3.5 ms-1" />
                                            </Link>
                                        </Button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                                    {featuredStores.map((st) => (
                                        <div
                                            key={st.id}
                                            className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex flex-col justify-between transition-all hover:border-primary/50 hover:shadow-md"
                                        >
                                            <div>
                                                <div className="flex items-center gap-3 mb-3">
                                                    <div className="size-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-base shrink-0">
                                                        {resolveBilingual(st.name, 'Store').charAt(0)}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <h3 className="font-bold text-sm text-foreground truncate">
                                                            {resolveBilingual(st.name, 'Store')}
                                                        </h3>
                                                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                                                            <CheckCircle className="size-3" />
                                                            <span>{isRtl ? 'تاجر موثق ومعتمد' : 'Verified Merchant'}</span>
                                                        </span>
                                                    </div>
                                                </div>

                                                <p className="text-xs text-muted-foreground line-clamp-2 mb-4 leading-relaxed">
                                                    {resolveBilingual(st.description, 'Trusted marketplace merchant with quality assurance.')}
                                                </p>
                                            </div>

                                            <div className="pt-3 border-t border-border/60 flex items-center justify-between text-xs">
                                                <span className="text-muted-foreground font-medium">
                                                    {st.products_count || 0} {isRtl ? 'منتجات' : 'products'}
                                                </span>
                                                <Button size="sm" variant="ghost" asChild className="h-7 text-xs font-semibold text-primary">
                                                    <Link href={`/stores/${st.slug}`}>
                                                        <span>{t('store.visit_store')}</span>
                                                        <ArrowIcon className="size-3 ms-1" />
                                                    </Link>
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </section>
                    )}

                    {/* 7. Featured & All Products Grid with Tabs */}
                    <section id="all-products-section" className="py-12 sm:py-16 scroll-mt-20">
                        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                                <div>
                                    <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                                        {t('store.featured_products')}
                                    </h2>
                                    <p className="text-xs sm:text-sm text-muted-foreground mt-1 flex flex-wrap items-center gap-2">
                                        <span>
                                            {isRtl
                                                ? `عرض ${filteredProducts.length} منتج من مستودعات التجار المعتمدين.`
                                                : `Showing ${filteredProducts.length} items from certified vendor warehouses.`}
                                        </span>
                                        {selectedCategory && (
                                            <button
                                                type="button"
                                                onClick={() => setSelectedCategory(null)}
                                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold hover:bg-primary/20 transition-colors cursor-pointer"
                                            >
                                                <span>
                                                    {resolveBilingual(
                                                        categories.find((c) => c.id === selectedCategory)?.name,
                                                        isRtl ? 'الفئة المحددة' : 'Category'
                                                    )}
                                                </span>
                                                <X className="size-3" />
                                            </button>
                                        )}
                                    </p>
                                </div>

                                {/* Filter Tabs */}
                                <div className="flex flex-wrap items-center gap-1.5 bg-muted/60 p-1 rounded-2xl border border-border/70 text-xs">
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('all')}
                                        className={`px-3 py-1.5 rounded-xl font-semibold transition-all cursor-pointer ${
                                            activeTab === 'all'
                                                ? 'bg-card text-foreground shadow-xs'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        {t('store.all_products')}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('sale')}
                                        className={`px-3 py-1.5 rounded-xl font-semibold transition-all cursor-pointer ${
                                            activeTab === 'sale'
                                                ? 'bg-card text-foreground shadow-xs'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        {t('store.on_sale')}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('rated')}
                                        className={`px-3 py-1.5 rounded-xl font-semibold transition-all cursor-pointer ${
                                            activeTab === 'rated'
                                                ? 'bg-card text-foreground shadow-xs'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        {t('store.best_rated')}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('under100')}
                                        className={`px-3 py-1.5 rounded-xl font-semibold transition-all cursor-pointer ${
                                            activeTab === 'under100'
                                                ? 'bg-card text-foreground shadow-xs'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        {t('store.under_100')}
                                    </button>
                                </div>
                            </div>

                            {/* Products Grid */}
                            {filteredProducts.length === 0 ? (
                                <div className="rounded-3xl border border-border/70 bg-card p-12 text-center max-w-md mx-auto my-6">
                                    <div className="size-14 rounded-full bg-muted flex items-center justify-center text-muted-foreground mx-auto mb-3">
                                        <Search className="size-6" />
                                    </div>
                                    <h3 className="font-bold text-base text-foreground mb-1">
                                        {isRtl ? 'لم يتم العثور على منتجات' : 'No products found'}
                                    </h3>
                                    <p className="text-xs text-muted-foreground mb-4">
                                        {isRtl ? 'جرب تعديل كلمات البحث أو إزالة الفلاتر النشطة.' : 'Try adjusting your search terms or clearing active filters.'}
                                    </p>
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={() => {
                                            setSearchQuery('');
                                            setSelectedCategory(null);
                                            setActiveTab('all');
                                        }}
                                        className="text-xs font-semibold cursor-pointer"
                                    >
                                        {isRtl ? 'إعادة تعيين جميع الفلاتر' : 'Reset All Filters'}
                                    </Button>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                    {filteredProducts.map((p) => {
                                        const price = Number(p.price);
                                        const compare = p.compare_at_price ? Number(p.compare_at_price) : 0;
                                        const discountPercent =
                                            compare > price ? Math.round(((compare - price) / compare) * 100) : 0;
                                        const imgUrl =
                                            p.thumbnail ||
                                            p.images?.find((img) => img.is_primary)?.image_path ||
                                            p.images?.[0]?.image_path ||
                                            'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop';

                                        return (
                                            <div
                                                key={p.id}
                                                className="group rounded-3xl border border-border/70 bg-card p-5 shadow-xs flex flex-col justify-between transition-all hover:border-primary/50 hover:shadow-lg relative overflow-hidden"
                                            >
                                                {/* Discount pill */}
                                                {discountPercent > 0 && (
                                                    <div className="absolute top-4 start-4 z-10 px-2.5 py-0.5 rounded-full bg-red-600 text-white font-extrabold text-[10px] shadow-xs">
                                                        -{discountPercent}%
                                                    </div>
                                                )}

                                                {/* Wishlist Heart Toggle Button */}
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        e.stopPropagation();
                                                        toggleWishlist(p.id);
                                                    }}
                                                    className="absolute top-4 end-4 z-10 size-8 rounded-full bg-background/80 backdrop-blur-md border border-border/70 hover:bg-card transition-all flex items-center justify-center shadow-xs cursor-pointer group/heart"
                                                    title={isInWishlist(p.id) ? 'Remove from wishlist' : 'Add to wishlist'}
                                                >
                                                    <Heart
                                                        className={`size-4 transition-transform group-hover/heart:scale-110 ${
                                                            isInWishlist(p.id)
                                                                ? 'text-red-500 fill-red-500'
                                                                : 'text-muted-foreground group-hover/heart:text-red-500'
                                                        }`}
                                                    />
                                                </button>

                                                <div>
                                                    {/* Product Image Link */}
                                                    <Link
                                                        href={`/products/${p.slug}`}
                                                        className="block relative aspect-4/3 rounded-2xl overflow-hidden bg-muted/40 mb-4 border border-border/50 group/img"
                                                    >
                                                        <img
                                                            src={imgUrl}
                                                            alt={resolveBilingual(p.name, 'Product')}
                                                            className="w-full h-full object-cover transition-transform duration-300 group-hover/img:scale-105"
                                                            loading="lazy"
                                                            onError={(e) => {
                                                                (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop';
                                                            }}
                                                        />
                                                    </Link>

                                                    {/* Store Vendor & Category */}
                                                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground mb-3">
                                                        <span className="inline-flex items-center gap-1 font-semibold text-primary truncate">
                                                            <StoreIcon className="size-3" />
                                                            <span>{resolveBilingual(p.store?.name, 'Store')}</span>
                                                        </span>
                                                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-muted/60 text-muted-foreground shrink-0 font-medium">
                                                            {resolveBilingual(p.category?.name, 'General')}
                                                        </span>
                                                    </div>

                                                    {/* Product Name (Bilingual) */}
                                                    <h3 className="font-bold text-sm tracking-tight text-foreground line-clamp-2 group-hover:text-primary transition-colors mb-2">
                                                        <Link
                                                            href={`/products/${p.slug}`}
                                                            className="hover:text-primary transition-colors"
                                                        >
                                                            {resolveBilingual(p.name, 'Product')}
                                                        </Link>
                                                    </h3>

                                                    {/* Short Summary */}
                                                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed mb-4">
                                                        {resolveBilingual(p.short_description, '')}
                                                    </p>

                                                    {/* Rating */}
                                                    <div className="flex items-center gap-1.5 text-xs mb-4 text-amber-500">
                                                        <Star className="size-3.5 fill-current" />
                                                        <span className="font-bold text-foreground">
                                                            {Number(p.rating_cache).toFixed(1)}
                                                        </span>
                                                        <span className="text-muted-foreground">
                                                            ({p.reviews_count} {t('store.reviews')})
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Bottom: Price & Add to Cart */}
                                                <div className="pt-4 border-t border-border/60">
                                                    <div className="flex items-baseline justify-between mb-3">
                                                        <div>
                                                            <span className="text-xl font-black text-foreground">
                                                                {format(price)}
                                                            </span>
                                                            {compare > price && (
                                                                <span className="text-xs text-muted-foreground line-through ms-2">
                                                                    {format(compare)}
                                                                </span>
                                                            )}
                                                        </div>

                                                        <span className={`text-[11px] font-semibold ${p.stock_quantity > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                                                            {p.stock_quantity > 0 ? t('store.in_stock') : (isRtl ? 'نفد المخزون' : 'Out of Stock')}
                                                        </span>
                                                    </div>

                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        disabled={p.stock_quantity <= 0}
                                                        onClick={() => p.stock_quantity > 0 && addItem({ ...p, slug: p.slug })}
                                                        className="w-full gap-2 font-bold text-xs h-10 rounded-xl shadow-xs cursor-pointer"
                                                    >
                                                        <ShoppingBag className="size-4" />
                                                        <span>{p.stock_quantity > 0 ? t('store.add_to_cart') : (isRtl ? 'نفد المخزون' : 'Out of Stock')}</span>
                                                    </Button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </section>

                    {/* 8. Verified Brands Row */}
                    {brands.length > 0 && (
                        <section className="py-12 bg-muted/20 border-y border-border/60">
                            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
                                <span className="text-xs uppercase tracking-widest font-bold text-muted-foreground block mb-6">
                                    {isRtl ? 'الشركاء الرسميون والموزعون المعتمدون' : 'Official Brand Partners & Authorized Distributors'}
                                </span>
                                <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
                                    {brands.map((b) => (
                                        <Link
                                            key={b.id}
                                            href={`/brands/${b.slug}`}
                                            className="px-5 py-2.5 rounded-xl border border-border/70 bg-card text-foreground font-bold text-sm shadow-2xs hover:border-primary/50 hover:text-primary transition-colors"
                                        >
                                            {resolveBilingual(b.name, 'Brand')}
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        </section>
                    )}

                    {/* 9. Newsletter Discount Subscription */}
                    <section className="py-16 bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10">
                        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center space-y-4">
                            <div className="size-12 rounded-2xl bg-primary/20 text-primary flex items-center justify-center mx-auto">
                                <Sparkles className="size-6" />
                            </div>

                            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-foreground">
                                {t('store.subscribe_title')}
                            </h2>

                            <p className="text-xs sm:text-sm text-muted-foreground max-w-lg mx-auto">
                                {t('store.subscribe_sub')}
                            </p>

                            <form onSubmit={handleSubscribe} className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2 max-w-md mx-auto">
                                <Input
                                    type="email"
                                    required
                                    value={newsletterEmail}
                                    onChange={(e) => setNewsletterEmail(e.target.value)}
                                    placeholder={t('store.subscribe_placeholder')}
                                    className="h-11 rounded-full bg-card border-border/80 text-xs px-4"
                                />
                                <Button type="submit" className="h-11 px-6 rounded-full font-bold text-xs shrink-0 shadow-md">
                                    {t('store.subscribe_btn')}
                                </Button>
                            </form>

                            {newsletterSubscribed && (
                                <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-4 py-1.5 rounded-full animate-in fade-in">
                                    <Check className="size-3.5" />
                                    <span>{t('store.subscribed_success')}</span>
                                </div>
                            )}
                        </div>
                    </section>
        </StorefrontLayout>
    );
}
