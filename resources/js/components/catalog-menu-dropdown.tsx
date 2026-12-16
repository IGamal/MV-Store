import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Menu,
    X,
    FolderTree,
    Tag,
    ChevronRight,
    ChevronLeft,
    Search,
    ShoppingBag,
    Sparkles,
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
    Store as StoreIcon,
    Flame,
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

export default function CatalogMenuDropdown() {
    const { t, isRtl, resolveBilingual } = useLocale();
    const page = usePage();
    const props = page.props as any;

    const [isOpen, setIsOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<'categories' | 'brands'>('categories');
    const [searchQuery, setSearchQuery] = useState('');
    const [fallbackCategories, setFallbackCategories] = useState<CategoryItem[]>([]);
    const [fallbackBrands, setFallbackBrands] = useState<BrandItem[]>([]);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const ArrowIcon = isRtl ? ChevronLeft : ChevronRight;

    // Use categories & brands from shared Inertia props if available, or fetch fallback
    const categories: CategoryItem[] = useMemo(() => {
        if (props.navCategories && Array.isArray(props.navCategories) && props.navCategories.length > 0) {
            return props.navCategories;
        }
        return fallbackCategories;
    }, [props.navCategories, fallbackCategories]);

    const brands: BrandItem[] = useMemo(() => {
        if (props.navBrands && Array.isArray(props.navBrands) && props.navBrands.length > 0) {
            return props.navBrands;
        }
        return fallbackBrands;
    }, [props.navBrands, fallbackBrands]);

    // If not in props, fetch from API endpoint
    useEffect(() => {
        if (isOpen && categories.length === 0 && brands.length === 0) {
            fetch('/api/catalog/nav')
                .then((res) => res.json())
                .then((data) => {
                    if (data.categories) setFallbackCategories(data.categories);
                    if (data.brands) setFallbackBrands(data.brands);
                })
                .catch(() => {});
        }
    }, [isOpen, categories.length, brands.length]);

    // Close on click outside or Escape
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            document.addEventListener('keydown', handleEscape);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [isOpen]);

    // Filter categories & brands by search query
    const filteredCategories = useMemo(() => {
        if (!searchQuery.trim()) return categories;
        const q = searchQuery.toLowerCase();
        return categories.filter((c) => {
            const nameEn = (c.name?.en || '').toLowerCase();
            const nameAr = (c.name?.ar || '').toLowerCase();
            return nameEn.includes(q) || nameAr.includes(q) || c.slug.toLowerCase().includes(q);
        });
    }, [categories, searchQuery]);

    const filteredBrands = useMemo(() => {
        if (!searchQuery.trim()) return brands;
        const q = searchQuery.toLowerCase();
        return brands.filter((b) => {
            const nameEn = (b.name?.en || '').toLowerCase();
            const nameAr = (b.name?.ar || '').toLowerCase();
            return nameEn.includes(q) || nameAr.includes(q) || b.slug.toLowerCase().includes(q);
        });
    }, [brands, searchQuery]);

    // Helper for category icons
    const getCategoryIcon = (slug: string, iconName?: string | null) => {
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

    return (
        <div className="relative" ref={dropdownRef}>
            {/* The Three Lines Menu Button (Hamburger) */}
            <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsOpen(!isOpen)}
                className={`size-9 sm:size-10 p-0 rounded-xl transition-all flex items-center justify-center cursor-pointer border ${
                    isOpen
                        ? 'bg-primary/10 text-primary border-primary/30 shadow-xs'
                        : 'border-border/70 hover:bg-muted/80 text-foreground'
                }`}
                aria-label={isRtl ? 'فتح قائمة التصنيفات' : 'Toggle Catalog Menu'}
                aria-expanded={isOpen}
                title={t('search.filter_categories', 'Categories & Brands')}
            >
                {isOpen ? (
                    <X className="size-5" />
                ) : (
                    <Menu className="size-5" />
                )}
            </Button>

            {/* Dropdown Menu Container */}
            {isOpen && (
                <div
                    className={`absolute top-full mt-2.5 z-50 w-80 max-w-[calc(100vw-1.5rem)] sm:w-96 rounded-2xl border border-border/80 bg-card/98 backdrop-blur-md shadow-2xl p-4 space-y-3 animate-in fade-in zoom-in-95 duration-150 ${
                        isRtl ? 'end-0 sm:end-auto sm:start-0' : 'start-0'
                    }`}
                >
                    {/* Header */}
                    <div className="flex items-center justify-between pb-2 border-b border-border/60">
                        <div className="flex items-center gap-2">
                            <div className="size-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                                <Layers className="size-4" />
                            </div>
                            <div>
                                <h3 className="font-bold text-sm text-foreground">
                                    {t('store.all_categories', 'Categories & Brands')}
                                </h3>
                                <p className="text-[11px] text-muted-foreground">
                                    {isRtl ? 'تصفح حسب الأقسام أو العلامات التجارية' : 'Browse by category or brand catalog'}
                                </p>
                            </div>
                        </div>

                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setIsOpen(false)}
                            className="size-7 p-0 rounded-full text-muted-foreground hover:text-foreground"
                        >
                            <X className="size-4" />
                        </Button>
                    </div>

                    {/* Mode Tabs (Categories vs Brands) */}
                    <div className="grid grid-cols-2 gap-1.5 p-1 bg-muted/50 rounded-xl border border-border/60">
                        <button
                            type="button"
                            onClick={() => setActiveTab('categories')}
                            className={`flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                activeTab === 'categories'
                                    ? 'bg-card text-foreground shadow-xs font-bold'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <FolderTree className="size-3.5 text-primary" />
                            <span>{t('search.filter_categories', 'Categories')}</span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-muted font-bold">
                                {categories.length}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('brands')}
                            className={`flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                activeTab === 'brands'
                                    ? 'bg-card text-foreground shadow-xs font-bold'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <Tag className="size-3.5 text-primary" />
                            <span>{t('search.filter_brands', 'Brands')}</span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-muted font-bold">
                                {brands.length}
                            </span>
                        </button>
                    </div>

                    {/* Quick Search inside menu */}
                    <div className="relative">
                        <Search className="size-3.5 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <Input
                            placeholder={
                                activeTab === 'categories'
                                    ? (isRtl ? 'ابحث في التصنيفات...' : 'Search categories...')
                                    : (isRtl ? 'ابحث في العلامات التجارية...' : 'Search brands...')
                            }
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="ps-8 h-8 rounded-xl text-xs bg-muted/30 border-border/60"
                        />
                    </div>

                    {/* Content List */}
                    <div className="max-h-64 overflow-y-auto space-y-1 pe-1 divide-y divide-border/40">
                        {activeTab === 'categories' ? (
                            filteredCategories.length === 0 ? (
                                <div className="py-8 text-center text-xs text-muted-foreground">
                                    {isRtl ? 'لم يتم العثور على تصنيفات.' : 'No categories found.'}
                                </div>
                            ) : (
                                filteredCategories.map((cat) => {
                                    const CategoryIcon = getCategoryIcon(cat.slug, cat.icon);
                                    const catName = resolveBilingual(cat.name, cat.slug);

                                    return (
                                        <Link
                                            key={cat.id}
                                            href={`/categories/${cat.slug}`}
                                            onClick={() => setIsOpen(false)}
                                            className="flex items-center justify-between p-2 rounded-xl hover:bg-muted/60 transition-all group cursor-pointer first:pt-1"
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                                                    <CategoryIcon className="size-4" />
                                                </div>
                                                <span className="text-xs font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                                                    {catName}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-1.5 shrink-0 text-muted-foreground">
                                                {typeof cat.products_count === 'number' && (
                                                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted/60">
                                                        {cat.products_count}
                                                    </span>
                                                )}
                                                <ArrowIcon className="size-3.5 group-hover:translate-x-0.5 transition-transform" />
                                            </div>
                                        </Link>
                                    );
                                })
                            )
                        ) : (
                            filteredBrands.length === 0 ? (
                                <div className="py-8 text-center text-xs text-muted-foreground">
                                    {isRtl ? 'لم يتم العثور على علامات تجارية.' : 'No brands found.'}
                                </div>
                            ) : (
                                filteredBrands.map((brand) => {
                                    const brandName = resolveBilingual(brand.name, brand.slug);
                                    const initial = brandName.charAt(0).toUpperCase();

                                    return (
                                        <Link
                                            key={brand.id}
                                            href={`/brands/${brand.slug}`}
                                            onClick={() => setIsOpen(false)}
                                            className="flex items-center justify-between p-2 rounded-xl hover:bg-muted/60 transition-all group cursor-pointer first:pt-1"
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <div className="size-8 rounded-lg bg-muted text-foreground font-bold text-xs flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors font-mono">
                                                    {initial}
                                                </div>
                                                <span className="text-xs font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                                                    {brandName}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-1.5 shrink-0 text-muted-foreground">
                                                {typeof brand.products_count === 'number' && (
                                                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted/60">
                                                        {brand.products_count}
                                                    </span>
                                                )}
                                                <ArrowIcon className="size-3.5 group-hover:translate-x-0.5 transition-transform" />
                                            </div>
                                        </Link>
                                    );
                                })
                            )
                        )}
                    </div>

                    {/* Bottom Quick Links */}
                    <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs gap-2">
                        <Link
                            href="/search"
                            onClick={() => setIsOpen(false)}
                            className="flex items-center gap-1 text-primary hover:underline font-semibold text-[11px]"
                        >
                            <ShoppingBag className="size-3" />
                            <span>{t('search.all_products', 'All Products')}</span>
                        </Link>

                        <Link
                            href="/flash-deals"
                            onClick={() => setIsOpen(false)}
                            className="flex items-center gap-1 text-red-600 dark:text-red-400 hover:underline font-semibold text-[11px]"
                        >
                            <Flame className="size-3 text-red-500 animate-pulse" />
                            <span>{t('nav.flash_deals', isRtl ? 'عروض فلاش' : 'Flash Deals')}</span>
                        </Link>

                        <Link
                            href="/stores"
                            onClick={() => setIsOpen(false)}
                            className="flex items-center gap-1 text-muted-foreground hover:text-foreground font-semibold text-[11px]"
                        >
                            <StoreIcon className="size-3" />
                            <span>{t('nav.stores', 'All Stores')}</span>
                        </Link>
                    </div>
                </div>
            )}
        </div>
    );
}
