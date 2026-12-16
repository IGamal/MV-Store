import React, { useState, useMemo } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import StoreSearchBar from '@/components/store-search-bar';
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
    Star,
    Filter,
    X,
    ChevronRight,
    ChevronLeft,
    Check,
    ArrowUpDown,
    RotateCcw,
    Package,
    FolderTree,
    Tag,
    Laptop,
    Headphones,
    Smartphone,
    Watch,
    Tv,
    Camera,
    Gamepad2,
    Shirt,
    Home,
    Layers,
    Sparkles,
} from 'lucide-react';

interface CategoryItem {
    id: number;
    name: Record<string, string>;
    slug: string;
    icon?: string | null;
    products_count?: number;
}

interface BrandItem {
    id: number;
    name: Record<string, string>;
    slug: string;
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
        is_verified?: boolean;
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
    is_sponsored?: boolean;
    ad_campaign_id?: number;
}

interface PaginatedProducts {
    data: ProductItem[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    links: Array<{
        url: string | null;
        label: string;
        active: boolean;
    }>;
}

interface SearchProps {
    products: PaginatedProducts;
    sponsoredProducts?: ProductItem[];
    categories: CategoryItem[];
    brands: BrandItem[];
    filters: {
        q?: string;
        category?: string;
        brand?: string;
        min_price?: string | number;
        max_price?: string | number;
        sort?: string;
        direction?: string;
    };
    activeCategory?: CategoryItem | null;
    activeBrand?: BrandItem | null;
}

export default function SearchPage({
    products,
    sponsoredProducts = [],
    categories = [],
    brands = [],
    filters = {},
    activeCategory = null,
    activeBrand = null,
}: SearchProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format, currency } = useCurrency();
    const { addItem, toggleCart } = useCart();
    const { isInWishlist, toggleWishlist } = useWishlist();

    const ArrowIcon = isRtl ? ChevronLeft : ChevronRight;

    // Helper for category icons
    const getCategoryIconComponent = (slug: string, iconName?: string | null) => {
        const s = (iconName || slug || '').toLowerCase();
        if (s.includes('audio') || s.includes('headphone') || s.includes('sound')) return Headphones;
        if (s.includes('laptop') || s.includes('computer') || s.includes('pc')) return Laptop;
        if (s.includes('phone') || s.includes('mobile')) return Smartphone;
        if (s.includes('watch') || s.includes('wearable')) return Watch;
        if (s.includes('camera') || s.includes('photo')) return Camera;
        if (s.includes('game') || s.includes('gaming')) return Gamepad2;
        if (s.includes('tv') || s.includes('screen') || s.includes('display')) return Tv;
        if (s.includes('cloth') || s.includes('fashion') || s.includes('wear')) return Shirt;
        if (s.includes('home') || s.includes('house')) return Home;
        return FolderTree;
    };

    // Filter states
    const [minPriceInput, setMinPriceInput] = useState(filters.min_price?.toString() || '');
    const [maxPriceInput, setMaxPriceInput] = useState(filters.max_price?.toString() || '');
    const [showMobileFilters, setShowMobileFilters] = useState(false);
    const [addedToast, setAddedToast] = useState<number | null>(null);

