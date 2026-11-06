import { useState, useMemo } from 'react';
import { Head, Link, usePage, router, useForm } from '@inertiajs/react';
import StoreTopBar from '@/components/store-top-bar';
import StoreLogo from '@/components/store-logo';
import CartDrawer from '@/components/cart-drawer';
import { useCart } from '@/hooks/use-cart';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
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
import {
    Star,
    ShoppingBag,
    Store as StoreIcon,
    ShieldCheck,
    Truck,
    RotateCcw,
    Lock,
    Check,
    CheckCircle2,
    Clock,
    AlertCircle,
    ChevronRight,
    ChevronLeft,
    Plus,
    Minus,
    Edit2,
    Trash2,
    Share2,
    Sparkles,
    Tag,
    Layers,
    Sliders,
    MessageSquare,
    ExternalLink,
} from 'lucide-react';

interface VariantColor {
    name: Record<string, string>;
    value: string;
    hex?: string;
    image?: string;
}

interface VariantOption {
    name: Record<string, string>;
    value: string;
    price_diff?: number;
}

interface ProductVariants {
    colors?: VariantColor[];
    sizes?: VariantOption[];
    configurations?: VariantOption[];
}

interface ProductImage {
    id: number;
    product_id: number;
    image_path: string;
    variant_color?: string | null;
    order: number;
    is_primary: boolean;
}

interface ProductData {
    id: number;
    store_id: number;
    category_id: number;
    brand_id?: number | null;
    name: Record<string, string>;
    slug: string;
    description: Record<string, string>;
    short_description?: Record<string, string>;
    sku?: string;
    barcode?: string | null;
    price: string | number;
    compare_at_price?: string | number | null;
    stock_quantity: number;
    low_stock_threshold?: number;
    thumbnail?: string | null;
    status: string;
    is_featured: boolean;
    rating_cache: string | number;
    reviews_count: number;
    variants?: ProductVariants | null;
    images?: ProductImage[];
    store?: {
        id: number;
        name: Record<string, string>;
        slug: string;
        logo?: string | null;
        status?: string;
        commission_rate?: string | number;
        balance?: string | number;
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
        website?: string | null;
    };
}

interface ReviewUser {
    id: number;
    name: string;
    avatar?: string | null;
}

interface ReviewData {
    id: number;
    user_id: number;
    product_id?: number;
    rating: number;
    comment: string;
    is_approved: boolean;
    created_at: string;
    user?: ReviewUser;
}

interface RelatedProduct {
    id: number;
    store_id: number;
    category_id: number;
    name: Record<string, string>;
    slug: string;
    price: string | number;
    compare_at_price?: string | number | null;
    rating_cache: string | number;
    reviews_count: number;
    stock_quantity: number;
    thumbnail?: string | null;
    store?: { id: number; name: Record<string, string>; slug: string };
    category?: { id: number; name: Record<string, string>; slug: string };
}

interface ProductPageProps {
    product: ProductData;
    reviews: ReviewData[];
    userReview?: ReviewData | null;
    relatedProducts: RelatedProduct[];
}

