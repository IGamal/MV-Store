import React, { useState, useRef } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { PaginationBar } from '@/components/pagination-bar';
import { useLocale } from '@/hooks/use-locale';
import { useCart } from '@/hooks/use-cart';
import { useWishlist } from '@/hooks/use-wishlist';
import { useCurrency } from '@/hooks/use-currency';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
    Store as StoreIcon,
    ShieldCheck,
    Star,
    CheckCircle2,
    Search,
    ShoppingBag,
    Heart,
    Package,
    Calendar,
    Phone,
    Mail,
    MapPin,
    MessageSquare,
    ExternalLink,
    Clock,
    Sparkles,
    ArrowRight,
    ArrowLeft,
    Check,
    X,
    Filter,
    Paperclip,
} from 'lucide-react';
import { ChatAttachmentInput } from '@/components/chat-attachment-renderer';

interface ProductImage {
    id: number;
    image_path: string;
    is_primary?: boolean;
}

interface ProductItem {
    id: number;
    name: Record<string, string>;
    slug: string;
    price: number | string;
    compare_at_price?: number | string | null;
    rating_cache: number | string;
    reviews_count: number;
    stock_quantity: number;
    thumbnail?: string | null;
    category?: { id: number; name: Record<string, string>; slug: string } | null;
    brand?: { id: number; name: Record<string, string>; slug: string } | null;
    images?: ProductImage[];
}

interface CategoryItem {
    id: number;
    name: Record<string, string>;
    slug: string;
    icon?: string | null;
    products_count?: number;
}

interface ReviewItem {
    id: number;
    rating: number;
    comment: string;
    created_at: string;
    user?: { id: number; name: string; avatar?: string | null } | null;
    product?: { id: number; name: Record<string, string>; slug: string; thumbnail?: string | null } | null;
}

interface StoreData {
    id: number;
    name: Record<string, string>;
    slug: string;
    description?: Record<string, string> | null;
    logo?: string | null;
    banner?: string | null;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
    status: string;
    is_featured: boolean;
    created_at: string;
    user?: { id: number; name: string; email: string; created_at: string } | null;
}

interface RatingBreakdownItem {
    stars: number;
    count: number;
    percentage: number;
}

interface StoreShowProps {
    store: StoreData;
    products: {
        data: ProductItem[];
        current_page: number;
        last_page: number;
        total: number;
        links: { url?: string | null; label: string; active: boolean }[];
    };
    categories: CategoryItem[];
    reviews: {
        data: ReviewItem[];
        current_page: number;
        last_page: number;
        total: number;
        links: { url?: string | null; label: string; active: boolean }[];
    };
    stats: {
        avg_rating: number;
        reviews_count: number;
        rating_breakdown: RatingBreakdownItem[];
        products_count: number;
        joined_date: string;
    };
    filters: {
        q?: string;
        category?: string;
        sort?: string;
        rating?: string;
        tab?: 'products' | 'reviews' | 'about';
    };
    sellerReviews?: Array<{
        id: number;
        rating: number;
        comment?: string | null;
        vendor_reply?: string | null;
        created_at: string;
        user?: { name: string } | null;
    }>;
}

