import React, { useState, useEffect, useRef, useCallback } from 'react';
import { router } from '@inertiajs/react';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { Input } from '@/components/ui/input';
import {
    Search,
    X,
    ArrowRight,
    ArrowLeft,
    Loader2,
    Star,
    Store as StoreIcon,
    Package,
    Clock,
    Flame,
    Trash2,
    History,
} from 'lucide-react';

export interface SuggestedProduct {
    id: number;
    name: Record<string, string>;
    slug: string;
    price: string | number;
    compare_at_price?: string | number | null;
    thumbnail?: string | null;
    rating_cache: string | number;
    reviews_count: number;
    stock_quantity: number;
    category?: { id: number; name: Record<string, string>; slug: string };
    store?: { id: number; name: Record<string, string>; slug: string };
    brand?: { id: number; name: Record<string, string>; slug: string };
}

interface StoreSearchBarProps {
    initialQuery?: string;
    placeholder?: string;
    className?: string;
    size?: 'sm' | 'md' | 'lg';
    onSearchSubmitted?: (query: string) => void;
}

const POPULAR_SEARCHES_EN = [
    'Wireless Headphones',
    'Smart Watch',
    'Gaming Laptop',
    'Smartphone',
    'Sneakers',
    'Camera',
];

const POPULAR_SEARCHES_AR = [
    'سماعات لاسلكية',
    'ساعة ذكية',
    'لابتوب ألعاب',
    'هاتف ذكي',
    'أحذية رياضية',
    'كاميرا',
];

const STORAGE_KEY = 'mv_store_search_history';