export default function ProductShow({
    product,
    reviews = [],
    userReview = null,
    relatedProducts = [],
}: ProductPageProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const { addItem, toggleCart } = useCart();
    const page = usePage();
    const currentUser = (page.props as any).auth?.user as ReviewUser | null;

    const ArrowIcon = isRtl ? ChevronLeft : ChevronRight;

    // --- Variants Selection ---
    const colors = product.variants?.colors || [];
    const sizes = product.variants?.sizes || [];
    const configs = product.variants?.configurations || [];

    const [selectedColor, setSelectedColor] = useState<VariantColor | null>(
        colors.length > 0 ? colors[0] : null
    );
    const [selectedSize, setSelectedSize] = useState<VariantOption | null>(
        sizes.length > 0 ? sizes[0] : null
    );
    const [selectedConfig, setSelectedConfig] = useState<VariantOption | null>(
        configs.length > 0 ? configs[0] : null
    );

    // Dynamic Price Calculation based on selected options
    const basePrice = Number(product.price);
    const configDiff = selectedConfig?.price_diff ? Number(selectedConfig.price_diff) : 0;
    const sizeDiff = selectedSize?.price_diff ? Number(selectedSize.price_diff) : 0;
    const currentPrice = basePrice + configDiff + sizeDiff;

    const baseCompare = product.compare_at_price ? Number(product.compare_at_price) : null;
    const currentCompareAtPrice = baseCompare !== null ? baseCompare + configDiff + sizeDiff : null;
    const discountPercent =
        currentCompareAtPrice && currentCompareAtPrice > currentPrice
            ? Math.round(((currentCompareAtPrice - currentPrice) / currentCompareAtPrice) * 100)
            : 0;

    // --- Gallery Images Management ---
    // Combine product images + variant color images
    const allGalleryImages = useMemo(() => {
        const list: Array<{ url: string; variantColor?: string; label?: string }> = [];

        // Primary / database images first
        if (product.images && product.images.length > 0) {
            product.images.forEach((img) => {
                if (!list.some((item) => item.url === img.image_path)) {
                    list.push({
                        url: img.image_path,
                        variantColor: img.variant_color || undefined,
                    });
                }
            });
        }

        // Add variant color images if available
        colors.forEach((c) => {
            if (c.image && !list.some((item) => item.url === c.image)) {
                list.push({
                    url: c.image,
                    variantColor: c.value,
                    label: resolveBilingual(c.name),
                });
            }
        });

        if (list.length === 0) {
            list.push({
                url:
                    product.thumbnail ||
                    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop',
            });
        }

        return list;
    }, [product, colors, resolveBilingual]);

    // Active hero gallery image
    const [activeImage, setActiveImage] = useState<string>(() => {
        if (colors.length > 0 && colors[0].image) {
            return colors[0].image;
        }
        return allGalleryImages[0]?.url;
    });

    // When color changes: switch image to color's image
    const handleColorSelect = (color: VariantColor) => {
        setSelectedColor(color);
        if (color.image) {
            setActiveImage(color.image);
        } else {
            const matchingImg = product.images?.find((img) => img.variant_color === color.value);
            if (matchingImg) {
                setActiveImage(matchingImg.image_path);
            }
        }
    };

    // Quantity Stepper
    const [quantity, setQuantity] = useState(1);
    const maxStock = product.stock_quantity > 0 ? product.stock_quantity : 1;
    const isOutOfStock = product.stock_quantity <= 0;

    // Active product info tab
    const [activeTab, setActiveTab] = useState<'overview' | 'specs' | 'shipping'>('overview');

    // Add to Cart handler
    const [addedToast, setAddedToast] = useState(false);
    const handleAddToCart = (openDrawer = false) => {
        if (isOutOfStock) return;

        const selectedOptions: Record<string, string> = {};
        if (selectedColor) {
            selectedOptions['Color'] = resolveBilingual(selectedColor.name);
        }
        if (selectedSize) {
            selectedOptions['Size'] = resolveBilingual(selectedSize.name);
        }
        if (selectedConfig) {
            selectedOptions['Configuration'] = resolveBilingual(selectedConfig.name);
        }

        addItem(
            {
                id: product.id,
                slug: product.slug,
                name: product.name,
                price: currentPrice,
                compare_at_price: currentCompareAtPrice,
                thumbnail: activeImage,
                store: product.store,
                sku: product.sku,
                selectedOptions,
            },
            quantity
        );

        if (openDrawer) {
            toggleCart(true);
        } else {
            setAddedToast(true);
            setTimeout(() => setAddedToast(false), 2500);
        }
    };

    // --- Reviews State & Submissions ---
    const [hoverRating, setHoverRating] = useState(0);
    const [selectedRating, setSelectedRating] = useState(5);
    const [commentText, setCommentText] = useState('');
    const [isSubmittingReview, setIsSubmittingReview] = useState(false);
    const [editModalOpen, setEditModalOpen] = useState(false);

    // Edit form for user's existing review
    const editReviewForm = useForm({
        rating: userReview?.rating || 5,
        comment: userReview?.comment || '',
    });

    const handleCreateReview = (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentUser) return;
        if (!commentText.trim() || commentText.length < 5) {
            alert('Please provide a comment with at least 5 characters.');
            return;
        }

        setIsSubmittingReview(true);
        router.post(
            `/products/${product.id}/reviews`,
            {
                rating: selectedRating,
                comment: commentText,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setCommentText('');
                    setIsSubmittingReview(false);
                },
                onError: () => {
                    setIsSubmittingReview(false);
                },
            }
        );
    };

    const handleOpenEditReview = () => {
        if (!userReview) return;
        editReviewForm.setData({
            rating: userReview.rating,
            comment: userReview.comment,
        });
        setEditModalOpen(true);
    };

    const handleUpdateReview = (e: React.FormEvent) => {
        e.preventDefault();
        if (!userReview) return;

        editReviewForm.put(`/reviews/${userReview.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setEditModalOpen(false);
            },
        });
    };

    const handleDeleteReview = () => {
        if (!userReview) return;
        if (confirm(t('product.confirm_delete_review'))) {
            router.delete(`/reviews/${userReview.id}`, {
                preserveScroll: true,
            });
        }
    };

    // Star rating distribution breakdown
    const ratingBreakdown = useMemo(() => {
        const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        reviews.forEach((r) => {
            const stars = Math.min(5, Math.max(1, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5;
            counts[stars] = (counts[stars] || 0) + 1;
        });
        const total = reviews.length || 1;
        return {
            5: Math.round((counts[5] / total) * 100),
            4: Math.round((counts[4] / total) * 100),
            3: Math.round((counts[3] / total) * 100),
            2: Math.round((counts[2] / total) * 100),
            1: Math.round((counts[1] / total) * 100),
        };
    }, [reviews]);

    const titleText = resolveBilingual(product.name, 'Product');

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col font-sans antialiased selection:bg-primary/20 selection:text-primary">
            <Head title={`${titleText} | MV-Store`} />

            {/* Storefront Top Bar (Language, Theme, Auth, Cart Trigger) */}
            <StoreTopBar />

            {/* Cart Drawer */}
            <CartDrawer />

            {/* Sticky Header / Brand Navigation */}
            <header className="sticky top-0 z-40 w-full border-b border-border/70 bg-background/95 backdrop-blur-md transition-all shadow-xs">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-6">
                        <StoreLogo />
                        <nav className="hidden md:flex items-center gap-5 text-xs font-semibold text-muted-foreground">
                            <Link href="/" className="hover:text-foreground transition-colors">
                                {t('nav.home')}
                            </Link>
                            <a href="/#all-products-section" className="hover:text-foreground transition-colors">
                                {t('store.all_products')}
                            </a>
                        </nav>
                    </div>

                    <div className="flex items-center gap-3">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => toggleCart(true)}
                            className="rounded-xl font-bold text-xs gap-2 border-border/80"
                        >
                            <ShoppingBag className="size-4 text-primary" />
                            <span className="hidden sm:inline">{t('store.cart')}</span>
                        </Button>
                    </div>
                </div>
            </header>

            {/* Breadcrumb Navigation */}
            <nav className="bg-muted/30 border-b border-border/60 py-3 text-xs">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center gap-2 text-muted-foreground overflow-x-auto whitespace-nowrap">
                    <Link href="/" className="hover:text-foreground transition-colors">
                        {t('nav.home')}
                    </Link>
                    <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                    {product.category && (
                        <>
                            <a
                                href="/#all-products-section"
                                className="hover:text-foreground transition-colors"
                            >
                                {resolveBilingual(product.category.name, 'Category')}
                            </a>
                            <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                        </>
                    )}
                    <span className="font-semibold text-foreground truncate max-w-xs sm:max-w-md">
                        {titleText}
                    </span>
                </div>
            </nav>

            {/* Main Product Showcase Section */}
            <main className="flex-1 py-8 sm:py-12">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
                        {/* ========================================================= */}
                        {/* LEFT COLUMN: Interactive Dynamic Image Gallery (5 cols)   */}
                        {/* ========================================================= */}
                        <div className="lg:col-span-6 flex flex-col gap-4">
                            {/* Main Preview Frame */}
                            <div className="relative aspect-square sm:aspect-4/3 w-full rounded-3xl border border-border/70 bg-card/60 p-4 sm:p-6 shadow-sm overflow-hidden flex items-center justify-center group">
                                {discountPercent > 0 && (
                                    <div className="absolute top-4 start-4 z-10 px-3 py-1 rounded-full bg-red-600 text-white font-black text-xs shadow-md tracking-wider">
                                        -{discountPercent}% {t('store.off')}
                                    </div>
                                )}

                                {selectedColor && (
                                    <div className="absolute top-4 end-4 z-10 px-3 py-1 rounded-full bg-background/80 backdrop-blur-md border border-border/80 text-[11px] font-semibold text-foreground flex items-center gap-1.5 shadow-xs">
                                        <span
                                            className="size-2.5 rounded-full border border-black/10"
                                            style={{ backgroundColor: selectedColor.hex || '#666' }}
                                        />
                                        <span>{resolveBilingual(selectedColor.name)}</span>
                                    </div>
                                )}

                                <img
                                    src={activeImage}
                                    alt={titleText}
                                    className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105 select-none"
                                />
                            </div>

                            {/* Thumbnail Selector Strip */}
                            <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-thin">
                                {allGalleryImages.map((img, idx) => {
                                    const isSelected = activeImage === img.url;
                                    return (
                                        <button
                                            key={idx}
                                            type="button"
                                            onClick={() => setActiveImage(img.url)}
                                            className={`size-18 sm:size-20 rounded-2xl border-2 overflow-hidden bg-card shrink-0 transition-all p-1.5 cursor-pointer relative ${
                                                isSelected
                                                    ? 'border-primary ring-2 ring-primary/30 shadow-md scale-102'
                                                    : 'border-border/70 hover:border-muted-foreground/40 opacity-75 hover:opacity-100'
                                            }`}
                                        >
                                            <img
                                                src={img.url}
                                                alt={`Thumbnail ${idx + 1}`}
                                                className="w-full h-full object-cover rounded-xl"
                                            />
                                            {img.variantColor && (
                                                <span className="absolute bottom-1 end-1 size-2 rounded-full bg-primary ring-1 ring-background" />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Trust Badges Bar */}
                            <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-border/60 text-xs text-muted-foreground">
                                <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-muted/40 border border-border/60">
                                    <Truck className="size-4 text-primary shrink-0" />
                                    <span>{t('product.free_shipping')}</span>
                                </div>
                                <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-muted/40 border border-border/60">
                                    <ShieldCheck className="size-4 text-emerald-500 shrink-0" />
                                    <span>{t('product.authentic_guarantee')}</span>
                                </div>
                                <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-muted/40 border border-border/60">
                                    <RotateCcw className="size-4 text-primary shrink-0" />
                                    <span>{t('product.returns_guarantee')}</span>
                                </div>
                                <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-muted/40 border border-border/60">
                                    <Lock className="size-4 text-primary shrink-0" />
                                    <span>{t('product.secure_checkout')}</span>
                                </div>
                            </div>
                        </div>

                        {/* ========================================================= */}
                        {/* RIGHT COLUMN: Details, Variants, Price, Purchase (7 cols) */}
                        {/* ========================================================= */}
                        <div className="lg:col-span-6 flex flex-col justify-between">
                            <div>
                                {/* Merchant & Brand Badge */}
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                    {product.store && (
                                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-primary/10 text-primary border border-primary/20 text-xs font-bold">
                                            <StoreIcon className="size-3.5" />
                                            <span>
                                                {t('product.sold_by')}{' '}
                                                <span className="underline decoration-primary/40 underline-offset-2">
                                                    {resolveBilingual(product.store.name, 'Store')}
                                                </span>
                                            </span>
                                            <CheckCircle2 className="size-3.5 text-emerald-500 fill-emerald-500/10" />
                                        </div>
                                    )}

                                    {product.brand && (
                                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-lg bg-muted text-muted-foreground border border-border/60">
                                            {resolveBilingual(product.brand.name)}
                                        </span>
                                    )}
                                </div>

                                {/* Main Title (Bilingual) */}
                                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-foreground mb-3 leading-tight">
                                    {titleText}
                                </h1>

                                {/* Rating & SKU header */}
                                <div className="flex flex-wrap items-center gap-4 text-xs mb-6">
                                    <div className="flex items-center gap-1.5 text-amber-500">
                                        <div className="flex items-center">
                                            {[1, 2, 3, 4, 5].map((s) => (
                                                <Star
                                                    key={s}
                                                    className={`size-4 ${
                                                        s <= Math.round(Number(product.rating_cache))
                                                            ? 'fill-amber-400 text-amber-400'
                                                            : 'text-muted-foreground/30'
                                                    }`}
                                                />
                                            ))}
                                        </div>
                                        <span className="font-extrabold text-foreground text-sm ms-1">
                                            {Number(product.rating_cache).toFixed(1)}
                                        </span>
                                        <a
                                            href="#customer-reviews"
                                            className="text-muted-foreground hover:text-primary transition-colors underline decoration-dotted ms-1"
                                        >
                                            ({reviews.length} {t('store.reviews')})
                                        </a>
                                    </div>

                                    {product.sku && (
                                        <div className="text-muted-foreground">
                                            <span>SKU: </span>
                                            <span className="font-mono font-medium text-foreground">
                                                {product.sku}
                                            </span>
                                        </div>
                                    )}

                                    {/* Stock Indicator */}
                                    <div className="inline-flex items-center gap-1.5">
                                        <span
                                            className={`size-2 rounded-full ${
                                                isOutOfStock
                                                    ? 'bg-red-500'
                                                    : 'bg-emerald-500 animate-pulse'
                                            }`}
                                        />
                                        <span
                                            className={`font-semibold ${
                                                isOutOfStock
                                                    ? 'text-red-500'
                                                    : 'text-emerald-600 dark:text-emerald-400'
                                            }`}
                                        >
                                            {isOutOfStock
                                                ? t('product.out_of_stock')
                                                : `${t('product.in_stock')} (${product.stock_quantity} ${t('product.units_available')})`}
                                        </span>
                                    </div>
                                </div>

                                {/* Dynamic Price Display */}
                                <div className="p-4 sm:p-5 rounded-3xl bg-muted/30 border border-border/70 mb-6 flex items-baseline justify-between">
                                    <div>
                                        <div className="flex items-baseline gap-3">
                                            <span className="text-3xl sm:text-4xl font-black text-foreground">
                                                ${currentPrice.toFixed(2)}
                                            </span>
                                            {currentCompareAtPrice && currentCompareAtPrice > currentPrice && (
                                                <span className="text-base sm:text-lg text-muted-foreground line-through font-medium">
                                                    ${currentCompareAtPrice.toFixed(2)}
                                                </span>
                                            )}
                                        </div>
                                        {discountPercent > 0 && (
                                            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
                                                {t('store.save')} ${(currentCompareAtPrice! - currentPrice).toFixed(2)} ({discountPercent}% {t('store.off')})
                                            </p>
                                        )}
                                    </div>

                                    <div className="text-end text-xs text-muted-foreground">
                                        <span>Tax included.</span>
                                    </div>
                                </div>

                                {/* Short Description Summary */}
                                {product.short_description && (
                                    <p className="text-sm text-muted-foreground leading-relaxed mb-6">
                                        {resolveBilingual(product.short_description)}
                                    </p>
                                )}

                                {/* ================================================= */}
                                {/* 1. COLOR VARIANT SELECTOR                        */}
                                {/* ================================================= */}
                                {colors.length > 0 && (
                                    <div className="mb-6 p-4 rounded-2xl bg-card border border-border/70">
                                        <div className="flex items-center justify-between mb-3">
                                            <span className="text-xs font-bold text-foreground">
                                                {t('product.color')}:{' '}
                                                <span className="font-extrabold text-primary">
                                                    {selectedColor ? resolveBilingual(selectedColor.name) : ''}
                                                </span>
                                            </span>
                                            <span className="text-[11px] text-muted-foreground">
                                                {colors.length} choices
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-3">
                                            {colors.map((color) => {
                                                const isSelected = selectedColor?.value === color.value;
                                                return (
                                                    <button
                                                        key={color.value}
                                                        type="button"
                                                        onClick={() => handleColorSelect(color)}
                                                        className={`group relative flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                                                            isSelected
                                                                ? 'border-primary bg-primary/10 text-primary shadow-xs ring-2 ring-primary/30'
                                                                : 'border-border/80 bg-background text-foreground hover:border-primary/50'
                                                        }`}
                                                    >
                                                        <span
                                                            className="size-5 rounded-full border border-black/20 shadow-inner shrink-0 flex items-center justify-center"
                                                            style={{ backgroundColor: color.hex || '#888' }}
                                                        >
                                                            {isSelected && (
                                                                <Check className="size-3 text-white drop-shadow-md stroke-[3]" />
                                                            )}
                                                        </span>
                                                        <span>{resolveBilingual(color.name)}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {/* ================================================= */}
                                {/* 2. CONFIGURATION / STORAGE SELECTOR              */}
                                {/* ================================================= */}
                                {configs.length > 0 && (
                                    <div className="mb-6 p-4 rounded-2xl bg-card border border-border/70">
                                        <div className="flex items-center justify-between mb-3">
                                            <span className="text-xs font-bold text-foreground">
                                                {t('product.config')}:{' '}
                                                <span className="font-extrabold text-primary">
                                                    {selectedConfig ? resolveBilingual(selectedConfig.name) : ''}
                                                </span>
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                                            {configs.map((config) => {
                                                const isSelected = selectedConfig?.value === config.value;
                                                const diff = config.price_diff ? Number(config.price_diff) : 0;
                                                return (
                                                    <button
                                                        key={config.value}
                                                        type="button"
                                                        onClick={() => setSelectedConfig(config)}
                                                        className={`p-3 rounded-xl border text-start transition-all cursor-pointer ${
                                                            isSelected
                                                                ? 'border-primary bg-primary/10 text-primary ring-2 ring-primary/30 font-bold'
                                                                : 'border-border/80 bg-background text-foreground hover:border-primary/50'
                                                        }`}
                                                    >
                                                        <div className="text-xs font-bold">
                                                            {resolveBilingual(config.name)}
                                                        </div>
                                                        <div className="text-[11px] text-muted-foreground mt-0.5">
                                                            {diff > 0 ? `+$${diff.toFixed(2)}` : 'Included'}
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {/* ================================================= */}
                                {/* 3. SIZE / MODEL SELECTOR                         */}
                                {/* ================================================= */}
                                {sizes.length > 0 && (
                                    <div className="mb-6 p-4 rounded-2xl bg-card border border-border/70">
                                        <div className="flex items-center justify-between mb-3">
                                            <span className="text-xs font-bold text-foreground">
                                                {t('product.size')}:{' '}
                                                <span className="font-extrabold text-primary">
                                                    {selectedSize ? resolveBilingual(selectedSize.name) : ''}
                                                </span>
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2.5">
                                            {sizes.map((size) => {
                                                const isSelected = selectedSize?.value === size.value;
                                                const diff = size.price_diff ? Number(size.price_diff) : 0;
                                                return (
                                                    <button
                                                        key={size.value}
                                                        type="button"
                                                        onClick={() => setSelectedSize(size)}
                                                        className={`px-4 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                                                            isSelected
                                                                ? 'border-primary bg-primary/10 text-primary ring-2 ring-primary/30'
                                                                : 'border-border/80 bg-background text-foreground hover:border-primary/50'
                                                        }`}
                                                    >
                                                        <span>{resolveBilingual(size.name)}</span>
                                                        {diff > 0 && (
                                                            <span className="text-[10px] text-muted-foreground ms-1.5 font-normal">
                                                                (+${diff.toFixed(2)})
                                                            </span>
                                                        )}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {/* ================================================= */}
                                {/* QUANTITY & CTA BUTTONS                           */}
                                {/* ================================================= */}
                                <div className="space-y-4 pt-2">
                                    <div className="flex items-center gap-4">
                                        {/* Quantity Stepper */}
                                        <div className="flex items-center border border-border/80 rounded-2xl bg-muted/40 p-1">
                                            <button
                                                type="button"
                                                disabled={quantity <= 1 || isOutOfStock}
                                                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                                className="size-9 rounded-xl flex items-center justify-center hover:bg-card text-foreground disabled:opacity-40 transition-colors"
                                            >
                                                <Minus className="size-3.5" />
                                            </button>
                                            <span className="w-12 text-center font-bold text-sm">
                                                {quantity}
                                            </span>
                                            <button
                                                type="button"
                                                disabled={quantity >= maxStock || isOutOfStock}
                                                onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                                                className="size-9 rounded-xl flex items-center justify-center hover:bg-card text-foreground disabled:opacity-40 transition-colors"
                                            >
                                                <Plus className="size-3.5" />
                                            </button>
                                        </div>

                                        {/* Add to Cart Button */}
                                        <Button
                                            size="lg"
                                            disabled={isOutOfStock}
                                            onClick={() => handleAddToCart(false)}
                                            className="flex-1 h-12 rounded-2xl font-black text-sm gap-2 shadow-md relative overflow-hidden"
                                        >
                                            <ShoppingBag className="size-4" />
                                            <span>
                                                {addedToast ? t('product.added_to_cart') : t('product.add_to_cart')}
                                            </span>
                                            <span className="text-xs font-normal opacity-85 ms-1">
                                                (${(currentPrice * quantity).toFixed(2)})
                                            </span>
                                        </Button>
                                    </div>

                                    {/* Buy Now Button */}
                                    <Button
                                        size="lg"
                                        variant="outline"
                                        disabled={isOutOfStock}
                                        onClick={() => handleAddToCart(true)}
                                        className="w-full h-11 rounded-2xl font-bold text-xs gap-2 border-primary/40 hover:bg-primary/5 hover:border-primary text-primary"
                                    >
                                        <Sparkles className="size-4" />
                                        <span>{t('product.buy_now')}</span>
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ========================================================= */}
                    {/* TABS: Description, Specs, Shipping Policies               */}
                    {/* ========================================================= */}
                    <div className="mt-16 pt-8 border-t border-border/70">
                        <div className="flex border-b border-border/70 gap-6 text-sm font-bold">
                            <button
                                type="button"
                                onClick={() => setActiveTab('overview')}
                                className={`pb-3 border-b-2 transition-all cursor-pointer ${
                                    activeTab === 'overview'
                                        ? 'border-primary text-primary'
                                        : 'border-transparent text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {t('product.overview')}
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('specs')}
                                className={`pb-3 border-b-2 transition-all cursor-pointer ${
                                    activeTab === 'specs'
                                        ? 'border-primary text-primary'
                                        : 'border-transparent text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {t('product.specifications')}
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('shipping')}
                                className={`pb-3 border-b-2 transition-all cursor-pointer ${
                                    activeTab === 'shipping'
                                        ? 'border-primary text-primary'
                                        : 'border-transparent text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {t('product.shipping_returns')}
                            </button>
                        </div>

                        <div className="py-6">
                            {activeTab === 'overview' && (
                                <div className="prose dark:prose-invert max-w-none text-muted-foreground text-sm leading-relaxed space-y-4">
                                    <p className="text-base text-foreground font-medium">
                                        {resolveBilingual(product.description)}
                                    </p>
                                    {product.short_description && (
                                        <p>{resolveBilingual(product.short_description)}</p>
                                    )}
                                </div>
                            )}

                            {activeTab === 'specs' && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl text-xs">
                                    <div className="flex justify-between p-3 rounded-xl bg-muted/40 border border-border/60">
                                        <span className="text-muted-foreground">SKU Code</span>
                                        <span className="font-mono font-semibold text-foreground">
                                            {product.sku || 'N/A'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between p-3 rounded-xl bg-muted/40 border border-border/60">
                                        <span className="text-muted-foreground">{t('field.brand')}</span>
                                        <span className="font-semibold text-foreground">
                                            {product.brand ? resolveBilingual(product.brand.name) : 'Generic'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between p-3 rounded-xl bg-muted/40 border border-border/60">
                                        <span className="text-muted-foreground">{t('field.category')}</span>
                                        <span className="font-semibold text-foreground">
                                            {product.category ? resolveBilingual(product.category.name) : 'General'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between p-3 rounded-xl bg-muted/40 border border-border/60">
                                        <span className="text-muted-foreground">Store Vendor</span>
                                        <span className="font-semibold text-foreground">
                                            {product.store ? resolveBilingual(product.store.name) : 'Direct'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between p-3 rounded-xl bg-muted/40 border border-border/60">
                                        <span className="text-muted-foreground">Available Stock</span>
                                        <span className="font-semibold text-foreground">
                                            {product.stock_quantity} units
                                        </span>
                                    </div>
                                    <div className="flex justify-between p-3 rounded-xl bg-muted/40 border border-border/60">
                                        <span className="text-muted-foreground">Product Status</span>
                                        <span className="font-semibold uppercase text-emerald-600">
                                            {product.status}
                                        </span>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'shipping' && (
                                <div className="space-y-4 max-w-2xl text-xs text-muted-foreground leading-relaxed">
                                    <div className="p-4 rounded-2xl bg-muted/40 border border-border/60">
                                        <h4 className="font-bold text-foreground mb-1">
                                            Global Express & Domestic Courier
                                        </h4>
                                        <p>
                                            Orders are handled directly from the verified vendor warehouse within 24-48 business hours. Tracking numbers are provided immediately upon courier dispatch.
                                        </p>
                                    </div>
                                    <div className="p-4 rounded-2xl bg-muted/40 border border-border/60">
                                        <h4 className="font-bold text-foreground mb-1">
                                            14-Day Guarantee & Returns Policy
                                        </h4>
                                        <p>
                                            If your item arrives defective, damaged, or significantly not as described, return it in original packaging within 14 days for a replacement or full refund.
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* ========================================================= */}
                    {/* CUSTOMER REVIEWS CRUD SECTION                             */}
                    {/* ========================================================= */}
                    <section id="customer-reviews" className="mt-16 pt-12 border-t border-border/70 scroll-mt-24">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                            <div>
                                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2.5">
                                    <MessageSquare className="size-6 text-primary" />
                                    <span>{t('product.customer_reviews')}</span>
                                </h2>
                                <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                                    Real ratings and verified feedback from genuine customers.
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
                            {/* Rating Breakdown Metrics Card (4 cols) */}
                            <div className="lg:col-span-4 rounded-3xl border border-border/70 bg-card p-6 shadow-xs flex flex-col justify-between">
                                <div className="text-center pb-6 border-b border-border/60">
                                    <div className="text-5xl font-black text-foreground mb-2">
                                        {Number(product.rating_cache).toFixed(1)}
                                    </div>
                                    <div className="flex items-center justify-center gap-1 text-amber-500 mb-2">
                                        {[1, 2, 3, 4, 5].map((s) => (
                                            <Star
                                                key={s}
                                                className={`size-5 ${
                                                    s <= Math.round(Number(product.rating_cache))
                                                        ? 'fill-amber-400 text-amber-400'
                                                        : 'text-muted-foreground/30'
                                                }`}
                                            />
                                        ))}
                                    </div>
                                    <span className="text-xs text-muted-foreground">
                                        Based on {reviews.length} approved reviews
                                    </span>
                                </div>

                                {/* Star percentages */}
                                <div className="space-y-2 pt-6 text-xs">
                                    {[5, 4, 3, 2, 1].map((star) => {
                                        const percent = ratingBreakdown[star as 1 | 2 | 3 | 4 | 5];
                                        return (
                                            <div key={star} className="flex items-center gap-2">
                                                <span className="w-10 text-muted-foreground font-semibold flex items-center gap-1">
                                                    <span>{star}</span>
                                                    <Star className="size-3 fill-amber-400 text-amber-400" />
                                                </span>
                                                <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                                                    <div
                                                        className="h-full bg-amber-400 rounded-full transition-all duration-500"
                                                        style={{ width: `${percent}%` }}
                                                    />
                                                </div>
                                                <span className="w-8 text-end text-muted-foreground font-mono">
                                                    {percent}%
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* User Review Action Area (8 cols) */}
                            <div className="lg:col-span-8 flex flex-col justify-center">
                                {/* SCENARIO 1: User has ALREADY reviewed (Approved or Pending) */}
                                {userReview ? (
                                    <div className="rounded-3xl border-2 border-primary/40 bg-primary/5 p-6 shadow-xs relative">
                                        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                                            <div className="flex items-center gap-2">
                                                <div className="size-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">
                                                    {userReview.user?.name.charAt(0) || 'U'}
                                                </div>
                                                <div>
                                                    <span className="font-bold text-sm text-foreground">
                                                        {t('product.your_review')}
                                                    </span>
                                                    <span className="text-[11px] text-muted-foreground ms-2">
                                                        ({new Date(userReview.created_at).toLocaleDateString()})
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Status Badge */}
                                            {userReview.is_approved ? (
                                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-bold">
                                                    <CheckCircle2 className="size-3.5" />
                                                    <span>Approved & Live</span>
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-xs font-bold">
                                                    <Clock className="size-3.5" />
                                                    <span>{t('review.pending_badge')}</span>
                                                </span>
                                            )}
                                        </div>

                                        {/* Moderation notice banner if pending */}
                                        {!userReview.is_approved && (
                                            <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2 leading-relaxed">
                                                <AlertCircle className="size-4 shrink-0 mt-0.5" />
                                                <span>{t('product.moderation_notice')}</span>
                                            </div>
                                        )}

                                        {/* User Rating Stars */}
                                        <div className="flex items-center gap-1 text-amber-400 mb-3">
                                            {[1, 2, 3, 4, 5].map((s) => (
                                                <Star
                                                    key={s}
                                                    className={`size-4 ${
                                                        s <= userReview.rating
                                                            ? 'fill-current'
                                                            : 'text-muted-foreground/30'
                                                    }`}
                                                />
                                            ))}
                                            <span className="font-bold text-xs text-foreground ms-1">
                                                {userReview.rating} / 5
                                            </span>
                                        </div>

                                        {/* User Comment */}
                                        <p className="text-sm text-foreground/90 leading-relaxed mb-5 bg-background/60 p-4 rounded-2xl border border-border/60">
                                            "{userReview.comment}"
                                        </p>

                                        {/* Review Actions: Edit & Delete */}
                                        <div className="flex items-center gap-2 justify-end">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={handleOpenEditReview}
                                                className="text-xs font-semibold gap-1.5 h-8 rounded-xl"
                                            >
                                                <Edit2 className="size-3.5" />
                                                <span>{t('product.edit_review')}</span>
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="destructive"
                                                onClick={handleDeleteReview}
                                                className="text-xs font-semibold gap-1.5 h-8 rounded-xl"
                                            >
                                                <Trash2 className="size-3.5" />
                                                <span>{t('product.delete_review')}</span>
                                            </Button>
                                        </div>
                                    </div>
                                ) : currentUser ? (
                                    /* SCENARIO 2: Authenticated user has NOT yet reviewed - Write Form */
                                    <form
                                        onSubmit={handleCreateReview}
                                        className="rounded-3xl border border-border/70 bg-card p-6 shadow-xs"
                                    >
                                        <h3 className="text-base font-bold text-foreground mb-1">
                                            {t('product.write_review')}
                                        </h3>
                                        <p className="text-xs text-muted-foreground mb-4">
                                            Share your experience with other shoppers. Reviews are approved by moderators before appearing publicly.
                                        </p>

                                        {/* Interactive Star Picker */}
                                        <div className="mb-4">
                                            <Label className="text-xs font-bold mb-1.5 block">
                                                {t('review.rating')}
                                            </Label>
                                            <div className="flex items-center gap-1.5">
                                                {[1, 2, 3, 4, 5].map((star) => (
                                                    <button
                                                        key={star}
                                                        type="button"
                                                        onMouseEnter={() => setHoverRating(star)}
                                                        onMouseLeave={() => setHoverRating(0)}
                                                        onClick={() => setSelectedRating(star)}
                                                        className="p-1 transition-transform hover:scale-125 cursor-pointer"
                                                    >
                                                        <Star
                                                            className={`size-7 ${
                                                                star <= (hoverRating || selectedRating)
                                                                    ? 'fill-amber-400 text-amber-400'
                                                                    : 'text-muted-foreground/30'
                                                            }`}
                                                        />
                                                    </button>
                                                ))}
                                                <span className="ms-2 font-bold text-xs text-foreground">
                                                    {selectedRating === 5
                                                        ? '5 - Excellent'
                                                        : selectedRating === 4
                                                        ? '4 - Very Good'
                                                        : selectedRating === 3
                                                        ? '3 - Good'
                                                        : selectedRating === 2
                                                        ? '2 - Fair'
                                                        : '1 - Poor'}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Comment Textarea */}
                                        <div className="mb-4">
                                            <Label htmlFor="review-comment" className="text-xs font-bold mb-1.5 block">
                                                {t('review.comment')}
                                            </Label>
                                            <Textarea
                                                id="review-comment"
                                                rows={3}
                                                value={commentText}
                                                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setCommentText(e.target.value)}
                                                placeholder="What did you like or dislike? How does it perform?"
                                                className="text-xs rounded-xl"
                                                required
                                            />
                                        </div>

                                        <Button
                                            type="submit"
                                            disabled={isSubmittingReview || !commentText.trim()}
                                            className="font-bold text-xs h-10 rounded-xl px-5 gap-2"
                                        >
                                            <Sparkles className="size-4" />
                                            <span>
                                                {isSubmittingReview ? 'Submitting...' : t('review.submit')}
                                            </span>
                                        </Button>
                                    </form>
                                ) : (
                                    /* SCENARIO 3: Guest user prompt */
                                    <div className="rounded-3xl border border-dashed border-border/80 bg-muted/20 p-8 text-center">
                                        <div className="size-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto mb-3">
                                            <MessageSquare className="size-6" />
                                        </div>
                                        <h3 className="font-bold text-base text-foreground mb-1">
                                            Have you purchased this product?
                                        </h3>
                                        <p className="text-xs text-muted-foreground max-w-sm mx-auto mb-4">
                                            {t('product.sign_in_to_review')}
                                        </p>
                                        <Button size="sm" asChild className="text-xs font-bold rounded-xl px-5">
                                            <Link href="/login">{t('nav.signin')}</Link>
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* List of Public Approved Customer Reviews */}
                        <div className="space-y-4">
                            <h3 className="text-lg font-bold text-foreground">
                                Customer Opinions ({reviews.length})
                            </h3>

                            {reviews.length === 0 ? (
                                <div className="rounded-2xl border border-border/70 bg-card p-8 text-center text-muted-foreground text-xs">
                                    {t('review.no_reviews')}
                                </div>
                            ) : (
                                reviews.map((rev) => (
                                    <div
                                        key={rev.id}
                                        className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs transition-colors hover:border-border"
                                    >
                                        <div className="flex items-start justify-between gap-2 mb-2">
                                            <div className="flex items-center gap-3">
                                                <div className="size-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                                                    {rev.user?.name.charAt(0) || 'U'}
                                                </div>
                                                <div>
                                                    <div className="font-bold text-sm text-foreground flex items-center gap-1.5">
                                                        <span>{rev.user?.name || 'Verified Customer'}</span>
                                                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold border border-emerald-500/20">
                                                            {t('review.verified_purchase')}
                                                        </span>
                                                    </div>
                                                    <span className="text-[11px] text-muted-foreground">
                                                        {new Date(rev.created_at).toLocaleDateString()}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Stars */}
                                            <div className="flex items-center text-amber-400">
                                                {[1, 2, 3, 4, 5].map((s) => (
                                                    <Star
                                                        key={s}
                                                        className={`size-3.5 ${
                                                            s <= rev.rating
                                                                ? 'fill-current'
                                                                : 'text-muted-foreground/30'
                                                        }`}
                                                    />
                                                ))}
                                            </div>
                                        </div>

                                        <p className="text-xs text-foreground/90 leading-relaxed mt-3">
                                            {rev.comment}
                                        </p>
                                    </div>
                                ))
                            )}
                        </div>
                    </section>

                    {/* ========================================================= */}
                    {/* RELATED PRODUCTS SECTION                                  */}
                    {/* ========================================================= */}
                    {relatedProducts.length > 0 && (
                        <section className="mt-16 pt-12 border-t border-border/70">
                            <div className="flex items-center justify-between mb-8">
                                <div>
                                    <h2 className="text-2xl font-black tracking-tight text-foreground">
                                        {t('product.related_products')}
                                    </h2>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        {t('product.related_sub')}
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                                {relatedProducts.map((rel) => {
                                    const relPrice = Number(rel.price);
                                    const relImg =
                                        rel.thumbnail ||
                                        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop';
                                    return (
                                        <div
                                            key={rel.id}
                                            className="group rounded-3xl border border-border/70 bg-card p-4 shadow-xs flex flex-col justify-between transition-all hover:border-primary/50 hover:shadow-lg relative overflow-hidden"
                                        >
                                            <div>
                                                <Link
                                                    href={`/products/${rel.slug}`}
                                                    className="block relative aspect-square rounded-2xl overflow-hidden bg-muted/40 mb-3 border border-border/50 group/img"
                                                >
                                                    <img
                                                        src={relImg}
                                                        alt={resolveBilingual(rel.name)}
                                                        className="w-full h-full object-cover transition-transform duration-300 group-hover/img:scale-105"
                                                    />
                                                </Link>

                                                <h3 className="font-bold text-xs tracking-tight text-foreground line-clamp-2 group-hover:text-primary transition-colors mb-2">
                                                    <Link href={`/products/${rel.slug}`}>
                                                        {resolveBilingual(rel.name)}
                                                    </Link>
                                                </h3>

                                                <div className="flex items-center gap-1 text-[11px] text-amber-500 mb-2">
                                                    <Star className="size-3 fill-current" />
                                                    <span className="font-bold text-foreground">
                                                        {Number(rel.rating_cache).toFixed(1)}
                                                    </span>
                                                    <span className="text-muted-foreground">
                                                        ({rel.reviews_count})
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="pt-3 border-t border-border/60 flex items-center justify-between">
                                                <span className="text-base font-black text-foreground">
                                                    ${relPrice.toFixed(2)}
                                                </span>
                                                <Button
                                                    size="sm"
                                                    asChild
                                                    variant="ghost"
                                                    className="h-8 text-xs font-semibold text-primary"
                                                >
                                                    <Link href={`/products/${rel.slug}`}>
                                                        <span>View</span>
                                                        <ArrowIcon className="size-3 ms-1" />
                                                    </Link>
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    )}
                </div>
            </main>

            {/* Modal Dialog for Editing User's Existing Review */}
            <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{t('product.edit_review')}</DialogTitle>
                        <DialogDescription className="text-xs">
                            Updating your review will resubmit it for administrator moderation.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleUpdateReview} className="space-y-4 py-2">
                        <div>
                            <Label className="text-xs font-bold mb-1.5 block">
                                {t('review.rating')}
                            </Label>
                            <div className="flex items-center gap-1.5">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                        key={star}
                                        type="button"
                                        onClick={() => editReviewForm.setData('rating', star)}
                                        className="p-1 cursor-pointer"
                                    >
                                        <Star
                                            className={`size-6 ${
                                                star <= editReviewForm.data.rating
                                                    ? 'fill-amber-400 text-amber-400'
                                                    : 'text-muted-foreground/30'
                                            }`}
                                        />
                                    </button>
                                ))}
                                <span className="font-bold text-xs ms-2">
                                    {editReviewForm.data.rating} / 5
                                </span>
                            </div>
                        </div>

                        <div>
                            <Label htmlFor="edit-comment" className="text-xs font-bold mb-1.5 block">
                                {t('review.comment')}
                            </Label>
                            <Textarea
                                id="edit-comment"
                                rows={4}
                                value={editReviewForm.data.comment}
                                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => editReviewForm.setData('comment', e.target.value)}
                                className="text-xs"
                                required
                            />
                        </div>

                        <DialogFooter className="gap-2 sm:gap-0">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setEditModalOpen(false)}
                                className="text-xs font-semibold"
                            >
                                {t('action.cancel')}
                            </Button>
                            <Button
                                type="submit"
                                disabled={editReviewForm.processing}
                                className="text-xs font-bold"
                            >
                                {editReviewForm.processing ? 'Saving...' : t('action.save')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Footer matching MV-Store branding */}
            <footer className="mt-20 border-t border-border/70 bg-card py-12 text-xs text-muted-foreground">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <StoreLogo />
                        <span>{t('store.hero_badge')}</span>
                    </div>
                    <div>{t('store.footer_copy')}</div>
                </div>
            </footer>
        </div>
    );
}