export default function StoreShow({
    store,
    products,
    categories,
    reviews,
    stats,
    filters,
    sellerReviews = [],
}: StoreShowProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();
    const { addItem } = useCart();
    const { isInWishlist, toggleWishlist } = useWishlist();

    const [activeTab, setActiveTab] = useState<'products' | 'reviews' | 'about'>(
        filters.tab || 'products'
    );
    const [searchQuery, setSearchQuery] = useState(filters.q || '');
    const [selectedCategory, setSelectedCategory] = useState(filters.category || '');
    const [sortBy, setSortBy] = useState(filters.sort || 'featured');
    const [selectedRating, setSelectedRating] = useState(filters.rating || '');

    const [chatModalOpen, setChatModalOpen] = useState(false);
    const [chatMessage, setChatMessage] = useState('');
    const [chatFiles, setChatFiles] = useState<File[]>([]);
    const chatFileInputRef = useRef<HTMLInputElement>(null);
    const [sellerRating, setSellerRating] = useState(5);
    const [sellerComment, setSellerComment] = useState('');
    const [isSubmittingReview, setIsSubmittingReview] = useState(false);

    const storeName = resolveBilingual(store.name, 'Store');
    const storeDesc = resolveBilingual(
        store.description,
        'Verified independent merchant offering guaranteed quality with platform escrow security.'
    );

    const { auth } = usePage<{ auth?: { user?: any } }>().props;
    const [isSendingChat, setIsSendingChat] = useState(false);

    const handleSendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!chatMessage.trim() && chatFiles.length === 0) return;
        setIsSendingChat(true);

        const fd = new FormData();
        if (chatMessage.trim()) {
            fd.append('message', chatMessage.trim());
        }
        chatFiles.forEach((f) => fd.append('files[]', f));

        router.post(
            `/stores/${store.id}/chat`,
            fd,
            {
                onSuccess: () => {
                    setChatModalOpen(false);
                    setChatMessage('');
                    setChatFiles([]);
                    toast.success(isRtl ? 'تم إرسال رسالتك إلى صاحب المتجر.' : 'Your message has been sent to the store owner.');
                },
                onError: () => {
                    toast.error(isRtl ? 'فشل إرسال الرسالة.' : 'Failed to send message.');
                },
                onFinish: () => setIsSendingChat(false),
            }
        );
    };

    const handleSubmitSellerReview = (e: React.FormEvent) => {
        e.preventDefault();
        if (!auth?.user) {
            router.get('/login');
            return;
        }
        setIsSubmittingReview(true);
        router.post(
            `/stores/${store.id}/reviews`,
            {
                rating: sellerRating,
                comment: sellerComment,
            },
            {
                onSuccess: () => {
                    setSellerComment('');
                    toast.success(isRtl ? 'شكراً لك! تم إرسال تقييمك للبائع بنجاح.' : 'Thank you! Your seller rating has been submitted.');
                },
                onError: () => {
                    toast.error(isRtl ? 'فشل إرسال التقييم.' : 'Failed to submit review.');
                },
                onFinish: () => setIsSubmittingReview(false),
            }
        );
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            `/stores/${store.slug}`,
            {
                q: searchQuery,
                category: selectedCategory,
                sort: sortBy,
                tab: 'products',
            },
            { preserveState: true }
        );
    };

    const handleCategoryClick = (catSlug: string) => {
        const nextCat = selectedCategory === catSlug ? '' : catSlug;
        setSelectedCategory(nextCat);
        router.get(
            `/stores/${store.slug}`,
            {
                q: searchQuery,
                category: nextCat,
                sort: sortBy,
                tab: 'products',
            },
            { preserveState: true }
        );
    };

    const handleSortChange = (newSort: string) => {
        setSortBy(newSort);
        router.get(
            `/stores/${store.slug}`,
            {
                q: searchQuery,
                category: selectedCategory,
                sort: newSort,
                tab: 'products',
            },
            { preserveState: true }
        );
    };

    const handleRatingFilter = (ratingVal: string) => {
        setSelectedRating(ratingVal);
        router.get(
            `/stores/${store.slug}`,
            {
                rating: ratingVal,
                tab: 'reviews',
            },
            { preserveState: true }
        );
    };

    const renderStars = (rating: number, size = 'size-4') => {
        return (
            <div className="flex items-center gap-0.5 text-amber-400">
                {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                        key={s}
                        className={`${size} ${
                            s <= Math.round(rating)
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-muted-foreground/30'
                        }`}
                    />
                ))}
            </div>
        );
    };

    return (
        <StorefrontLayout>
            <Head title={`${storeName} - ${isRtl ? 'متجر معتمد' : 'Verified Merchant Store'}`} />

            {/* 1. STORE HERO BANNER & IDENTITY SHOWCASE */}
            <div className="relative bg-muted/30 border-b border-border/70 overflow-hidden">
                {/* Banner Background */}
                <div className="h-44 sm:h-56 w-full bg-gradient-to-r from-primary/15 via-purple-500/10 to-amber-500/10 relative overflow-hidden">
                    {store.banner ? (
                        <img
                            src={store.banner}
                            alt={storeName}
                            className="w-full h-full object-cover opacity-60"
                        />
                    ) : (
                        <div className="absolute inset-0 bg-radial from-primary/10 via-transparent to-transparent opacity-80" />
                    )}
                </div>

                {/* Store Profile Info Overlay */}
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="relative -mt-16 sm:-mt-20 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
                        <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 text-center sm:text-start">
                            {/* Logo */}
                            <div className="size-24 sm:size-28 rounded-3xl bg-card border-4 border-background shadow-xl flex items-center justify-center font-black text-3xl sm:text-4xl text-primary overflow-hidden shrink-0">
                                {store.logo ? (
                                    <img src={store.logo} alt={storeName} className="w-full h-full object-cover" />
                                ) : (
                                    <span>{storeName.charAt(0)}</span>
                                )}
                            </div>

                            {/* Details */}
                            <div className="space-y-1.5">
                                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                                    <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
                                        {storeName}
                                    </h1>
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                        <CheckCircle2 className="size-3.5" />
                                        <span>{t('store.verified_merchant')}</span>
                                    </span>
                                </div>

                                <p className="text-xs sm:text-sm text-muted-foreground max-w-xl line-clamp-2 leading-relaxed">
                                    {storeDesc}
                                </p>

                                {/* Badges Row */}
                                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 pt-1 text-xs text-muted-foreground">
                                    <div className="flex items-center gap-1.5 font-bold text-foreground">
                                        <Star className="size-4 fill-amber-400 text-amber-400" />
                                        <span>{stats.avg_rating.toFixed(1)}</span>
                                        <span className="text-muted-foreground font-normal">
                                            ({stats.reviews_count} {t('store.reviews')})
                                        </span>
                                    </div>
                                    <span>•</span>
                                    <div className="flex items-center gap-1.5 font-medium">
                                        <Package className="size-3.5 text-primary" />
                                        <span>{stats.products_count} {t('store.store_products')}</span>
                                    </div>
                                    <span>•</span>
                                    <div className="flex items-center gap-1.5 font-medium">
                                        <Calendar className="size-3.5 text-muted-foreground" />
                                        <span>{t('store.member_since')} {stats.joined_date}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Store Actions */}
                        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2.5 shrink-0">
                            <Button
                                type="button"
                                onClick={() => {
                                    if (!auth?.user) {
                                        router.get('/login');
                                        return;
                                    }
                                    setChatModalOpen(true);
                                }}
                                variant="default"
                                size="sm"
                                className="rounded-xl text-xs font-bold gap-1.5 shadow-xs"
                            >
                                <MessageSquare className="size-3.5" />
                                <span>{isRtl ? 'مراسلة المتجر' : 'Message Merchant'}</span>
                            </Button>
                        </div>
                    </div>

                    {/* Navigation Tabs Bar */}
                    <div className="flex items-center border-t border-border/70 gap-6 text-sm font-bold pt-1">
                        <button
                            type="button"
                            onClick={() => setActiveTab('products')}
                            className={`pb-3.5 pt-2 border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
                                activeTab === 'products'
                                    ? 'border-primary text-primary'
                                    : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <Package className="size-4" />
                            <span>{t('store.store_products')}</span>
                            <span className="px-2 py-0.2 rounded-full text-[10px] font-black bg-muted text-foreground">
                                {stats.products_count}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('reviews')}
                            className={`pb-3.5 pt-2 border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
                                activeTab === 'reviews'
                                    ? 'border-primary text-primary'
                                    : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <Star className="size-4" />
                            <span>{t('store.store_reviews')}</span>
                            <span className="px-2 py-0.2 rounded-full text-[10px] font-black bg-muted text-foreground">
                                {stats.reviews_count}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('about')}
                            className={`pb-3.5 pt-2 border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
                                activeTab === 'about'
                                    ? 'border-primary text-primary'
                                    : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <StoreIcon className="size-4" />
                            <span>{t('store.about_store')}</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* 2. TAB CONTENTS */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* ========================================================= */}
                {/* TAB 1: STORE PRODUCTS CATALOGUE                           */}
                {/* ========================================================= */}
                {activeTab === 'products' && (
                    <div className="space-y-6">
                        {/* Search & Filter Toolbar */}
                        <div className="bg-card border border-border/80 rounded-2xl p-4 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                            {/* In-store Search Form */}
                            <form onSubmit={handleSearch} className="flex-1 max-w-md relative">
                                <Search className="size-4 absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder={t('store.search_in_store')}
                                    className="ps-10 h-10 rounded-xl text-xs bg-muted/20"
                                />
                            </form>

                            {/* Sort Selector */}
                            <div className="flex items-center gap-2 shrink-0">
                                <span className="text-xs text-muted-foreground whitespace-nowrap">
                                    {t('search.sort_by')}:
                                </span>
                                <select
                                    value={sortBy}
                                    onChange={(e) => handleSortChange(e.target.value)}
                                    className="h-10 px-3 rounded-xl border border-input bg-card text-foreground text-xs focus:ring-2 focus:ring-primary focus:outline-hidden"
                                >
                                    <option value="featured">{t('search.sort_relevance')}</option>
                                    <option value="price_low">{t('search.sort_price_low')}</option>
                                    <option value="price_high">{t('search.sort_price_high')}</option>
                                    <option value="top_rated">{t('search.sort_rating')}</option>
                                    <option value="newest">{t('search.sort_newest')}</option>
                                </select>
                            </div>
                        </div>

                        {/* Category Filter Pills (if store has categories) */}
                        {categories.length > 0 && (
                            <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
                                <button
                                    type="button"
                                    onClick={() => handleCategoryClick('')}
                                    className={`px-3.5 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer ${
                                        selectedCategory === ''
                                            ? 'bg-primary text-primary-foreground shadow-xs'
                                            : 'bg-card border border-border/80 text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    {t('store.all_categories')} ({stats.products_count})
                                </button>
                                {categories.map((cat) => (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        onClick={() => handleCategoryClick(cat.slug)}
                                        className={`px-3.5 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                                            selectedCategory === cat.slug
                                                ? 'bg-primary text-primary-foreground shadow-xs'
                                                : 'bg-card border border-border/80 text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        <span>{resolveBilingual(cat.name)}</span>
                                        {cat.products_count !== undefined && (
                                            <span className="text-[10px] opacity-75">
                                                ({cat.products_count})
                                            </span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        )}

                        {/* Products Grid */}
                        {products.data.length === 0 ? (
                            <div className="text-center py-20 bg-card border border-border/70 rounded-3xl p-8 max-w-xl mx-auto shadow-xs">
                                <div className="size-16 rounded-3xl bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto mb-4">
                                    <Package className="size-8" />
                                </div>
                                <h3 className="text-base font-bold text-foreground mb-1">
                                    {t('store.no_products')}
                                </h3>
                                <p className="text-xs text-muted-foreground max-w-sm mx-auto mb-4">
                                    {isRtl ? 'حاول مسح نص البحث أو اختيار قسم آخر.' : 'Try clearing your search query or choosing another category.'}
                                </p>
                                {(searchQuery || selectedCategory) && (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => {
                                            setSearchQuery('');
                                            setSelectedCategory('');
                                            router.get(`/stores/${store.slug}`);
                                        }}
                                        className="rounded-xl font-bold text-xs"
                                    >
                                        {isRtl ? 'إعادة تعيين الفلاتر' : 'Clear All Filters'}
                                    </Button>
                                )}
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                                {products.data.map((product) => {
                                    const productName = resolveBilingual(product.name, 'Product');
                                    const primaryImg =
                                        product.images?.find((img) => img.is_primary)?.image_path ||
                                        product.images?.[0]?.image_path ||
                                        product.thumbnail;

                                    return (
                                        <div
                                            key={product.id}
                                            className="group relative rounded-3xl border border-border/70 bg-card overflow-hidden shadow-xs hover:border-primary/50 hover:shadow-lg transition-all flex flex-col justify-between"
                                        >
                                            {/* Product Image Area */}
                                            <div className="relative aspect-square w-full bg-muted/20 overflow-hidden">
                                                <Link href={`/products/${product.slug}`} className="block w-full h-full">
                                                    {primaryImg ? (
                                                        <img
                                                            src={primaryImg}
                                                            alt={productName}
                                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                            onError={(e) => {
                                                                (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop';
                                                            }}
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-muted-foreground/40">
                                                            <Package className="size-12" />
                                                        </div>
                                                    )}
                                                </Link>

                                                {/* Wishlist Button */}
                                                <button
                                                    type="button"
                                                    onClick={() => toggleWishlist(product.id)}
                                                    className="absolute top-3 end-3 size-8 rounded-full bg-background/80 backdrop-blur-md border border-border/60 flex items-center justify-center text-muted-foreground hover:text-red-500 hover:scale-110 transition-all shadow-xs cursor-pointer z-10"
                                                    aria-label={t('nav.wishlist')}
                                                >
                                                    <Heart
                                                        className={`size-4 ${
                                                            isInWishlist(product.id)
                                                                ? 'fill-red-500 text-red-500'
                                                                : ''
                                                        }`}
                                                    />
                                                </button>

                                                {/* Sale Badge */}
                                                {product.compare_at_price && Number(product.compare_at_price) > Number(product.price) && (
                                                    <span className="absolute top-3 start-3 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-red-600 text-white shadow-xs">
                                                        {isRtl ? 'تخفيض' : 'Sale'}
                                                    </span>
                                                )}
                                            </div>

                                            {/* Product Info */}
                                            <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                                                <div>
                                                    {product.category && (
                                                        <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block mb-1">
                                                            {resolveBilingual(product.category.name)}
                                                        </span>
                                                    )}
                                                    <Link
                                                        href={`/products/${product.slug}`}
                                                        className="font-bold text-xs sm:text-sm text-foreground line-clamp-2 hover:text-primary transition-colors leading-snug"
                                                    >
                                                        {productName}
                                                    </Link>
                                                </div>

                                                <div className="space-y-2 pt-1">
                                                    {/* Rating */}
                                                    <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                                                        <Star className="size-3 fill-amber-400 text-amber-400" />
                                                        <span className="font-bold text-foreground">
                                                            {Number(product.rating_cache || 5).toFixed(1)}
                                                        </span>
                                                        <span>({product.reviews_count || 0})</span>
                                                    </div>

                                                    {/* Price & Add to Cart */}
                                                    <div className="flex items-center justify-between gap-2 pt-1">
                                                        <div>
                                                            <div className="font-black text-sm sm:text-base text-foreground">
                                                                {format(product.price)}
                                                            </div>
                                                            {product.compare_at_price && (
                                                                <span className="text-[11px] text-muted-foreground line-through">
                                                                    {format(product.compare_at_price)}
                                                                </span>
                                                            )}
                                                        </div>

                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            disabled={product.stock_quantity <= 0}
                                                            onClick={() => product.stock_quantity > 0 && addItem(product as any)}
                                                            className="size-8 sm:size-9 rounded-xl p-0 font-bold shrink-0 cursor-pointer"
                                                            title={product.stock_quantity <= 0 ? (isRtl ? 'نفد من المخزون' : 'Out of stock') : (isRtl ? 'أضف إلى السلة' : 'Add to cart')}
                                                            aria-label={isRtl ? 'أضف إلى السلة' : 'Add to cart'}
                                                        >
                                                            <ShoppingBag className="size-4" />
                                                        </Button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* Pagination */}
                        {products.last_page > 1 && (
                            <div className="p-4 border-t border-border/60 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
                                <span>
                                    {isRtl ? `الصفحة ${products.current_page} من ${products.last_page} (${products.total} منتج)` : `Page ${products.current_page} of ${products.last_page} (${products.total} products)`}
                                </span>
                                <PaginationBar links={products.links} className="pt-0" />
                            </div>
                        )}
                    </div>
                )}

                {/* ========================================================= */}
                {/* TAB 2: STORE REVIEWS & RATINGS                            */}
                {/* ========================================================= */}
                {activeTab === 'reviews' && (
                    <div className="space-y-8">
                        {/* Rating Breakdown Overview Card */}
                        <div className="bg-card border border-border/80 rounded-3xl p-6 sm:p-8 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                            {/* Big Score */}
                            <div className="md:col-span-4 text-center md:border-e border-border/70 md:pe-8 space-y-2">
                                <div className="text-5xl sm:text-6xl font-black text-foreground">
                                    {stats.avg_rating.toFixed(1)}
                                </div>
                                <div className="flex justify-center">
                                    {renderStars(stats.avg_rating, 'size-5')}
                                </div>
                                <p className="text-xs text-muted-foreground font-medium">
                                    {isRtl ? `بناءً على ${stats.reviews_count} تقييم موثق عبر المنتجات` : `Based on ${stats.reviews_count} verified reviews across products`}
                                </p>
                            </div>

                            {/* Bars */}
                            <div className="md:col-span-8 space-y-2.5">
                                <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground mb-3">
                                    {t('store.rating_breakdown')}
                                </h3>
                                {stats.rating_breakdown.map((b) => (
                                    <button
                                        key={b.stars}
                                        type="button"
                                        onClick={() => handleRatingFilter(selectedRating === String(b.stars) ? '' : String(b.stars))}
                                        className={`w-full flex items-center gap-3 text-xs p-1 rounded-lg transition-colors cursor-pointer ${
                                            selectedRating === String(b.stars) ? 'bg-primary/10 font-bold' : 'hover:bg-muted/40'
                                        }`}
                                    >
                                        <div className="flex items-center gap-1 w-14 shrink-0 font-bold">
                                            <span>{b.stars}</span>
                                            <Star className="size-3 fill-amber-400 text-amber-400" />
                                        </div>
                                        <div className="flex-1 h-3 rounded-full bg-muted overflow-hidden">
                                            <div
                                                className="h-full bg-amber-400 rounded-full transition-all"
                                                style={{ width: `${b.percentage}%` }}
                                            />
                                        </div>
                                        <div className="w-16 text-end text-muted-foreground shrink-0">
                                            <span>{b.count} ({b.percentage}%)</span>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Seller Reviews (Feature 14) */}
                        <div className="bg-card border border-border/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
                                <div>
                                    <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                                        <ShieldCheck className="size-5 text-primary" />
                                        <span>{isRtl ? 'تقييمات وتجربة البائع' : 'Seller Ratings & Experience'}</span>
                                    </h3>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                        {isRtl ? 'تقييمات العملاء لسرعة الشحن، جودة التغليف، والتواصل مع البائع.' : 'Customer ratings evaluating seller communication, shipping speed, and packaging.'}
                                    </p>
                                </div>
                            </div>

                            {/* Submit Seller Review Form */}
                            <form onSubmit={handleSubmitSellerReview} className="p-4 sm:p-5 rounded-2xl bg-muted/20 border border-border/60 space-y-4">
                                <h4 className="text-xs font-bold text-foreground">
                                    {auth?.user ? (isRtl ? 'تقييم وكتابة رأيك في هذا البائع' : 'Rate & Review This Seller') : (isRtl ? 'سجل الدخول لتقييم هذا البائع' : 'Sign in to rate this seller')}
                                </h4>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-muted-foreground">{isRtl ? 'التقييم:' : 'Rating:'}</span>
                                    <div className="flex items-center gap-1">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <button
                                                key={star}
                                                type="button"
                                                onClick={() => setSellerRating(star)}
                                                className="p-1 hover:scale-110 transition-transform cursor-pointer"
                                            >
                                                <Star
                                                    className={`size-5 ${
                                                        star <= sellerRating
                                                            ? 'fill-amber-400 text-amber-400'
                                                            : 'text-muted-foreground/30'
                                                    }`}
                                                />
                                            </button>
                                        ))}
                                    </div>
                                    <span className="text-xs font-bold text-amber-500 ms-1">
                                        {sellerRating} / 5 {isRtl ? 'نجوم' : 'Stars'}
                                    </span>
                                </div>

                                <Textarea
                                    value={sellerComment}
                                    onChange={(e) => setSellerComment(e.target.value)}
                                    placeholder={isRtl ? 'شارك تجربتك مع هذا التاجر (سرعة الإرسال، سرعة الرد، التغليف الموثوق)...' : 'Share your experience with this vendor (e.g. fast dispatch, responsive communication, authentic packaging)...'}
                                    rows={3}
                                    className="text-xs resize-none"
                                    disabled={!auth?.user}
                                />

                                <div className="flex justify-end">
                                    {auth?.user ? (
                                        <Button
                                            type="submit"
                                            size="sm"
                                            disabled={isSubmittingReview || !sellerComment.trim()}
                                            className="rounded-xl text-xs font-bold"
                                        >
                                            {isSubmittingReview ? (isRtl ? 'جاري الإرسال...' : 'Submitting...') : (isRtl ? 'إرسال تقييم البائع' : 'Submit Seller Review')}
                                        </Button>
                                    ) : (
                                        <Button asChild size="sm" variant="outline" className="rounded-xl text-xs font-bold">
                                            <Link href="/login">{isRtl ? 'تسجيل الدخول للتقييم' : 'Sign in to Review'}</Link>
                                        </Button>
                                    )}
                                </div>
                            </form>

                            {/* Seller Reviews List */}
                            {sellerReviews.length === 0 ? (
                                <p className="text-xs text-muted-foreground italic text-center py-4">
                                    {isRtl ? 'لا توجد تقييمات مخصصة للبائع حتى الآن. كن أول من يشارك تجربته!' : 'No seller-specific ratings yet. Be the first customer to leave feedback!'}
                                </p>
                            ) : (
                                <div className="space-y-4">
                                    {sellerReviews.map((sr) => (
                                        <div key={sr.id} className="p-4 rounded-2xl bg-muted/15 border border-border/50 space-y-2.5">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2.5">
                                                    <div className="size-7 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center">
                                                        {sr.user?.name?.charAt(0) || 'U'}
                                                    </div>
                                                    <div>
                                                        <span className="font-bold text-xs text-foreground block">
                                                            {sr.user?.name || 'Verified Buyer'}
                                                        </span>
                                                        <span className="text-[10px] text-muted-foreground">
                                                            {new Date(sr.created_at).toLocaleDateString([], {
                                                                year: 'numeric',
                                                                month: 'short',
                                                                day: 'numeric',
                                                            })}
                                                        </span>
                                                    </div>
                                                </div>
                                                {renderStars(sr.rating, 'size-3.5')}
                                            </div>

                                            {sr.comment && (
                                                <p className="text-xs text-foreground leading-relaxed ps-9">
                                                    {sr.comment}
                                                </p>
                                            )}

                                            {/* Vendor Reply */}
                                            {sr.vendor_reply && (
                                                <div className="ms-9 mt-2 p-3 rounded-xl bg-primary/5 border border-primary/20 space-y-1">
                                                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-primary">
                                                        <StoreIcon className="size-3" />
                                                        <span>{isRtl ? 'رد المتجر' : 'Merchant Response'}</span>
                                                    </div>
                                                    <p className="text-xs text-muted-foreground">
                                                        {sr.vendor_reply}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Product Reviews Heading */}
                        <div className="pt-4 border-t border-border/60">
                            <h3 className="text-base font-bold text-foreground mb-4">
                                {isRtl ? 'تقييمات المنتجات من هذا المتجر' : 'Product Reviews from this Store'}
                            </h3>
                        </div>

                        {/* Reviews Filter Active Pill */}
                        {selectedRating && (
                            <div className="flex items-center gap-2 text-xs">
                                <span className="text-muted-foreground">{isRtl ? 'عرض:' : 'Showing:'}</span>
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary font-bold border border-primary/20">
                                    <span>{selectedRating} {isRtl ? 'نجوم' : 'Star Reviews'}</span>
                                    <button
                                        type="button"
                                        onClick={() => handleRatingFilter('')}
                                        className="hover:text-foreground cursor-pointer"
                                    >
                                        <X className="size-3" />
                                    </button>
                                </span>
                            </div>
                        )}

                        {/* Reviews Feed */}
                        {reviews.data.length === 0 ? (
                            <div className="text-center py-16 bg-card border border-border/70 rounded-3xl p-6 max-w-md mx-auto shadow-xs">
                                <Star className="size-12 text-muted-foreground/40 mx-auto mb-3" />
                                <h3 className="font-bold text-sm text-foreground mb-1">
                                    {t('store.no_reviews')}
                                </h3>
                                <p className="text-xs text-muted-foreground">
                                    {isRtl ? 'عندما يكتب العملاء تقييمات للمنتجات المشتراة من هذا المتجر، ستظهر هنا.' : 'When customers review products bought from this store, their feedback will appear here.'}
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {reviews.data.map((rev) => (
                                    <div
                                        key={rev.id}
                                        className="bg-card border border-border/80 rounded-3xl p-5 sm:p-6 shadow-2xs space-y-3"
                                    >
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                            <div className="flex items-center gap-3">
                                                <div className="size-9 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                                                    {rev.user?.name?.charAt(0) || 'U'}
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-bold text-xs text-foreground">
                                                            {rev.user?.name || (isRtl ? 'عميل' : 'Customer')}
                                                        </span>
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.2 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                                            <Check className="size-2.5" />
                                                            <span>{t('store.verified_purchase')}</span>
                                                        </span>
                                                    </div>
                                                    <span className="text-[10px] text-muted-foreground">
                                                        {new Date(rev.created_at).toLocaleDateString([], {
                                                            year: 'numeric',
                                                            month: 'short',
                                                            day: 'numeric',
                                                        })}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Star Rating */}
                                            {renderStars(rev.rating)}
                                        </div>

                                        {/* Product Context */}
                                        {rev.product && (
                                            <div className="p-2.5 rounded-xl bg-muted/30 border border-border/50 flex items-center gap-3 text-xs">
                                                <span className="text-[11px] text-muted-foreground shrink-0">
                                                    {isRtl ? 'المنتج:' : 'Product:'}
                                                </span>
                                                <Link
                                                    href={`/products/${rev.product.slug}`}
                                                    className="font-bold text-foreground hover:text-primary transition-colors truncate inline-flex items-center gap-1"
                                                >
                                                    <span>{resolveBilingual(rev.product.name)}</span>
                                                    <ExternalLink className="size-3 text-muted-foreground shrink-0" />
                                                </Link>
                                            </div>
                                        )}

                                        {/* Comment */}
                                        <p className="text-xs sm:text-sm text-foreground leading-relaxed whitespace-pre-line">
                                            {rev.comment}
                                        </p>
                                    </div>
                                ))}

                                {/* Reviews Pagination */}
                                {reviews.last_page > 1 && (
                                    <div className="p-4 border-t border-border/60 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
                                        <span>
                                            {isRtl ? `الصفحة ${reviews.current_page} من ${reviews.last_page} (${reviews.total} تقييم)` : `Page ${reviews.current_page} of ${reviews.last_page} (${reviews.total} reviews)`}
                                        </span>
                                        <PaginationBar links={reviews.links} className="pt-0" />
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* ========================================================= */}
                {/* TAB 3: ABOUT STORE & CONTACT INFORMATION                  */}
                {/* ========================================================= */}
                {activeTab === 'about' && (
                    <div className="max-w-3xl mx-auto space-y-6">
                        <div className="bg-card border border-border/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-5">
                            <h2 className="text-xl font-bold text-foreground">
                                {t('store.about_store')}: {storeName}
                            </h2>

                            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                                {storeDesc}
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border/60 text-xs">
                                {store.email && (
                                    <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-muted/30 border border-border/50">
                                        <Mail className="size-4 text-primary shrink-0" />
                                        <div className="min-w-0">
                                            <span className="text-[11px] text-muted-foreground block">{isRtl ? 'البريد الإلكتروني للدعم' : 'Email Support'}</span>
                                            <span className="font-mono text-foreground truncate block">{store.email}</span>
                                        </div>
                                    </div>
                                )}

                                {store.phone && (
                                    <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-muted/30 border border-border/50">
                                        <Phone className="size-4 text-primary shrink-0" />
                                        <div className="min-w-0">
                                            <span className="text-[11px] text-muted-foreground block">{isRtl ? 'الهاتف' : 'Phone'}</span>
                                            <span className="font-mono text-foreground truncate block">{store.phone}</span>
                                        </div>
                                    </div>
                                )}

                                {store.address && (
                                    <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-muted/30 border border-border/50 sm:col-span-2">
                                        <MapPin className="size-4 text-primary shrink-0" />
                                        <div className="min-w-0">
                                            <span className="text-[11px] text-muted-foreground block">{isRtl ? 'عنوان العمل المسجل' : 'Registered Business Address'}</span>
                                            <span className="text-foreground truncate block">{store.address}</span>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Trust Guarantees */}
                            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs space-y-2">
                                <div className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-400">
                                    <ShieldCheck className="size-4" />
                                    <span>{isRtl ? 'حماية المشتري عبر الضمان المالي للمنصة' : 'Platform Escrow Buyer Protection'}</span>
                                </div>
                                <p className="text-emerald-600 dark:text-emerald-300 leading-relaxed text-[11px]">
                                    {isRtl ? 'الطلبات المشتراة من هذا التاجر محمية بنظام الضمان المالي لـ MV-Store. تظل أموالك آمنة حتى استلام مشترياتك وفحصها، مع ضمان الاسترجاع وحل النزاعات بدعم خدمة العملاء.' : 'Orders placed through this merchant are protected by MV-Store Escrow. Payments are held safely until you receive and inspect your items. Return guarantees and dispute resolution are backed by platform customer support.'}
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Direct Message Merchant Modal (Feature 11) */}
            <Dialog open={chatModalOpen} onOpenChange={setChatModalOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-base font-bold">
                            <MessageSquare className="size-4 text-primary" />
                            <span>{isRtl ? `مراسلة ${storeName}` : `Message ${storeName}`}</span>
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            {isRtl ? 'أرسل استفساراً مباشراً إلى التاجر المعتمد، وسيصلك الرد في صندوق الرسائل الخاص بك.' : 'Send a direct inquiry to the verified merchant. They will reply directly to your customer inbox.'}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSendMessage} className="space-y-4 py-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="store-chat-message" className="text-xs font-semibold">
                                {isRtl ? 'رسالتك' : 'Your Message'}
                            </Label>
                            <Textarea
                                id="store-chat-message"
                                value={chatMessage}
                                onChange={(e) => setChatMessage(e.target.value)}
                                placeholder={isRtl ? 'استفسر عن الشحن، توفر المنتجات، الخصومات للكميات، أو المساعدة في الطلب...' : 'Ask about shipping, product availability, bulk discounts, or order support...'}
                                rows={4}
                                className="text-xs resize-none"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <ChatAttachmentInput
                                files={chatFiles}
                                onFilesChanged={setChatFiles}
                                disabled={isSendingChat}
                            />

                            <input
                                type="file"
                                ref={chatFileInputRef}
                                onChange={(e) => {
                                    if (e.target.files) {
                                        const arr = Array.from(e.target.files);
                                        setChatFiles((prev) => [...prev, ...arr]);
                                    }
                                    e.target.value = '';
                                }}
                                multiple
                                className="hidden"
                                accept="image/*,.pdf,.doc,.docx,.txt,.zip"
                            />

                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => chatFileInputRef.current?.click()}
                                disabled={isSendingChat}
                                className="w-full text-xs gap-1.5 border-dashed"
                            >
                                <Paperclip className="size-3.5" />
                                <span>{isRtl ? 'إرفاق صور أو وسائط أو مستندات' : 'Attach Photos, Media or Documents'}</span>
                            </Button>
                        </div>

                        <DialogFooter className="gap-2 sm:gap-0">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setChatModalOpen(false)}
                                disabled={isSendingChat}
                                className="text-xs"
                            >
                                {isRtl ? 'إلغاء' : 'Cancel'}
                            </Button>
                            <Button
                                type="submit"
                                size="sm"
                                disabled={isSendingChat || (!chatMessage.trim() && chatFiles.length === 0)}
                                className="text-xs font-bold gap-1.5"
                            >
                                {isSendingChat ? (isRtl ? 'جاري الإرسال...' : 'Sending...') : (isRtl ? 'إرسال الرسالة' : 'Send Message')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </StorefrontLayout>
    );
}