export default function StoreSearchBar({
    initialQuery = '',
    placeholder,
    className = '',
    size = 'md',
    onSearchSubmitted,
}: StoreSearchBarProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();
    const [query, setQuery] = useState(initialQuery);
    const [suggestions, setSuggestions] = useState<SuggestedProduct[]>([]);
    const [searchHistory, setSearchHistory] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [highlightedIndex, setHighlightedIndex] = useState(-1);

    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const abortControllerRef = useRef<AbortController | null>(null);
    const userHasTypedRef = useRef<boolean>(false);

    const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

    // Load search history from localStorage
    useEffect(() => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    setSearchHistory(
                        parsed.filter((item) => typeof item === 'string' && item.trim().length > 0)
                    );
                }
            }
        } catch {
            // LocalStorage inaccessible
        }
    }, []);

    // Save query to search history
    const saveToHistory = useCallback((term: string) => {
        const trimmed = term.trim();
        if (!trimmed) return;
        setSearchHistory((prev) => {
            const next = [
                trimmed,
                ...prev.filter((item) => item.toLowerCase() !== trimmed.toLowerCase()),
            ].slice(0, 8);
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
            } catch {}
            return next;
        });
    }, []);

    // Delete single item from history
    const removeHistoryItem = (e: React.MouseEvent, item: string) => {
        e.preventDefault();
        e.stopPropagation();
        setSearchHistory((prev) => {
            const next = prev.filter((h) => h !== item);
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
            } catch {}
            return next;
        });
    };

    // Clear all history
    const clearAllHistory = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setSearchHistory([]);
        try {
            localStorage.removeItem(STORAGE_KEY);
        } catch {}
    };

    // Sync if initialQuery changes from outside
    useEffect(() => {
        setQuery(initialQuery);
        userHasTypedRef.current = false;
        setIsOpen(false);
    }, [initialQuery]);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
                userHasTypedRef.current = false;
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Live suggestion fetcher with debounce
    useEffect(() => {
        const trimmed = query.trim();

        if (trimmed.length < 1) {
            setSuggestions([]);
            setIsLoading(false);
            setHighlightedIndex(-1);
            return;
        }

        setIsLoading(true);

        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
        const controller = new AbortController();
        abortControllerRef.current = controller;

        const timer = setTimeout(async () => {
            try {
                const res = await fetch(`/search/suggestions?q=${encodeURIComponent(trimmed)}`, {
                    signal: controller.signal,
                    headers: {
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                });

                if (res.ok) {
                    const data: SuggestedProduct[] = await res.json();
                    setSuggestions(data);
                    // Only open the dropdown if the user has actively typed or input is actively focused
                    const isInputFocused = typeof document !== 'undefined' && document.activeElement === inputRef.current;
                    if (userHasTypedRef.current || isInputFocused) {
                        setIsOpen(true);
                    } else {
                        setIsOpen(false);
                    }
                }
            } catch (err: any) {
                if (err?.name !== 'AbortError') {
                    setSuggestions([]);
                }
            } finally {
                setIsLoading(false);
            }
        }, 200);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [query]);

    // Handle full search navigation (Enter or arrow click)
    const submitSearch = useCallback(
        (targetQuery?: string) => {
            const finalQuery = (targetQuery !== undefined ? targetQuery : query).trim();
            userHasTypedRef.current = false;
            setIsOpen(false);
            inputRef.current?.blur();
            if (finalQuery) {
                saveToHistory(finalQuery);
            }
            if (onSearchSubmitted) {
                onSearchSubmitted(finalQuery);
                return;
            }
            if (finalQuery) {
                router.visit(`/search?q=${encodeURIComponent(finalQuery)}`);
            } else {
                router.visit('/search');
            }
        },
        [query, onSearchSubmitted, saveToHistory]
    );

    // Navigate to a specific suggested product
    const navigateToProduct = useCallback(
        (product: SuggestedProduct) => {
            userHasTypedRef.current = false;
            setIsOpen(false);
            inputRef.current?.blur();
            if (query.trim()) {
                saveToHistory(query.trim());
            }
            router.visit(`/products/${product.slug}`);
        },
        [query, saveToHistory]
    );

    // Keyboard navigation (ArrowDown, ArrowUp, Enter, Escape)
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            setIsOpen(true);
            return;
        }

        if (e.key === 'Escape') {
            setIsOpen(false);
            return;
        }

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setHighlightedIndex((prev) =>
                prev < suggestions.length - 1 ? prev + 1 : prev
            );
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setHighlightedIndex((prev) => (prev > -1 ? prev - 1 : -1));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (highlightedIndex >= 0 && suggestions[highlightedIndex]) {
                navigateToProduct(suggestions[highlightedIndex]);
            } else {
                submitSearch();
            }
        }
    };

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (highlightedIndex >= 0 && suggestions[highlightedIndex]) {
            navigateToProduct(suggestions[highlightedIndex]);
        } else {
            submitSearch();
        }
    };

    const isSmall = size === 'sm';
    const isTyping = query.trim().length >= 1;
    const matchingHistory = isTyping
        ? searchHistory.filter((h) => h.toLowerCase().includes(query.trim().toLowerCase()))
        : [];

    return (
        <div ref={containerRef} className={`relative w-full min-w-0 ${className}`}>
            <form onSubmit={handleFormSubmit} className="relative flex items-center min-w-0 w-full">
                {/* Search Icon / Loading Spinner */}
                <div className="absolute start-3 sm:start-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-muted-foreground flex items-center justify-center">
                    {isLoading ? (
                        <Loader2 className={`${isSmall ? 'size-3.5' : 'size-4'} animate-spin text-primary`} />
                    ) : (
                        <Search className={`${isSmall ? 'size-3.5' : 'size-4'}`} />
                    )}
                </div>

                {/* Search Text Input */}
                <Input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => {
                        userHasTypedRef.current = true;
                        setQuery(e.target.value);
                        setIsOpen(true);
                    }}
                    onFocus={() => {
                        setIsOpen(true);
                    }}
                    onClick={() => {
                        setIsOpen(true);
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder={placeholder || t('store.search_placeholder')}
                    className={`w-full min-w-0 ps-8.5 sm:ps-10 ${
                        query ? 'pe-14 sm:pe-16' : 'pe-10 sm:pe-11'
                    } ${
                        isSmall ? 'h-9 text-xs' : 'h-10 text-xs sm:text-sm'
                    } rounded-full border-border/80 bg-muted/40 hover:bg-muted/60 focus:bg-card focus:border-primary/80 transition-all shadow-2xs placeholder:truncate`}
                    aria-label={t('search.title', 'Search')}
                    autoComplete="off"
                />

                {/* Right Action Buttons: Clear (X) & Submit Arrow */}
                <div className="absolute end-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    {query && (
                        <button
                            type="button"
                            onClick={() => {
                                setQuery('');
                                setSuggestions([]);
                                setIsOpen(true);
                                inputRef.current?.focus();
                            }}
                            className="p-1 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted/80 transition-colors cursor-pointer"
                            title={isRtl ? 'مسح البحث' : 'Clear search'}
                            aria-label={isRtl ? 'مسح البحث' : 'Clear search'}
                        >
                            <X className="size-3.5" />
                        </button>
                    )}

                    {/* Arrow Icon Button to Submit Search */}
                    <button
                        type="submit"
                        className={`flex items-center justify-center ${
                            isSmall ? 'size-7' : 'size-7.5'
                        } rounded-full bg-primary text-primary-foreground hover:opacity-90 active:scale-95 transition-all shadow-2xs cursor-pointer shrink-0`}
                        title={t('search.title', 'Search')}
                        aria-label={t('search.title', 'Submit search')}
                    >
                        <ArrowIcon className={`${isSmall ? 'size-3.5' : 'size-4'}`} />
                    </button>
                </div>
            </form>

            {/* Dropdown: Search History (when empty) OR Live Suggestions + Matching History (when typing) */}
            {isOpen && (
                <div className="absolute start-0 end-0 top-full mt-2 rounded-2xl border border-border/80 bg-card/98 backdrop-blur-md shadow-2xl overflow-hidden z-50 text-foreground animate-in fade-in-50 zoom-in-95 duration-150">
                    {/* CASE 1: USER PRESSED ON SEARCH BAR WITHOUT QUERY -> SHOW SEARCH HISTORY & POPULAR SEARCHES */}
                    {!isTyping && (
                        <div className="divide-y divide-border/40">
                            {/* Search History Section */}
                            <div className="p-3">
                                <div className="flex items-center justify-between px-2 pb-2 text-[11px] font-bold text-muted-foreground">
                                    <span className="flex items-center gap-1.5 text-primary">
                                        <Clock className="size-3.5" />
                                        <span>{t('search.recent_searches', 'Recent Searches')}</span>
                                    </span>
                                    {searchHistory.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={clearAllHistory}
                                            className="text-[11px] text-muted-foreground hover:text-destructive transition-colors font-medium cursor-pointer"
                                        >
                                            {t('search.clear_history', 'Clear History')}
                                        </button>
                                    )}
                                </div>

                                {searchHistory.length > 0 ? (
                                    <div className="space-y-0.5">
                                        {searchHistory.map((item, idx) => (
                                            <div
                                                key={idx}
                                                onClick={() => {
                                                    setQuery(item);
                                                    submitSearch(item);
                                                }}
                                                className="group flex items-center justify-between px-2.5 py-2 rounded-xl text-xs hover:bg-muted/70 transition-colors cursor-pointer"
                                            >
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <History className="size-3.5 text-muted-foreground/70 shrink-0" />
                                                    <span className="font-medium text-foreground truncate">
                                                        {item}
                                                    </span>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={(e) => removeHistoryItem(e, item)}
                                                    className="opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:opacity-100 p-1.5 text-muted-foreground hover:text-destructive rounded-md transition-all cursor-pointer"
                                                    title={isRtl ? 'إزالة من السجل' : 'Remove from history'}
                                                >
                                                    <X className="size-3" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="py-2 px-2 text-xs text-muted-foreground">
                                        {t('search.no_history', 'No recent searches yet')}
                                    </div>
                                )}
                            </div>

                            {/* Popular Searches Section */}
                            <div className="p-3 bg-muted/20">
                                <div className="flex items-center gap-1.5 px-2 pb-2 text-[11px] font-bold text-muted-foreground">
                                    <Flame className="size-3.5 text-amber-500" />
                                    <span>{t('search.popular_searches', 'Trending Searches')}</span>
                                </div>
                                <div className="flex flex-wrap gap-1.5 px-2">
                                    {(isRtl ? POPULAR_SEARCHES_AR : POPULAR_SEARCHES_EN).map((item, idx) => (
                                        <button
                                            key={idx}
                                            type="button"
                                            onClick={() => {
                                                setQuery(item);
                                                submitSearch(item);
                                            }}
                                            className="px-2.5 py-1 rounded-lg bg-card border border-border/70 hover:border-primary/50 text-[11px] font-medium text-foreground hover:text-primary transition-all cursor-pointer"
                                        >
                                            {item}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* CASE 2: USER IS TYPING -> SHOW MATCHING SEARCH HISTORY + PRODUCT SUGGESTIONS */}
                    {isTyping && (
                        <div>
                            {/* Matching Search History (if any) */}
                            {matchingHistory.length > 0 && (
                                <div className="px-3 pt-2.5 pb-1 bg-muted/20 border-b border-border/50">
                                    <div className="flex items-center gap-1 px-1 mb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                        <Clock className="size-3 text-primary" />
                                        <span>{isRtl ? 'تطابق حديث:' : 'Recent match:'}</span>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5 pb-1.5">
                                        {matchingHistory.slice(0, 3).map((item, idx) => (
                                            <button
                                                key={idx}
                                                type="button"
                                                onClick={() => {
                                                    setQuery(item);
                                                    submitSearch(item);
                                                }}
                                                className="px-2.5 py-1 rounded-lg bg-card border border-border/80 hover:border-primary text-xs font-semibold text-primary transition-colors cursor-pointer flex items-center gap-1"
                                            >
                                                <span>{item}</span>
                                                <ArrowIcon className="size-2.5 opacity-60" />
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Header */}
                            <div className="px-4 py-2 bg-muted/40 border-b border-border/60 flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
                                <span className="flex items-center gap-1.5">
                                    <Package className="size-3.5 text-primary" />
                                    <span>{t('search.suggestions_title', 'Product Suggestions')}</span>
                                </span>
                                {suggestions.length > 0 && (
                                    <span className="text-[10px] text-muted-foreground/80">
                                        {suggestions.length} {t('search.found_products', 'products')}
                                    </span>
                                )}
                            </div>

                            {/* Suggestions List */}
                            <div className="max-h-96 overflow-y-auto divide-y divide-border/40">
                                {suggestions.length > 0 ? (
                                    suggestions.map((item, index) => {
                                        const price = Number(item.price);
                                        const compare = item.compare_at_price ? Number(item.compare_at_price) : 0;
                                        const hasDiscount = compare > price;
                                        const discountPercent = hasDiscount
                                            ? Math.round(((compare - price) / compare) * 100)
                                            : 0;
                                        const isHighlighted = highlightedIndex === index;
                                        const title = resolveBilingual(item.name, 'Product');
                                        const storeName = resolveBilingual(item.store?.name, '');
                                        const catName = resolveBilingual(item.category?.name, '');

                                        return (
                                            <div
                                                key={item.id}
                                                onClick={() => navigateToProduct(item)}
                                                onMouseEnter={() => setHighlightedIndex(index)}
                                                className={`px-3.5 py-2.5 flex items-center gap-3 transition-colors cursor-pointer ${
                                                    isHighlighted
                                                        ? 'bg-primary/10 text-foreground'
                                                        : 'hover:bg-muted/50'
                                                }`}
                                                role="option"
                                                aria-selected={isHighlighted}
                                            >
                                                {/* Thumbnail */}
                                                <div className="relative size-12 shrink-0 rounded-xl bg-muted/60 overflow-hidden border border-border/60">
                                                    {item.thumbnail ? (
                                                        <img
                                                            src={item.thumbnail}
                                                            alt={title}
                                                            className="w-full h-full object-cover"
                                                            loading="lazy"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                                                            <Package className="size-5" />
                                                        </div>
                                                    )}
                                                    {hasDiscount && (
                                                        <span className="absolute top-0.5 start-0.5 px-1 py-0.2 rounded-sm bg-red-600 text-white text-[9px] font-black leading-tight">
                                                            -{discountPercent}%
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Product Details */}
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 mb-0.5">
                                                        {catName && (
                                                            <span className="text-[10px] font-medium px-1.5 py-0.2 rounded-md bg-muted text-muted-foreground truncate">
                                                                {catName}
                                                            </span>
                                                        )}
                                                        {storeName && (
                                                            <span className="text-[10px] font-semibold text-primary truncate flex items-center gap-0.5">
                                                                <StoreIcon className="size-2.5 shrink-0" />
                                                                <span>{storeName}</span>
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div className="font-semibold text-xs text-foreground truncate group-hover:text-primary">
                                                        {title}
                                                    </div>

                                                    <div className="flex items-center gap-2 mt-1">
                                                        <div className="flex items-baseline gap-1.5">
                                                            <span className="font-extrabold text-xs text-foreground">
                                                                {format(price)}
                                                            </span>
                                                            {hasDiscount && (
                                                                <span className="text-[10px] text-muted-foreground line-through">
                                                                    {format(compare)}
                                                                </span>
                                                            )}
                                                        </div>

                                                        {/* Rating */}
                                                        <div className="flex items-center gap-1 text-[11px] text-amber-500 ms-auto">
                                                            <Star className="size-3 fill-current" />
                                                            <span className="font-bold">
                                                                {Number(item.rating_cache || 0).toFixed(1)}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Direct Arrow Indicator */}
                                                <div className="text-muted-foreground/60 shrink-0">
                                                    <ArrowIcon className="size-4" />
                                                </div>
                                            </div>
                                        );
                                    })
                                ) : isLoading ? (
                                    <div className="p-6 text-center text-xs text-muted-foreground flex flex-col items-center justify-center gap-2">
                                        <Loader2 className="size-5 animate-spin text-primary" />
                                        <span>{t('search.searching', 'Searching...')}</span>
                                    </div>
                                ) : (
                                    <div className="p-6 text-center">
                                        <p className="text-xs text-muted-foreground mb-3">
                                            {t('search.no_suggestions', 'No products found matching')}{' '}
                                            <span className="font-semibold text-foreground">"{query}"</span>
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() => submitSearch()}
                                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
                                        >
                                            <span>{t('search.view_all_results', 'Search anyway for')} "{query}"</span>
                                            <ArrowIcon className="size-3" />
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Footer: View all results for query */}
                            {suggestions.length > 0 && (
                                <div
                                    onClick={() => submitSearch()}
                                    className="p-3 bg-muted/40 hover:bg-muted/70 border-t border-border/60 flex items-center justify-between text-xs font-semibold text-primary transition-colors cursor-pointer"
                                >
                                    <span className="truncate">
                                        {t('search.view_all_results', 'View all results for')}{' '}
                                        <span className="underline">"{query}"</span>
                                    </span>
                                    <div className="flex items-center gap-1 shrink-0 ms-2">
                                        <span className="text-[10px] font-normal text-muted-foreground hidden sm:inline">
                                            (Enter ↵)
                                        </span>
                                        <ArrowIcon className="size-3.5" />
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