    const updateFilter = (newFilters: Record<string, any>) => {
        const queryParams: Record<string, any> = {
            ...filters,
            ...newFilters,
        };

        // Remove empty keys
        Object.keys(queryParams).forEach((k) => {
            if (queryParams[k] === '' || queryParams[k] === null || queryParams[k] === undefined) {
                delete queryParams[k];
            }
        });

        // Determine destination route
        let path = '/search';
        if (queryParams.category && !queryParams.brand) {
            path = `/categories/${queryParams.category}`;
            delete queryParams.category;
        } else if (queryParams.brand && !queryParams.category) {
            path = `/brands/${queryParams.brand}`;
            delete queryParams.brand;
        }

        router.get(path, queryParams, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    // Calculate current sort direction
    const currentDirection: 'asc' | 'desc' = useMemo(() => {
        if (filters.direction === 'asc' || filters.direction === 'desc') {
            return filters.direction;
        }
        if (
            filters.sort === 'price_asc' ||
            filters.sort === 'rating_asc' ||
            filters.sort === 'oldest' ||
            filters.sort === 'name_asc'
        ) {
            return 'asc';
        }
        return 'desc';
    }, [filters.direction, filters.sort]);

    // Toggle sort direction between ASC and DESC
    const toggleSortDirection = () => {
        const nextDirection = currentDirection === 'asc' ? 'desc' : 'asc';
        const currentSort = filters.sort || 'relevance';

        let nextSort = currentSort;
        if (currentSort === 'price_asc' && nextDirection === 'desc') {
            nextSort = 'price_desc';
        } else if (currentSort === 'price_desc' && nextDirection === 'asc') {
            nextSort = 'price_asc';
        } else if (currentSort === 'newest' && nextDirection === 'asc') {
            nextSort = 'oldest';
        } else if (currentSort === 'oldest' && nextDirection === 'desc') {
            nextSort = 'newest';
        } else if (currentSort === 'rating' && nextDirection === 'asc') {
            nextSort = 'rating_asc';
        } else if (currentSort === 'rating_asc' && nextDirection === 'desc') {
            nextSort = 'rating';
        } else if (currentSort === 'name_asc' && nextDirection === 'desc') {
            nextSort = 'name_desc';
        } else if (currentSort === 'name_desc' && nextDirection === 'asc') {
            nextSort = 'name_asc';
        }

        updateFilter({
            sort: nextSort,
            direction: nextDirection,
        });
    };

    const handleSortChange = (newSort: string) => {
        let newDir = currentDirection;
        if (newSort === 'price_asc' || newSort === 'oldest' || newSort === 'rating_asc' || newSort === 'name_asc') {
            newDir = 'asc';
        } else if (newSort === 'price_desc' || newSort === 'newest' || newSort === 'rating' || newSort === 'name_desc') {
            newDir = 'desc';
        }
        updateFilter({
            sort: newSort,
            direction: newDir,
        });
    };

    const handlePriceApply = (e: React.FormEvent) => {
        e.preventDefault();
        updateFilter({
            min_price: minPriceInput.trim(),
            max_price: maxPriceInput.trim(),
        });
    };

    const handleClearAll = () => {
        setMinPriceInput('');
        setMaxPriceInput('');
        router.get('/search');
    };

    const hasActiveFilters = Boolean(
        filters.q ||
        filters.category ||
        filters.brand ||
        filters.min_price ||
        filters.max_price ||
        (filters.sort && filters.sort !== 'relevance')
    );

    const handleQuickAdd = (p: ProductItem) => {
        if (p.stock_quantity <= 0) return;

        const price = Number(p.price);
        const compare = p.compare_at_price ? Number(p.compare_at_price) : null;
        const imgUrl =
            p.thumbnail ||
            p.images?.find((img) => img.is_primary)?.image_path ||
            p.images?.[0]?.image_path;

        addItem(
            {
                id: p.id,
                slug: p.slug,
                name: p.name,
                price: price,
                compare_at_price: compare,
                thumbnail: imgUrl,
                store: p.store,
            },
            1
        );

        setAddedToast(p.id);
        setTimeout(() => setAddedToast(null), 2000);
    };

    const activeCategoryName = activeCategory
        ? resolveBilingual(activeCategory.name, activeCategory.slug)
        : null;
    const activeBrandName = activeBrand
        ? resolveBilingual(activeBrand.name, activeBrand.slug)
        : null;

    const pageTitle = activeCategoryName
        ? filters.q
            ? `"${filters.q}" in ${activeCategoryName} | MV-Store`
            : `${activeCategoryName} - ${t('search.filter_categories', 'Categories')} | MV-Store`
        : activeBrandName
        ? filters.q
            ? `"${filters.q}" by ${activeBrandName} | MV-Store`
            : `${activeBrandName} - ${t('search.filter_brands', 'Brands')} | MV-Store`
        : filters.q
        ? `${t('search.results_for', 'Results for')} "${filters.q}" | MV-Store`
        : `${t('search.all_products', 'All Products')} | MV-Store`;

    return (
        <StorefrontLayout initialSearchQuery={filters.q || ''}>
            <Head title={pageTitle} />

            {/* Breadcrumb Navigation */}
            <nav className="bg-muted/30 border-b border-border/60 py-3 text-xs">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center gap-2 text-muted-foreground overflow-x-auto whitespace-nowrap">
                    <Link href="/" className="hover:text-foreground transition-colors font-medium">
                        {t('nav.home', 'Home')}
                    </Link>
                    <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />

                    {activeCategory ? (
                        <>
                            <Link href="/search" className="hover:text-foreground transition-colors font-medium">
                                {t('search.filter_categories', 'Categories')}
                            </Link>
                            <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                            <span className={filters.q ? 'font-medium' : 'text-foreground font-semibold'}>
                                {activeCategoryName}
                            </span>
                            {filters.q && (
                                <>
                                    <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                                    <span className="text-foreground font-semibold">"{filters.q}"</span>
                                </>
                            )}
                        </>
                    ) : activeBrand ? (
                        <>
                            <Link href="/search" className="hover:text-foreground transition-colors font-medium">
                                {t('search.filter_brands', 'Brands')}
                            </Link>
                            <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                            <span className={filters.q ? 'font-medium' : 'text-foreground font-semibold'}>
                                {activeBrandName}
                            </span>
                            {filters.q && (
                                <>
                                    <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                                    <span className="text-foreground font-semibold">"{filters.q}"</span>
                                </>
                            )}
                        </>
                    ) : (
                        <span className="text-foreground font-semibold">
                            {filters.q
                                ? `${t('search.results_for', 'Results for')} "${filters.q}"`
                                : t('search.all_products', 'All Products')}
                        </span>
                    )}
                </div>
            </nav>

            <main className="flex-1 py-8 sm:py-12 bg-background">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    {/* Header: Title, Search Bar & Sort Dropdown */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-border/70 mb-8">
                        <div>
                            {activeCategory ? (
                                <div className="flex items-center gap-3.5">
                                    <div className="size-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 shadow-2xs">
                                        {React.createElement(
                                            getCategoryIconComponent(activeCategory.slug, activeCategory.icon),
                                            { className: 'size-6' }
                                        )}
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2 mb-0.5">
                                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary">
                                                {t('search.filter_categories', 'Category')}
                                            </span>
                                            {filters.q && (
                                                <span className="text-xs text-muted-foreground">
                                                    {isRtl ? 'تطابق' : 'matching'} <span className="text-primary font-semibold">"{filters.q}"</span>
                                                </span>
                                            )}
                                        </div>
                                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                                            {activeCategoryName}
                                        </h1>
                                        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                                            {products.total} {t('search.found_products', 'products available')}
                                        </p>
                                    </div>
                                </div>
                            ) : activeBrand ? (
                                <div className="flex items-center gap-3.5">
                                    <div className="size-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-black text-lg shrink-0 shadow-2xs">
                                        {(activeBrandName || 'B').charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2 mb-0.5">
                                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary">
                                                {t('search.filter_brands', 'Brand')}
                                            </span>
                                            {filters.q && (
                                                <span className="text-xs text-muted-foreground">
                                                    {isRtl ? 'تطابق' : 'matching'} <span className="text-primary font-semibold">"{filters.q}"</span>
                                                </span>
                                            )}
                                        </div>
                                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                                            {activeBrandName}
                                        </h1>
                                        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                                            {products.total} {t('search.found_products', 'products available')}
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <div>
                                    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2.5">
                                        <Search className="size-6 text-primary shrink-0" />
                                        <span>
                                            {filters.q ? (
                                                <>
                                                    {t('search.results_for', 'Results for')}{' '}
                                                    <span className="text-primary">"{filters.q}"</span>
                                                </>
                                            ) : (
                                                t('search.all_products', 'All Products')
                                            )}
                                        </span>
                                    </h1>
                                    <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                                        {products.total} {t('search.found_products', 'products available')}
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Search Bar on Results Page & Sort Dropdown */}
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                            <div className="w-full sm:w-72">
                                <StoreSearchBar
                                    initialQuery={filters.q || ''}
                                    placeholder={
                                        activeCategory
                                            ? (isRtl ? `ابحث في ${activeCategoryName}...` : `Search in ${activeCategoryName}...`)
                                            : activeBrand
                                            ? (isRtl ? `ابحث في ${activeBrandName}...` : `Search in ${activeBrandName}...`)
                                            : t('store.search_placeholder', 'Search products...')
                                    }
                                    size="sm"
                                    onSearchSubmitted={(q) => updateFilter({ q })}
                                />
                            </div>

                            {/* Sort Selector with Direction Toggle Button */}
                            <div className="flex items-center gap-1.5">
                                <select
                                    value={filters.sort || 'relevance'}
                                    onChange={(e) => handleSortChange(e.target.value)}
                                    className="h-9 px-3 rounded-xl border border-border/80 bg-card text-foreground text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer shadow-2xs"
                                    aria-label={isRtl ? 'ترتيب المنتجات' : 'Sort products'}
                                >
                                    <option value="relevance">{t('search.sort_relevance', 'Relevance')}</option>
                                    <option value="price_asc">{t('search.sort_price_low', 'Price: Low to High')}</option>
                                    <option value="price_desc">{t('search.sort_price_high', 'Price: High to Low')}</option>
                                    <option value="rating">{t('search.sort_rating', 'Top Rated')}</option>
                                    <option value="rating_asc">{t('search.sort_rating_low', 'Lowest Rated')}</option>
                                    <option value="newest">{t('search.sort_newest', 'Newest Arrivals')}</option>
                                    <option value="oldest">{t('search.sort_oldest', 'Oldest First')}</option>
                                </select>

                                {/* Direction Toggle Button */}
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={toggleSortDirection}
                                    title={
                                        currentDirection === 'asc'
                                            ? t('search.sort_direction_desc', 'Sort Descending')
                                            : t('search.sort_direction_asc', 'Sort Ascending')
                                    }
                                    aria-label={
                                        currentDirection === 'asc'
                                            ? t('search.sort_direction_desc', 'Switch to descending sort')
                                            : t('search.sort_direction_asc', 'Switch to ascending sort')
                                    }
                                    className={`h-9 px-2.5 rounded-xl border border-border/80 bg-card text-foreground hover:bg-muted hover:text-primary transition-all shadow-2xs gap-1.5 cursor-pointer ${
                                        currentDirection === 'asc' ? 'text-primary border-primary/40 bg-primary/5' : ''
                                    }`}
                                >
                                    <ArrowUpDown
                                        className={`size-4 transition-transform duration-200 ${
                                            currentDirection === 'asc' ? 'text-primary rotate-180' : 'text-muted-foreground'
                                        }`}
                                    />
                                    <span className="text-[11px] font-bold uppercase tracking-wider">
                                        {currentDirection === 'asc'
                                            ? (isRtl ? 'تصاعدي' : 'ASC')
                                            : (isRtl ? 'تنازلي' : 'DESC')}
                                    </span>
                                </Button>

                                {/* Mobile Filter Toggle */}
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setShowMobileFilters(!showMobileFilters)}
                                    className="lg:hidden h-9 px-3 rounded-xl gap-1.5 text-xs font-semibold"
                                >
                                    <Filter className="size-3.5" />
                                    <span>{t('search.filter_categories', 'Filters')}</span>
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* Active Filters Pill Bar */}
                    {hasActiveFilters && (
                        <div className="flex flex-wrap items-center gap-2 mb-6 p-3 rounded-2xl bg-muted/40 border border-border/60 text-xs">
                            <span className="font-semibold text-muted-foreground me-1">{isRtl ? 'عوامل التصفية النشطة:' : 'Active filters:'}</span>

                            {filters.q && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary font-medium">
                                    <span>{isRtl ? `البحث: "${filters.q}"` : `Query: "${filters.q}"`}</span>
                                    <button
                                        type="button"
                                        onClick={() => updateFilter({ q: '' })}
                                        className="hover:text-primary-foreground hover:bg-primary rounded-full p-0.5"
                                    >
                                        <X className="size-3" />
                                    </button>
                                </span>
                            )}

                            {filters.category && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-card border border-border/80 text-foreground font-medium">
                                    <span>
                                        {isRtl ? 'الفئة:' : 'Category:'} {resolveBilingual(categories.find((c) => c.slug === filters.category)?.name || activeCategory?.name, filters.category)}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => updateFilter({ category: '' })}
                                        className="hover:text-red-500 rounded-full p-0.5"
                                    >
                                        <X className="size-3" />
                                    </button>
                                </span>
                            )}

                            {filters.brand && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-card border border-border/80 text-foreground font-medium">
                                    <span>
                                        {isRtl ? 'العلامة:' : 'Brand:'} {resolveBilingual(brands.find((b) => b.slug === filters.brand)?.name || activeBrand?.name, filters.brand)}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => updateFilter({ brand: '' })}
                                        className="hover:text-red-500 rounded-full p-0.5"
                                    >
                                        <X className="size-3" />
                                    </button>
                                </span>
                            )}

                            {(filters.min_price || filters.max_price) && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-card border border-border/80 text-foreground font-medium">
                                    <span>
                                        {isRtl ? 'السعر:' : 'Price:'} {format(Number(filters.min_price || 0))} - {filters.max_price ? format(Number(filters.max_price)) : '∞'}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMinPriceInput('');
                                            setMaxPriceInput('');
                                            updateFilter({ min_price: '', max_price: '' });
                                        }}
                                        className="hover:text-red-500 rounded-full p-0.5"
                                    >
                                        <X className="size-3" />
                                    </button>
                                </span>
                            )}

                            {filters.sort && filters.sort !== 'relevance' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-card border border-border/80 text-foreground font-medium capitalize">
                                    <span>
                                        {isRtl ? 'الترتيب:' : 'Sort:'} {filters.sort.replace(/_/g, ' ')} ({currentDirection.toUpperCase()})
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => updateFilter({ sort: 'relevance', direction: 'desc' })}
                                        className="hover:text-red-500 rounded-full p-0.5"
                                    >
                                        <X className="size-3" />
                                    </button>
                                </span>
                            )}

                            <button
                                type="button"
                                onClick={handleClearAll}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline ms-auto cursor-pointer"
                            >
                                <RotateCcw className="size-3" />
                                <span>{t('search.reset_filters', 'Reset All')}</span>
                            </button>
                        </div>
                    )}

                    {/* Main Layout: Sidebar Filters + Products Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                        {/* Sidebar Filters (Desktop & Mobile Drawer) */}
                        <aside
                            className={`lg:block ${
                                showMobileFilters
                                    ? 'fixed inset-0 z-50 bg-background/95 p-6 overflow-y-auto'
                                    : 'hidden'
                            } lg:static lg:bg-transparent lg:p-0 space-y-6`}
                        >
                            {showMobileFilters && (
                                <div className="sticky top-0 z-10 flex items-center justify-between pb-3 pt-1 bg-background/95 backdrop-blur-xs border-b border-border/60 lg:hidden mb-4">
                                    <h2 className="font-bold text-base text-foreground">
                                        {t('search.filter_categories', 'Filters')}
                                    </h2>
                                    <div className="flex items-center gap-2">
                                        {hasActiveFilters && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={handleClearAll}
                                                className="text-xs text-primary h-8 px-2"
                                            >
                                                {t('search.reset_filters', 'Reset')}
                                            </Button>
                                        )}
                                        <Button
                                            size="sm"
                                            onClick={() => setShowMobileFilters(false)}
                                            className="h-8 px-3 rounded-full text-xs font-semibold"
                                        >
                                            {isRtl ? `عرض (${products.total})` : `Show (${products.total})`}
                                        </Button>
                                    </div>
                                </div>
                            )}

                            {/* Categories Filter Card */}
                            <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-xs">
                                <h3 className="font-bold text-xs uppercase tracking-wider text-foreground mb-3 flex items-center justify-between">
                                    <span>{t('search.filter_categories', 'Categories')}</span>
                                    {filters.category && (
                                        <button
                                            type="button"
                                            onClick={() => updateFilter({ category: '' })}
                                            className="text-[11px] font-semibold text-primary hover:underline lowercase"
                                        >
                                            {isRtl ? 'مسح' : 'clear'}
                                        </button>
                                    )}
                                </h3>
                                <div className="space-y-1 max-h-60 overflow-y-auto pe-1">
                                    <button
                                        type="button"
                                        onClick={() => updateFilter({ category: '' })}
                                        className={`w-full text-start px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center justify-between ${
                                            !filters.category
                                                ? 'bg-primary text-primary-foreground font-semibold'
                                                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                        }`}
                                    >
                                        <span>{t('search.all_categories', 'All Categories')}</span>
                                        <span className="text-[11px] opacity-80">{products.total}</span>
                                    </button>
                                    {categories.map((c) => {
                                        const isSelected = filters.category === c.slug;
                                        return (
                                            <button
                                                key={c.id}
                                                type="button"
                                                onClick={() => updateFilter({ category: c.slug })}
                                                className={`w-full text-start px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center justify-between ${
                                                    isSelected
                                                        ? 'bg-primary text-primary-foreground font-semibold'
                                                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                                }`}
                                            >
                                                <span className="truncate">{resolveBilingual(c.name)}</span>
                                                {c.products_count !== undefined && (
                                                    <span className="text-[11px] opacity-80 ms-1 shrink-0">
                                                        {c.products_count}
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Brands Filter Card */}
                            {brands.length > 0 && (
                                <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-xs">
                                    <h3 className="font-bold text-xs uppercase tracking-wider text-foreground mb-3 flex items-center justify-between">
                                        <span>{t('search.filter_brands', 'Brands')}</span>
                                        {filters.brand && (
                                            <button
                                                type="button"
                                                onClick={() => updateFilter({ brand: '' })}
                                                className="text-[11px] font-semibold text-primary hover:underline lowercase"
                                            >
                                                {isRtl ? 'مسح' : 'clear'}
                                            </button>
                                        )}
                                    </h3>
                                    <div className="space-y-1 max-h-52 overflow-y-auto pe-1">
                                        <button
                                            type="button"
                                            onClick={() => updateFilter({ brand: '' })}
                                            className={`w-full text-start px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center justify-between ${
                                                !filters.brand
                                                    ? 'bg-primary text-primary-foreground font-semibold'
                                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                            }`}
                                        >
                                            <span>{t('search.all_brands', 'All Brands')}</span>
                                            <span className="text-[11px] opacity-80">{products.total}</span>
                                        </button>
                                        {brands.map((b) => {
                                            const isSelected = filters.brand === b.slug;
                                            return (
                                                <button
                                                    key={b.id}
                                                    type="button"
                                                    onClick={() => updateFilter({ brand: b.slug })}
                                                    className={`w-full text-start px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center justify-between ${
                                                        isSelected
                                                            ? 'bg-primary text-primary-foreground font-semibold'
                                                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                                    }`}
                                                >
                                                    <span className="truncate">{resolveBilingual(b.name)}</span>
                                                    {b.products_count !== undefined && (
                                                        <span className="text-[11px] opacity-80 ms-1 shrink-0">
                                                            {b.products_count}
                                                        </span>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Price Range Filter Card */}
                            <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-xs">
                                <h3 className="font-bold text-xs uppercase tracking-wider text-foreground mb-3">
                                    {t('search.filter_price', 'Price Range')}
                                </h3>
                                <form onSubmit={handlePriceApply} className="space-y-3">
                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <label className="text-[10px] text-muted-foreground font-medium block mb-1">
                                                {t('search.min_price', `Min (${currency})`)}
                                            </label>
                                            <Input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={minPriceInput}
                                                onChange={(e) => setMinPriceInput(e.target.value)}
                                                placeholder="0"
                                                className="h-8 text-xs rounded-xl bg-muted/40"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] text-muted-foreground font-medium block mb-1">
                                                {t('search.max_price', `Max (${currency})`)}
                                            </label>
                                            <Input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={maxPriceInput}
                                                onChange={(e) => setMaxPriceInput(e.target.value)}
                                                placeholder="500"
                                                className="h-8 text-xs rounded-xl bg-muted/40"
                                            />
                                        </div>
                                    </div>
                                    <Button
                                        type="submit"
                                        size="sm"
                                        className="w-full h-8 text-xs font-semibold rounded-xl"
                                    >
                                        {t('search.apply', 'Apply')}
                                    </Button>
                                </form>
                            </div>

                            {showMobileFilters && (
                                <div className="sticky bottom-0 pt-3 pb-2 bg-background/95 backdrop-blur-xs border-t border-border/60 lg:hidden">
                                    <Button
                                        size="sm"
                                        onClick={() => setShowMobileFilters(false)}
                                        className="w-full rounded-full font-bold text-xs h-10"
                                    >
                                        {isRtl ? `عرض النتائج (${products.total})` : `View Results (${products.total})`}
                                    </Button>
                                </div>
                            )}
                        </aside>

                        {/* Products Grid */}
                        <div className="lg:col-span-3">
                            {/* Promoted / Sponsored Products Showcase */}
                            {sponsoredProducts && sponsoredProducts.length > 0 && (
                                <div className="mb-6 p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-amber-500/10 via-primary/5 to-transparent border border-amber-500/20">
                                    <div className="flex items-center gap-2 mb-3">
                                        <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 bg-amber-500/15 px-2.5 py-0.5 rounded-full border border-amber-500/30">
                                            <Sparkles className="size-3 text-amber-500" />
                                            <span>{isRtl ? 'إعلان ممول' : 'Sponsored'}</span>
                                        </span>
                                        <span className="text-xs text-muted-foreground">{isRtl ? 'منتجات مروّجة من تجار السوق الموثوقين' : 'Promoted by verified marketplace merchants'}</span>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                                        {sponsoredProducts.map((sp) => {
                                            const spPrice = Number(sp.price);
                                            const spImg = sp.thumbnail || sp.images?.find((i) => i.is_primary)?.image_path || sp.images?.[0]?.image_path || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop';
                                            const spLink = sp.ad_campaign_id ? `/ads/click/${sp.ad_campaign_id}` : `/products/${sp.slug}`;
                                            return (
                                                <Link
                                                    key={sp.id}
                                                    href={spLink}
                                                    className="group flex gap-3 p-3 rounded-2xl bg-card border border-border/70 hover:border-amber-500/40 hover:shadow-xs transition-all"
                                                >
                                                    <img
                                                        src={spImg}
                                                        alt=""
                                                        className="size-16 rounded-xl object-cover shrink-0 border"
                                                        onError={(e) => {
                                                            (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop';
                                                        }}
                                                    />
                                                    <div className="flex-1 min-w-0">
                                                        <div className="text-xs font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                                                            {resolveBilingual(sp.name)}
                                                        </div>
                                                        <div className="text-[11px] text-muted-foreground truncate mt-0.5">
                                                            {resolveBilingual(sp.store?.name, 'Store')}
                                                        </div>
                                                        <div className="font-bold text-sm text-foreground mt-1">
                                                            {format(spPrice)}
                                                        </div>
                                                    </div>
                                                </Link>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                            {products.data.length === 0 ? (
                                <div className="rounded-3xl border border-border/70 bg-card p-12 text-center max-w-md mx-auto my-12 shadow-xs">
                                    <div className="size-16 rounded-full bg-muted/80 flex items-center justify-center text-muted-foreground mx-auto mb-4">
                                        <Search className="size-7" />
                                    </div>
                                    <h3 className="font-bold text-lg text-foreground mb-2">
                                        {t('search.no_results_title', 'No products found')}
                                    </h3>
                                    <p className="text-xs text-muted-foreground mb-6 leading-relaxed">
                                        {t(
                                            'search.no_results_sub',
                                            'Try adjusting your search terms or clearing applied filters.'
                                        )}
                                    </p>
                                    <div className="flex flex-col sm:flex-row items-center justify-center gap-2">
                                        <Button
                                            size="sm"
                                            onClick={handleClearAll}
                                            className="w-full sm:w-auto text-xs font-semibold rounded-full"
                                        >
                                            {t('search.reset_filters', 'Reset Filters')}
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            asChild
                                            className="w-full sm:w-auto text-xs font-semibold rounded-full"
                                        >
                                            <Link href="/">{t('nav.home', 'Back to Home')}</Link>
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                                        {products.data.map((p) => {
                                            const price = Number(p.price);
                                            const compare = p.compare_at_price ? Number(p.compare_at_price) : 0;
                                            const discountPercent =
                                                compare > price ? Math.round(((compare - price) / compare) * 100) : 0;
                                            const imgUrl =
                                                p.thumbnail ||
                                                p.images?.find((img) => img.is_primary)?.image_path ||
                                                p.images?.[0]?.image_path ||
                                                'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop';
                                            const title = resolveBilingual(p.name, 'Product');
                                            const storeName = resolveBilingual(p.store?.name, 'Store');
                                            const catName = resolveBilingual(p.category?.name, 'General');

                                            return (
                                                <div
                                                    key={p.id}
                                                    className="group rounded-3xl border border-border/70 bg-card p-5 shadow-xs flex flex-col justify-between transition-all hover:border-primary/50 hover:shadow-lg relative overflow-hidden"
                                                >
                                                    {/* Discount pill */}
                                                    {discountPercent > 0 && (
                                                        <div className="absolute top-4 start-4 z-10 px-2.5 py-0.5 rounded-full bg-red-600 text-white font-extrabold text-[10px] shadow-xs" dir="ltr">
                                                            -{discountPercent}%
                                                        </div>
                                                    )}

                                                    {/* Wishlist Heart Toggle */}
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            e.stopPropagation();
                                                            toggleWishlist(p.id);
                                                        }}
                                                        className="absolute top-4 end-4 z-10 size-8 rounded-full bg-background/80 backdrop-blur-md border border-border/70 hover:bg-card transition-all flex items-center justify-center shadow-xs cursor-pointer group/heart"
                                                        title={
                                                            isInWishlist(p.id)
                                                                ? (isRtl ? 'إزالة من المفضلة' : 'Remove from wishlist')
                                                                : (isRtl ? 'إضافة إلى المفضلة' : 'Add to wishlist')
                                                        }
                                                        aria-label={
                                                            isInWishlist(p.id)
                                                                ? (isRtl ? 'إزالة من المفضلة' : 'Remove from wishlist')
                                                                : (isRtl ? 'إضافة إلى المفضلة' : 'Add to wishlist')
                                                        }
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
                                                                alt={title}
                                                                className="w-full h-full object-cover transition-transform duration-300 group-hover/img:scale-105"
                                                                loading="lazy"
                                                                onError={(e) => {
                                                                    (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop';
                                                                }}
                                                            />
                                                        </Link>

                                                        {/* Store & Category */}
                                                        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground mb-3">
                                                            <span className="inline-flex items-center gap-1 font-semibold text-primary truncate">
                                                                <StoreIcon className="size-3" />
                                                                <span>{storeName}</span>
                                                            </span>
                                                            <span className="text-[11px] px-2 py-0.5 rounded-md bg-muted/60 text-muted-foreground shrink-0 font-medium">
                                                                {catName}
                                                            </span>
                                                        </div>

                                                        {/* Product Name */}
                                                        <h3 className="font-bold text-sm tracking-tight text-foreground line-clamp-2 group-hover:text-primary transition-colors mb-2">
                                                            <Link
                                                                href={`/products/${p.slug}`}
                                                                className="hover:text-primary transition-colors"
                                                            >
                                                                {title}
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
                                                                ({p.reviews_count} {t('store.reviews', 'reviews')})
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {/* Bottom: Price & Quick Add */}
                                                    <div className="pt-4 border-t border-border/60">
                                                        <div className="flex items-baseline justify-between mb-3">
                                                            <div>
                                                                <span className="text-xl font-black text-foreground">
                                                                    {format(price)}
                                                                </span>
                                                                {discountPercent > 0 && (
                                                                    <span className="ms-2 text-xs text-muted-foreground line-through">
                                                                        {format(compare)}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            {p.stock_quantity <= 0 ? (
                                                                <span className="text-[11px] font-semibold text-red-500">
                                                                    {t('search.out_of_stock', 'Out of Stock')}
                                                                </span>
                                                            ) : p.stock_quantity < 5 ? (
                                                                <span className="text-[11px] font-semibold text-amber-600">
                                                                    {isRtl ? `متبقي ${p.stock_quantity} فقط!` : `Only ${p.stock_quantity} left!`}
                                                                </span>
                                                            ) : (
                                                                <span className="text-[11px] font-semibold text-emerald-600">
                                                                    {t('search.in_stock', 'In Stock')}
                                                                </span>
                                                            )}
                                                        </div>

                                                        <div className="flex items-center gap-2">
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                asChild
                                                                className="flex-1 text-xs font-semibold rounded-full h-9 hover:bg-muted"
                                                            >
                                                                <Link href={`/products/${p.slug}`}>
                                                                    {t('product.view_details', 'View Product')}
                                                                </Link>
                                                            </Button>

                                                            <Button
                                                                size="sm"
                                                                onClick={() => handleQuickAdd(p)}
                                                                disabled={p.stock_quantity <= 0}
                                                                className={`h-9 px-3 rounded-full gap-1.5 text-xs font-bold transition-all shadow-xs ${
                                                                    addedToast === p.id
                                                                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                                                        : ''
                                                                }`}
                                                            >
                                                                {addedToast === p.id ? (
                                                                    <>
                                                                        <Check className="size-3.5" />
                                                                        <span className="hidden sm:inline">{t('store.added')}</span>
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <ShoppingBag className="size-3.5" />
                                                                        <span className="hidden sm:inline">{isRtl ? 'أضف' : 'Add'}</span>
                                                                    </>
                                                                )}
                                                            </Button>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {/* Pagination */}
                                    {products.links.length > 3 && (
                                        <div className="mt-10 flex items-center justify-center gap-1.5 flex-wrap">
                                            {products.links.map((link, idx) => {
                                                if (!link.url) {
                                                    return (
                                                        <span
                                                            key={idx}
                                                            className="px-3 py-1.5 text-xs text-muted-foreground/60 rounded-xl"
                                                            dangerouslySetInnerHTML={{ __html: link.label }}
                                                        />
                                                    );
                                                }
                                                return (
                                                    <Link
                                                        key={idx}
                                                        href={link.url}
                                                        preserveScroll
                                                        className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all ${
                                                            link.active
                                                                ? 'bg-primary text-primary-foreground shadow-xs'
                                                                : 'bg-card border border-border/80 text-foreground hover:bg-muted'
                                                        }`}
                                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                                    />
                                                );
                                            })}
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </main>
        </StorefrontLayout>
    );
}
