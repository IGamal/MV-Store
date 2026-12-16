import React, { useState, useMemo, Fragment } from 'react';
import { Head, Link, usePage, router, useForm } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { useCart } from '@/hooks/use-cart';
import { useWishlist } from '@/hooks/use-wishlist';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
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
    Heart,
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
    Sparkles,
    MessageSquare,
    ExternalLink,
    Bell,
    Send,
    HelpCircle,
    Layers,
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
    images?: Array<{ id: number; image_path: string; is_primary?: boolean }>;
    store?: { id: number; name: Record<string, string>; slug: string };
    category?: { id: number; name: Record<string, string>; slug: string };
}

interface QuestionItem {
    id: number;
    question: string;
    created_at: string;
    user?: { id: number; name: string };
    answers?: Array<{
        id: number;
        answer: string;
        is_vendor_answer: boolean;
        created_at: string;
        user?: { id: number; name: string; role: string };
    }>;
}

interface ProductPageProps {
    product: ProductData;
    reviews: ReviewData[];
    userReview?: ReviewData | null;
    relatedProducts: RelatedProduct[];
    questions?: QuestionItem[];
    frequentlyBoughtTogether?: RelatedProduct[];
}

export default function ProductShow({
    product,
    reviews = [],
    userReview = null,
    relatedProducts = [],
    questions = [],
    frequentlyBoughtTogether = [],
}: ProductPageProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();
    const { addItem, toggleCart } = useCart();
    const { isInWishlist, toggleWishlist } = useWishlist();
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

    // Stock Alert, Q&A, and Vendor Chat states
    const [alertEmail, setAlertEmail] = useState('');
    const [chatModalOpen, setChatModalOpen] = useState(false);
    const [chatMessage, setChatMessage] = useState('');
    const [isSendingChat, setIsSendingChat] = useState(false);
    const [newQuestion, setNewQuestion] = useState('');
    const [isSubmittingQuestion, setIsSubmittingQuestion] = useState(false);
    const [answeringQuestionId, setAnsweringQuestionId] = useState<number | null>(null);
    const [newAnswer, setNewAnswer] = useState('');
    const [isSubmittingAnswer, setIsSubmittingAnswer] = useState(false);
    const [deleteReviewDialogOpen, setDeleteReviewDialogOpen] = useState(false);

    // Dynamic Price Calculation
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

        // Add variant color images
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
    const [activeTab, setActiveTab] = useState<'overview' | 'specs' | 'shipping' | 'qa'>('overview');

    // Add to Cart / Buy Now handler
    const [addedToast, setAddedToast] = useState(false);
    const handleAddToCart = (goToCheckout = false) => {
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
            quantity,
            { silent: goToCheckout }
        );

        if (goToCheckout) {
            router.visit('/checkout');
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
            toast.error(
                isRtl
                    ? 'يرجى كتابة تعليق لا يقل عن 5 أحرف.'
                    : 'Please provide a comment with at least 5 characters.'
            );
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
        setDeleteReviewDialogOpen(true);
    };

    const confirmDeleteReview = () => {
        if (!userReview) return;
        router.delete(`/reviews/${userReview.id}`, {
            preserveScroll: true,
            onSuccess: () => setDeleteReviewDialogOpen(false),
            onError: () => toast.error(isRtl ? 'تعذّر حذف التقييم.' : 'Failed to delete review.'),
        });
    };

    // Rating breakdown percentages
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
        <StorefrontLayout>
            <Head title={`${titleText} | MV-Store`} />

            {/* Breadcrumbs Navigation */}
            <nav className="bg-muted/30 border-b border-border/60 py-3.5 text-xs">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center gap-2 text-muted-foreground overflow-x-auto whitespace-nowrap">
                    <Link href="/" className="hover:text-foreground transition-colors font-medium">
                        {t('nav.home')}
                    </Link>
                    <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                    {product.category && (
                        <>
                            <Link
                                href="/#all-products-section"
                                className="hover:text-foreground transition-colors font-medium"
                            >
                                {resolveBilingual(product.category.name, 'Category')}
                            </Link>
                            <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                        </>
                    )}
                    <span className="font-semibold text-foreground truncate max-w-xs sm:max-w-md">
                        {titleText}
                    </span>
                </div>
            </nav>

            {/* Main Product Showcase Section */}
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 xl:gap-14 items-start">
                    {/* ========================================================= */}
                    {/* LEFT COLUMN: Gallery with Hero Preview & Thumbnails       */}
                    {/* ========================================================= */}
                    <div className="space-y-4">
                        {/* Main Preview Frame */}
                        <div className="relative aspect-square w-full rounded-3xl border border-border/70 bg-card p-6 sm:p-8 shadow-xs flex items-center justify-center overflow-hidden group">
                            {discountPercent > 0 && (
                                <div className="absolute top-4 start-4 z-10 px-3 py-1 rounded-full bg-red-600 text-white font-extrabold text-xs shadow-md">
                                    -{discountPercent}% {t('store.off')}
                                </div>
                            )}

                            {/* Floating Heart Toggle */}
                            <button
                                type="button"
                                onClick={() => toggleWishlist(product.id)}
                                className="absolute top-4 end-4 z-20 size-10 rounded-full bg-background/85 backdrop-blur-md border border-border/80 hover:bg-card transition-all flex items-center justify-center shadow-md cursor-pointer group/heart"
                                title={
                                    isInWishlist(product.id)
                                        ? isRtl
                                            ? 'إزالة من المفضلة'
                                            : 'Remove from wishlist'
                                        : isRtl
                                        ? 'إضافة إلى المفضلة'
                                        : 'Add to wishlist'
                                }
                            >
                                <Heart
                                    className={`size-5 transition-transform group-hover/heart:scale-110 ${
                                        isInWishlist(product.id)
                                            ? 'text-red-500 fill-red-500'
                                            : 'text-muted-foreground group-hover/heart:text-red-500'
                                    }`}
                                />
                            </button>

                            {selectedColor && (
                                <div className="absolute bottom-4 start-4 z-10 px-3 py-1 rounded-full bg-background/85 backdrop-blur-md border border-border/80 text-xs font-semibold text-foreground flex items-center gap-1.5 shadow-xs">
                                    <span
                                        className="size-3 rounded-full border border-black/10"
                                        style={{ backgroundColor: selectedColor.hex || '#666' }}
                                    />
                                    <span>{resolveBilingual(selectedColor.name)}</span>
                                </div>
                            )}

                            <img
                                src={activeImage}
                                alt={titleText}
                                className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105 select-none"
                                onError={(e) => {
                                    (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop';
                                }}
                            />
                        </div>

                        {/* Thumbnails Strip */}
                        <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-thin">
                            {allGalleryImages.map((img, idx) => {
                                const isSelected = activeImage === img.url;
                                return (
                                    <button
                                        key={idx}
                                        type="button"
                                        onClick={() => setActiveImage(img.url)}
                                        className={`size-20 rounded-2xl border-2 overflow-hidden bg-card shrink-0 transition-all p-1.5 cursor-pointer relative ${
                                            isSelected
                                                ? 'border-primary ring-2 ring-primary/30 shadow-md scale-102'
                                                : 'border-border/70 hover:border-muted-foreground/40 opacity-75 hover:opacity-100'
                                        }`}
                                    >
                                        <img
                                            src={img.url}
                                            alt={isRtl ? `صورة مصغرة ${idx + 1}` : `Thumbnail ${idx + 1}`}
                                            className="w-full h-full object-cover rounded-xl"
                                            onError={(e) => {
                                                (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300&auto=format&fit=crop';
                                            }}
                                        />
                                        {img.variantColor && (
                                            <span className="absolute bottom-1 end-1 size-2 rounded-full bg-primary ring-1 ring-background" />
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Trust Badges */}
                        <div className="grid grid-cols-2 gap-3 pt-3 text-xs text-muted-foreground">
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
                    {/* RIGHT COLUMN: Details, Variants, Price & Add-to-Cart      */}
                    {/* ========================================================= */}
                    <div className="space-y-6">
                        {/* Store Vendor & Brand Pill */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            {product.store && (
                                <Link
                                    href={`/stores/${product.store.slug}`}
                                    className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-primary/10 text-primary border border-primary/20 text-xs font-bold hover:bg-primary/20 hover:border-primary/40 transition-all cursor-pointer group"
                                >
                                    <StoreIcon className="size-3.5 text-primary group-hover:scale-110 transition-transform" />
                                    <span>
                                        {t('product.sold_by')}{' '}
                                        <span className="underline decoration-primary/40 underline-offset-2 font-extrabold group-hover:text-primary">
                                            {resolveBilingual(product.store.name, 'Store')}
                                        </span>
                                    </span>
                                    <CheckCircle2 className="size-3.5 text-emerald-500" />
                                </Link>
                            )}

                            {product.brand && (
                                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-lg bg-muted text-muted-foreground border border-border/60">
                                    {resolveBilingual(product.brand.name)}
                                </span>
                            )}
                        </div>

                        {/* Product Title */}
                        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-foreground leading-tight">
                            {titleText}
                        </h1>

                        {/* Rating, SKU & Stock info */}
                        <div className="flex flex-wrap items-center gap-4 text-xs">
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
                                    <span>{isRtl ? 'رمز المنتج (SKU): ' : 'SKU: '}</span>
                                    <span className="font-mono font-medium text-foreground">
                                        {product.sku}
                                    </span>
                                </div>
                            )}

                            {/* Stock Indicator */}
                            <div className="inline-flex items-center gap-1.5">
                                <span
                                    className={`size-2 rounded-full ${
                                        isOutOfStock ? 'bg-red-500' : 'bg-emerald-500 animate-pulse'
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

                        {/* Dynamic Pricing Box */}
                        <div className="p-4 sm:p-5 rounded-3xl bg-muted/30 border border-border/70 flex items-baseline justify-between">
                            <div>
                                <div className="flex items-baseline gap-3">
                                    <span className="text-3xl sm:text-4xl font-black text-foreground">
                                        {format(currentPrice)}
                                    </span>
                                    {currentCompareAtPrice && currentCompareAtPrice > currentPrice && (
                                        <span className="text-base sm:text-lg text-muted-foreground line-through font-medium">
                                            {format(currentCompareAtPrice)}
                                        </span>
                                    )}
                                </div>
                                {discountPercent > 0 && (
                                    <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
                                        {t('store.save')} {format(currentCompareAtPrice! - currentPrice)} ({discountPercent}% {t('store.off')})
                                    </p>
                                )}
                            </div>

                            <div className="text-end text-xs text-muted-foreground">
                                <span>{isRtl ? 'شامل ضريبة القيمة المضافة.' : 'Tax included.'}</span>
                            </div>
                        </div>

                        {/* Short Summary Description */}
                        {product.short_description && (
                            <p className="text-sm text-muted-foreground leading-relaxed">
                                {resolveBilingual(product.short_description)}
                            </p>
                        )}

                        {/* ================================================= */}
                        {/* 1. COLOR VARIANT SELECTOR                         */}
                        {/* ================================================= */}
                        {colors.length > 0 && (
                            <div className="p-4 rounded-2xl bg-card border border-border/70 space-y-3">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="font-bold text-foreground">
                                        {t('product.color')}:{' '}
                                        <span className="font-extrabold text-primary">
                                            {selectedColor ? resolveBilingual(selectedColor.name) : ''}
                                        </span>
                                    </span>
                                    <span className="text-muted-foreground">
                                        {colors.length} {isRtl ? 'خيارات' : 'choices'}
                                    </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-2.5">
                                    {colors.map((color) => {
                                        const isSelected = selectedColor?.value === color.value;
                                        return (
                                            <button
                                                key={color.value}
                                                type="button"
                                                onClick={() => handleColorSelect(color)}
                                                className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                                                    isSelected
                                                        ? 'border-primary bg-primary/10 text-primary ring-2 ring-primary/30 shadow-xs'
                                                        : 'border-border/80 bg-background text-foreground hover:border-primary/50'
                                                }`}
                                            >
                                                <span
                                                    className="size-4.5 rounded-full border border-black/20 shadow-inner shrink-0 flex items-center justify-center"
                                                    style={{ backgroundColor: color.hex || '#888' }}
                                                >
                                                    {isSelected && (
                                                        <Check className="size-2.5 text-white drop-shadow-md stroke-[3]" />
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
                        {/* 2. CONFIGURATION / STORAGE SELECTOR               */}
                        {/* ================================================= */}
                        {configs.length > 0 && (
                            <div className="p-4 rounded-2xl bg-card border border-border/70 space-y-3">
                                <div className="text-xs font-bold text-foreground">
                                    {t('product.config')}:{' '}
                                    <span className="font-extrabold text-primary">
                                        {selectedConfig ? resolveBilingual(selectedConfig.name) : ''}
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
                                                    {diff > 0 ? `+${format(diff)}` : isRtl ? 'مشمول' : 'Included'}
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* ================================================= */}
                        {/* 3. SIZE / MODEL SELECTOR                          */}
                        {/* ================================================= */}
                        {sizes.length > 0 && (
                            <div className="p-4 rounded-2xl bg-card border border-border/70 space-y-3">
                                <div className="text-xs font-bold text-foreground">
                                    {t('product.size')}:{' '}
                                    <span className="font-extrabold text-primary">
                                        {selectedSize ? resolveBilingual(selectedSize.name) : ''}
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
                                                        (+{format(diff)})
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* ================================================= */}
                        {/* QUANTITY & ACTION BUTTONS                         */}
                        {/* ================================================= */}
                        <div className="space-y-3 pt-2">
                            <div className="flex items-center gap-4">
                                {/* Quantity Stepper */}
                                <div className="flex items-center border border-border/80 rounded-2xl bg-muted/40 p-1">
                                    <button
                                        type="button"
                                        disabled={quantity <= 1 || isOutOfStock}
                                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                        className="size-9 rounded-xl flex items-center justify-center hover:bg-card text-foreground disabled:opacity-40 transition-colors cursor-pointer"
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
                                        className="size-9 rounded-xl flex items-center justify-center hover:bg-card text-foreground disabled:opacity-40 transition-colors cursor-pointer"
                                    >
                                        <Plus className="size-3.5" />
                                    </button>
                                </div>

                                {/* Add to Cart Button */}
                                <Button
                                    size="lg"
                                    disabled={isOutOfStock}
                                    onClick={() => handleAddToCart(false)}
                                    className="flex-1 h-12 rounded-2xl font-black text-sm gap-2 shadow-md relative overflow-hidden cursor-pointer"
                                >
                                    <ShoppingBag className="size-4" />
                                    <span>
                                        {addedToast ? t('product.added_to_cart') : t('product.add_to_cart')}
                                    </span>
                                    <span className="text-xs font-normal opacity-85 ms-1">
                                        ({format(currentPrice * quantity)})
                                    </span>
                                </Button>
                            </div>

                            {/* Buy Now & Wishlist Buttons */}
                            <div className="grid grid-cols-2 gap-3">
                                <Button
                                    size="lg"
                                    variant="outline"
                                    disabled={isOutOfStock}
                                    onClick={() => handleAddToCart(true)}
                                    className="w-full h-11 rounded-2xl font-bold text-xs gap-2 border-primary/40 hover:bg-primary/5 hover:border-primary text-primary cursor-pointer"
                                >
                                    <Sparkles className="size-4" />
                                    <span>{t('product.buy_now')}</span>
                                </Button>

                                <Button
                                    size="lg"
                                    variant="outline"
                                    onClick={() => toggleWishlist(product.id)}
                                    className={`w-full h-11 rounded-2xl font-bold text-xs gap-2 cursor-pointer transition-colors ${
                                        isInWishlist(product.id)
                                            ? 'border-red-500/50 bg-red-500/10 text-red-600 dark:text-red-400'
                                            : 'border-border/80 text-foreground hover:bg-muted/40'
                                    }`}
                                >
                                    <Heart className={`size-4 ${isInWishlist(product.id) ? 'fill-current' : ''}`} />
                                    <span>
                                        {isInWishlist(product.id)
                                            ? isRtl
                                                ? 'في المفضلة'
                                                : 'Wishlisted'
                                            : isRtl
                                            ? 'إضافة إلى المفضلة'
                                            : 'Add to Wishlist'}
                                    </span>
                                </Button>
                            </div>

                            {/* Back in Stock Alert (Feature 7) */}
                            {isOutOfStock && (
                                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs space-y-2">
                                    <div className="font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                                        <Bell className="size-4" />
                                        <span>
                                            {isRtl
                                                ? 'نفد المخزون؟ احصل على إشعار فور توفره مجدداً!'
                                                : 'Out of Stock? Get Notified When Replenished!'}
                                        </span>
                                    </div>
                                    <p className="text-muted-foreground text-[11px]">
                                        {isRtl
                                            ? 'أدخل بريدك الإلكتروني أدناه وسنرسل لك تنبيهاً تلقائياً فور إعادة توفر هذا المنتج.'
                                            : 'Enter your email below and we will automatically send you an alert when this item is restocked.'}
                                    </p>
                                    <form
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            if (!alertEmail.trim()) return;
                                            router.post(
                                                `/products/${product.id}/stock-alert`,
                                                { email: alertEmail },
                                                {
                                                    preserveScroll: true,
                                                    onSuccess: () => {
                                                        toast.success(
                                                            isRtl
                                                                ? 'سنرسل لك بريداً إلكترونياً فور توفر هذا المنتج مجدداً!'
                                                                : "We'll email you as soon as this item is back in stock!"
                                                        );
                                                        setAlertEmail('');
                                                    },
                                                }
                                            );
                                        }}
                                        className="flex items-center gap-2 pt-1"
                                    >
                                        <Input
                                            type="email"
                                            placeholder="your@email.com"
                                            value={alertEmail}
                                            onChange={(e) => setAlertEmail(e.target.value)}
                                            required
                                            className="h-8 text-xs bg-background"
                                        />
                                        <Button size="sm" type="submit" className="h-8 text-xs shrink-0 font-bold cursor-pointer">
                                            {isRtl ? 'أبلغني' : 'Notify Me'}
                                        </Button>
                                    </form>
                                </div>
                            )}

                            {/* Merchant Storefront Box */}
                            {product.store && (
                                <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-2xs flex items-center justify-between gap-3 mt-4">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="size-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-base shrink-0">
                                            {resolveBilingual(product.store.name, 'Store').charAt(0)}
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5">
                                                <span className="font-bold text-xs text-foreground truncate">
                                                    {resolveBilingual(product.store.name, 'Store')}
                                                </span>
                                                <CheckCircle2 className="size-3.5 text-emerald-500 shrink-0" />
                                            </div>
                                            <p className="text-[11px] text-muted-foreground truncate">
                                                {t('store.verified_merchant')} • {isRtl ? 'محمي بنظام الضمان' : 'Escrow Protected'}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() => {
                                                if (!currentUser) {
                                                    toast.error(isRtl ? 'يرجى تسجيل الدخول لمراسلة التاجر.' : 'Please sign in to message the merchant.');
                                                    router.visit('/login');
                                                    return;
                                                }
                                                setChatModalOpen(true);
                                            }}
                                            className="rounded-xl text-xs font-bold gap-1 cursor-pointer"
                                        >
                                            <MessageSquare className="size-3" />
                                            <span>{isRtl ? 'مراسلة المتجر' : 'Chat'}</span>
                                        </Button>
                                        <Button size="sm" variant="outline" asChild className="rounded-xl text-xs font-bold border-primary/40 text-primary hover:bg-primary/10">
                                            <Link href={`/stores/${product.store.slug}`}>
                                                <span>{t('store.visit_store')}</span>
                                                {isRtl ? <ChevronLeft className="size-3 ms-1" /> : <ChevronRight className="size-3 ms-1" />}
                                            </Link>
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* ========================================================= */}
                {/* TABS: Description, Specifications, Shipping Policies      */}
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
                        <button
                            type="button"
                            onClick={() => setActiveTab('qa')}
                            className={`pb-3 border-b-2 transition-all cursor-pointer ${
                                activeTab === 'qa'
                                    ? 'border-primary text-primary'
                                    : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            {isRtl ? `الأسئلة والأجوبة (${questions.length})` : `Q&A (${questions.length})`}
                        </button>
                    </div>

                    <div className="py-6">
                        {activeTab === 'overview' && (
                            <div className="max-w-none text-muted-foreground text-sm leading-relaxed space-y-4">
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
                                <div className="flex justify-between p-3.5 rounded-xl bg-muted/40 border border-border/60">
                                    <span className="text-muted-foreground">{isRtl ? 'رمز المنتج (SKU)' : 'SKU Code'}</span>
                                    <span className="font-mono font-semibold text-foreground">
                                        {product.sku || (isRtl ? 'غير متوفر' : 'N/A')}
                                    </span>
                                </div>
                                <div className="flex justify-between p-3.5 rounded-xl bg-muted/40 border border-border/60">
                                    <span className="text-muted-foreground">{t('field.brand')}</span>
                                    <span className="font-semibold text-foreground">
                                        {product.brand ? resolveBilingual(product.brand.name) : (isRtl ? 'عام' : 'Generic')}
                                    </span>
                                </div>
                                <div className="flex justify-between p-3.5 rounded-xl bg-muted/40 border border-border/60">
                                    <span className="text-muted-foreground">{t('field.category')}</span>
                                    <span className="font-semibold text-foreground">
                                        {product.category ? resolveBilingual(product.category.name) : (isRtl ? 'عام' : 'General')}
                                    </span>
                                </div>
                                <div className="flex justify-between p-3.5 rounded-xl bg-muted/40 border border-border/60">
                                    <span className="text-muted-foreground">{isRtl ? 'البائع / المتجر' : 'Store Vendor'}</span>
                                    <span className="font-semibold text-foreground">
                                        {product.store ? (
                                            <Link
                                                href={`/stores/${product.store.slug}`}
                                                className="text-primary hover:underline font-bold inline-flex items-center gap-1"
                                            >
                                                <span>{resolveBilingual(product.store.name)}</span>
                                                <ExternalLink className="size-3" />
                                            </Link>
                                        ) : (
                                            (isRtl ? 'مباشر' : 'Direct')
                                        )}
                                    </span>
                                </div>
                                <div className="flex justify-between p-3.5 rounded-xl bg-muted/40 border border-border/60">
                                    <span className="text-muted-foreground">{isRtl ? 'المخزون المتاح' : 'Available Stock'}</span>
                                    <span className="font-semibold text-foreground">
                                        {product.stock_quantity} {isRtl ? 'وحدة' : 'units'}
                                    </span>
                                </div>
                                <div className="flex justify-between p-3.5 rounded-xl bg-muted/40 border border-border/60">
                                    <span className="text-muted-foreground">{isRtl ? 'حالة المنتج' : 'Product Status'}</span>
                                    <span className="font-semibold uppercase text-emerald-600">
                                        {product.status === 'published' ? (isRtl ? 'منشور' : 'Published') : product.status}
                                    </span>
                                </div>
                            </div>
                        )}

                        {activeTab === 'shipping' && (
                            <div className="space-y-4 max-w-2xl text-xs text-muted-foreground leading-relaxed">
                                <div className="p-4 rounded-2xl bg-muted/40 border border-border/60">
                                    <h4 className="font-bold text-foreground mb-1">
                                        {isRtl ? 'الشحن السريع العالمي والمحلي' : 'Global Express & Domestic Courier'}
                                    </h4>
                                    <p>
                                        {isRtl
                                            ? 'يتم تجهيز وشحن الطلبات مباشرة من مستودع التاجر المعتمد خلال 24-48 ساعة عمل، مع توفير رقم التتبع فور تسليم الشحنة لشركة النقل.'
                                            : 'Orders are handled directly from the verified vendor warehouse within 24-48 business hours. Tracking numbers are provided immediately upon courier dispatch.'}
                                    </p>
                                </div>
                                <div className="p-4 rounded-2xl bg-muted/40 border border-border/60">
                                    <h4 className="font-bold text-foreground mb-1">
                                        {isRtl ? 'ضمان الاسترجاع والاستبدال لمدة 14 يوماً' : '14-Day Guarantee & Returns Policy'}
                                    </h4>
                                    <p>
                                        {isRtl
                                            ? 'إذا وصلك المنتج تالفاً أو غير مطابق للوصف، يمكنك إرجاعه بحالته الأصلية خلال 14 يوماً لاستبداله أو استرداد قيمته بالكامل.'
                                            : 'If your item arrives defective, damaged, or significantly not as described, return it in original packaging within 14 days for a replacement or full refund.'}
                                    </p>
                                </div>
                            </div>
                        )}

                        {activeTab === 'qa' && (
                            <div className="space-y-6 max-w-2xl text-xs">
                                {/* Ask Question Box */}
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        if (!currentUser) {
                                            toast.error(isRtl ? 'يرجى تسجيل الدخول لطرح سؤال.' : 'Please sign in to ask a question.');
                                            router.visit('/login');
                                            return;
                                        }
                                        if (!newQuestion.trim() || isSubmittingQuestion) return;
                                        setIsSubmittingQuestion(true);
                                        router.post(
                                            `/products/${product.id}/questions`,
                                            { question: newQuestion },
                                            {
                                                preserveScroll: true,
                                                onSuccess: (page: any) => {
                                                    if (!page?.props?.flash?.error) {
                                                        setNewQuestion('');
                                                        toast.success(isRtl ? 'تم إرسال سؤالك بنجاح!' : 'Your question has been posted!');
                                                    }
                                                },
                                                onError: (errors) => {
                                                    toast.error((Object.values(errors)[0] as string) || (isRtl ? 'تعذّر إرسال السؤال.' : 'Failed to post question.'));
                                                },
                                                onFinish: () => setIsSubmittingQuestion(false),
                                            }
                                        );
                                    }}
                                    className="p-4 rounded-2xl bg-card border border-border/80 shadow-xs space-y-3"
                                >
                                    <h4 className="font-bold text-foreground text-sm flex items-center gap-1.5">
                                        <HelpCircle className="size-4 text-primary" />
                                        <span>{isRtl ? 'هل لديك سؤال حول هذا المنتج؟' : 'Have a question about this product?'}</span>
                                    </h4>
                                    <Textarea
                                        rows={2}
                                        placeholder={isRtl ? 'اسأل البائع المعتمد أو مجتمع المشترين...' : 'Ask the verified seller or customer community...'}
                                        value={newQuestion}
                                        onChange={(e) => setNewQuestion(e.target.value)}
                                        required
                                        className="text-xs"
                                    />
                                    <Button type="submit" size="sm" disabled={isSubmittingQuestion || !newQuestion.trim()} className="font-bold text-xs gap-1.5 cursor-pointer">
                                        <Send className="size-3" />
                                        <span>{isSubmittingQuestion ? (isRtl ? 'جاري الإرسال...' : 'Posting...') : (isRtl ? 'إرسال السؤال' : 'Post Question')}</span>
                                    </Button>
                                </form>

                                {/* Questions List */}
                                <div className="space-y-4">
                                    {questions.length === 0 ? (
                                        <div className="p-8 text-center text-muted-foreground bg-muted/20 rounded-2xl border border-border/60">
                                            {isRtl ? 'لا توجد أسئلة بعد. كن أول من يسأل!' : 'No questions asked yet. Be the first to ask!'}
                                        </div>
                                    ) : (
                                        questions.map((q) => (
                                            <div key={q.id} className="p-4 rounded-2xl bg-card border border-border/70 space-y-3">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="font-bold text-foreground text-xs">
                                                        {isRtl ? `س: ${q.question}` : `Q: ${q.question}`}
                                                    </div>
                                                    <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                                                        {isRtl ? `بواسطة ${q.user?.name || 'عميل'}` : `by ${q.user?.name || 'Customer'}`}
                                                    </span>
                                                </div>

                                                {/* Answers */}
                                                <div className="space-y-2 ps-3 border-s-2 border-primary/30">
                                                    {q.answers && q.answers.length > 0 ? (
                                                        q.answers.map((ans) => (
                                                            <div key={ans.id} className="text-xs space-y-0.5">
                                                                <div className="flex items-center gap-1.5">
                                                                    <span className="font-semibold text-foreground">
                                                                        {ans.user?.name || (isRtl ? 'مستخدم' : 'User')}
                                                                    </span>
                                                                    {ans.is_vendor_answer && (
                                                                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-primary/10 text-primary">
                                                                            {isRtl ? 'بائع موثق' : 'Verified Seller'}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <p className="text-muted-foreground">{ans.answer}</p>
                                                            </div>
                                                        ))
                                                    ) : (
                                                        <span className="text-[11px] text-muted-foreground italic">
                                                            {isRtl ? 'بانتظار إجابة التاجر أو المجتمع.' : 'Awaiting merchant or community answer.'}
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Answer input */}
                                                {answeringQuestionId === q.id ? (
                                                    <form
                                                        onSubmit={(e) => {
                                                            e.preventDefault();
                                                            if (!currentUser) {
                                                                toast.error(isRtl ? 'يرجى تسجيل الدخول لإرسال الإجابة.' : 'Please sign in to post an answer.');
                                                                router.visit('/login');
                                                                return;
                                                            }
                                                            if (!newAnswer.trim() || isSubmittingAnswer) return;
                                                            setIsSubmittingAnswer(true);
                                                            router.post(
                                                                `/questions/${q.id}/answers`,
                                                                { answer: newAnswer },
                                                                {
                                                                    preserveScroll: true,
                                                                    onSuccess: (page: any) => {
                                                                        if (!page?.props?.flash?.error) {
                                                                            setAnsweringQuestionId(null);
                                                                            setNewAnswer('');
                                                                            toast.success(isRtl ? 'تم إرسال إجابتك بنجاح.' : 'Your answer has been submitted.');
                                                                        }
                                                                    },
                                                                    onError: (errors) => {
                                                                        toast.error((Object.values(errors)[0] as string) || (isRtl ? 'تعذّر إرسال الإجابة.' : 'Failed to post answer.'));
                                                                    },
                                                                    onFinish: () => setIsSubmittingAnswer(false),
                                                                }
                                                            );
                                                        }}
                                                        className="pt-2 space-y-2"
                                                    >
                                                        <Textarea
                                                            rows={2}
                                                            placeholder={isRtl ? 'اكتب إجابتك هنا...' : 'Type your answer...'}
                                                            value={newAnswer}
                                                            onChange={(e) => setNewAnswer(e.target.value)}
                                                            className="text-xs"
                                                            required
                                                        />
                                                        <div className="flex gap-2">
                                                            <Button size="sm" type="submit" disabled={isSubmittingAnswer || !newAnswer.trim()} className="text-xs h-7 cursor-pointer">
                                                                {isSubmittingAnswer ? (isRtl ? 'جاري الإرسال...' : 'Submitting...') : (isRtl ? 'إرسال الإجابة' : 'Submit Answer')}
                                                            </Button>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                type="button"
                                                                className="text-xs h-7 cursor-pointer"
                                                                onClick={() => setAnsweringQuestionId(null)}
                                                            >
                                                                {t('action.cancel')}
                                                            </Button>
                                                        </div>
                                                    </form>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (!currentUser) {
                                                                toast.error(isRtl ? 'يرجى تسجيل الدخول للإجابة على السؤال.' : 'Please sign in to answer this question.');
                                                                router.visit('/login');
                                                                return;
                                                            }
                                                            setAnsweringQuestionId(q.id);
                                                        }}
                                                        className="text-[11px] text-primary hover:underline font-semibold cursor-pointer"
                                                    >
                                                        {isRtl ? 'أجب على هذا السؤال' : 'Answer this question'}
                                                    </button>
                                                )}
                                            </div>
                                        ))
                                    )}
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
                                {isRtl
                                    ? 'تقييمات حقيقية وموثقة من عملاء قاموا بالشراء الفعلي.'
                                    : 'Real ratings and verified feedback from genuine customers.'}
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12 items-start">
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
                                    {isRtl ? `بناءً على ${reviews.length} تقييمات معتمدة` : `Based on ${reviews.length} approved reviews`}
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
                                                <span>{isRtl ? 'معتمد ومنشور' : 'Approved & Live'}</span>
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
                                            className="text-xs font-semibold gap-1.5 h-8 rounded-xl cursor-pointer"
                                        >
                                            <Edit2 className="size-3.5" />
                                            <span>{t('product.edit_review')}</span>
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="destructive"
                                            onClick={handleDeleteReview}
                                            className="text-xs font-semibold gap-1.5 h-8 rounded-xl cursor-pointer"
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
                                        {isRtl
                                            ? 'شارك تجربتك مع المتسوقين الآخرين. تتم مراجعة التقييمات واعتمادها قبل ظهورها للعامة.'
                                            : 'Share your experience with other shoppers. Reviews are approved by moderators before appearing publicly.'}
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
                                                    ? isRtl ? '5 - ممتاز' : '5 - Excellent'
                                                    : selectedRating === 4
                                                    ? isRtl ? '4 - جيد جداً' : '4 - Very Good'
                                                    : selectedRating === 3
                                                    ? isRtl ? '3 - جيد' : '3 - Good'
                                                    : selectedRating === 2
                                                    ? isRtl ? '2 - مقبول' : '2 - Fair'
                                                    : isRtl ? '1 - سيء' : '1 - Poor'}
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
                                            placeholder={isRtl ? 'ما الذي أعجبك أو لم يعجبك في هذا المنتج؟ وكيف كان أداؤه؟' : 'What did you like or dislike? How does it perform?'}
                                            className="text-xs rounded-xl"
                                            required
                                        />
                                    </div>

                                    <Button
                                        type="submit"
                                        disabled={isSubmittingReview || !commentText.trim()}
                                        className="font-bold text-xs h-10 rounded-xl px-5 gap-2 cursor-pointer"
                                    >
                                        <Sparkles className="size-4" />
                                        <span>
                                            {isSubmittingReview ? (isRtl ? 'جاري الإرسال...' : 'Submitting...') : t('review.submit')}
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
                                        {isRtl ? 'هل قمت بشراء هذا المنتج؟' : 'Have you purchased this product?'}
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
                            {isRtl ? `آراء وتقييمات العملاء (${reviews.length})` : `Customer Opinions (${reviews.length})`}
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
                                                    <span>{rev.user?.name || (isRtl ? 'عميل موثق' : 'Verified Customer')}</span>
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

                {/* Frequently Bought Together (Feature 8) */}
                {frequentlyBoughtTogether && frequentlyBoughtTogether.length > 0 && (
                    <section className="mt-16 pt-10 border-t border-border/70">
                        <div className="rounded-3xl border border-primary/30 bg-card p-6 sm:p-8 shadow-xs space-y-6">
                            <div className="flex items-center gap-2">
                                <Sparkles className="size-5 text-primary" />
                                <h3 className="text-lg font-bold text-foreground">
                                    {isRtl ? 'غالباً ما يُشترى معاً' : 'Frequently Bought Together'}
                                </h3>
                                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-xs font-bold">
                                    {isRtl ? 'توفير الحزمة' : 'Bundle Savings'}
                                </Badge>
                            </div>

                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                                {/* Bundle Items Display */}
                                <div className="flex flex-wrap items-center gap-4">
                                    {/* Main Product */}
                                    <div className="flex items-center gap-3 p-3 rounded-2xl bg-muted/30 border border-border/50 max-w-xs">
                                        <img
                                            src={allGalleryImages[0]?.url || product.thumbnail || ''}
                                            alt={resolveBilingual(product.name)}
                                            className="size-14 rounded-xl object-cover shrink-0 border border-border/40"
                                        />
                                        <div className="min-w-0">
                                            <div className="font-bold text-xs truncate text-foreground">{resolveBilingual(product.name)}</div>
                                            <div className="font-black text-sm text-primary">{format(currentPrice)}</div>
                                            <span className="text-[10px] text-muted-foreground uppercase font-bold">
                                                {isRtl ? 'هذا المنتج' : 'This Item'}
                                            </span>
                                        </div>
                                    </div>

                                    {frequentlyBoughtTogether.map((item) => (
                                        <Fragment key={item.id}>
                                            <span className="font-black text-xl text-muted-foreground">+</span>
                                            <Link
                                                href={`/products/${item.slug}`}
                                                className="flex items-center gap-3 p-3 rounded-2xl bg-muted/30 border border-border/50 max-w-xs hover:border-primary/50 transition-colors"
                                            >
                                                <img
                                                    src={item.thumbnail || item.images?.find((img) => img.is_primary)?.image_path || item.images?.[0]?.image_path || ''}
                                                    alt={resolveBilingual(item.name)}
                                                    className="size-14 rounded-xl object-cover shrink-0 border border-border/40"
                                                />
                                                <div className="min-w-0">
                                                    <div className="font-bold text-xs truncate text-foreground">{resolveBilingual(item.name)}</div>
                                                    <div className="font-black text-sm text-foreground">{format(item.price)}</div>
                                                </div>
                                            </Link>
                                        </Fragment>
                                    ))}
                                </div>

                                {/* Total Bundle Action */}
                                <div className="p-4 rounded-2xl bg-muted/40 border border-border/60 text-end shrink-0 space-y-2">
                                    <div className="text-xs text-muted-foreground">
                                        {isRtl ? 'سعر المجموعة الإجمالي:' : 'Combined Bundle Price:'}
                                    </div>
                                    <div className="text-2xl font-black text-foreground">
                                        {format(currentPrice + frequentlyBoughtTogether.reduce((acc, curr) => acc + Number(curr.price), 0))}
                                    </div>
                                    <Button
                                        type="button"
                                        disabled={isOutOfStock}
                                        onClick={() => {
                                            if (isOutOfStock) return;
                                            const opts: Record<string, string> = {};
                                            if (selectedColor) opts['Color'] = resolveBilingual(selectedColor.name);
                                            if (selectedSize) opts['Size'] = resolveBilingual(selectedSize.name);
                                            if (selectedConfig) opts['Configuration'] = resolveBilingual(selectedConfig.name);
                                            addItem({
                                                id: product.id,
                                                slug: product.slug,
                                                name: product.name,
                                                price: currentPrice,
                                                compare_at_price: currentCompareAtPrice,
                                                thumbnail: activeImage,
                                                store: product.store,
                                                sku: product.sku,
                                                selectedOptions: Object.keys(opts).length > 0 ? opts : undefined,
                                            }, quantity, { silent: true });
                                            frequentlyBoughtTogether.forEach((item) => addItem(item as any, 1, { silent: true }));
                                            toast.success(isRtl ? 'تمت إضافة المجموعة إلى السلة!' : 'Bundle added to cart!');
                                            toggleCart(true);
                                        }}
                                        size="sm"
                                        className="w-full font-bold text-xs gap-1.5 cursor-pointer"
                                    >
                                        <ShoppingBag className="size-3.5" />
                                        <span>{isRtl ? 'إضافة المجموعة كاملة للسلة' : 'Add Entire Bundle to Cart'}</span>
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </section>
                )}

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
                                    rel.images?.find((img) => img.is_primary)?.image_path ||
                                    rel.images?.[0]?.image_path ||
                                    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop';
                                return (
                                    <div
                                        key={rel.id}
                                        className="group rounded-3xl border border-border/70 bg-card p-4 shadow-xs flex flex-col justify-between transition-all hover:border-primary/50 hover:shadow-lg relative overflow-hidden"
                                    >
                                        {/* Wishlist toggle button */}
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                toggleWishlist(rel.id);
                                            }}
                                            className="absolute top-4 end-4 z-10 size-8 rounded-full bg-background/80 backdrop-blur-md border border-border/70 hover:bg-card transition-all flex items-center justify-center shadow-xs cursor-pointer group/heart"
                                            title={
                                                isInWishlist(rel.id)
                                                    ? isRtl
                                                        ? 'إزالة من المفضلة'
                                                        : 'Remove from wishlist'
                                                    : isRtl
                                                    ? 'إضافة إلى المفضلة'
                                                    : 'Add to wishlist'
                                            }
                                        >
                                            <Heart
                                                className={`size-3.5 transition-transform group-hover/heart:scale-110 ${
                                                    isInWishlist(rel.id)
                                                        ? 'text-red-500 fill-red-500'
                                                        : 'text-muted-foreground group-hover/heart:text-red-500'
                                                }`}
                                            />
                                        </button>

                                        <div>
                                            <Link
                                                href={`/products/${rel.slug}`}
                                                className="block relative aspect-square rounded-2xl overflow-hidden bg-muted/40 mb-3 border border-border/50 group/img"
                                            >
                                                <img
                                                    src={relImg}
                                                    alt={resolveBilingual(rel.name)}
                                                    className="w-full h-full object-cover transition-transform duration-300 group-hover/img:scale-105"
                                                    onError={(e) => {
                                                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop';
                                                    }}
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
                                                {format(relPrice)}
                                            </span>
                                            <Button
                                                size="sm"
                                                asChild
                                                variant="ghost"
                                                className="h-8 text-xs font-semibold text-primary"
                                            >
                                                <Link href={`/products/${rel.slug}`}>
                                                    <span>{isRtl ? 'عرض' : 'View'}</span>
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

            {/* Modal Dialog for Editing User's Existing Review */}
            <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{t('product.edit_review')}</DialogTitle>
                        <DialogDescription className="text-xs">
                            {isRtl
                                ? 'تحديث تقييمك سيعيد إرساله لمراجعة المشرفين.'
                                : 'Updating your review will resubmit it for administrator moderation.'}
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
                                className="text-xs font-semibold cursor-pointer"
                            >
                                {t('action.cancel')}
                            </Button>
                            <Button
                                type="submit"
                                disabled={editReviewForm.processing}
                                className="text-xs font-bold cursor-pointer"
                            >
                                {editReviewForm.processing ? (isRtl ? 'جاري الحفظ...' : 'Saving...') : t('action.save')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete Review Confirmation Modal */}
            <Dialog open={deleteReviewDialogOpen} onOpenChange={setDeleteReviewDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{isRtl ? 'حذف التقييم' : 'Delete Review'}</DialogTitle>
                        <DialogDescription className="text-xs">
                            {t('product.confirm_delete_review')}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button type="button" variant="outline" onClick={() => setDeleteReviewDialogOpen(false)} className="cursor-pointer">
                            {t('action.cancel')}
                        </Button>
                        <Button type="button" variant="destructive" onClick={confirmDeleteReview} className="cursor-pointer font-bold">
                            {isRtl ? 'نعم، حذف التقييم' : 'Delete Review'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Vendor Chat Modal (Feature 11) */}
            {product.store && (
                <Dialog open={chatModalOpen} onOpenChange={setChatModalOpen}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <MessageSquare className="size-5 text-primary" />
                                <span>
                                    {isRtl
                                        ? `مراسلة ${resolveBilingual(product.store.name, 'المتجر')}`
                                        : `Message ${resolveBilingual(product.store.name, 'Merchant')}`}
                                </span>
                            </DialogTitle>
                            <DialogDescription className="text-xs">
                                {isRtl
                                    ? 'اسأل تاجر المتجر مباشرة عن مواصفات المنتج أو طلبات الجملة أو الشحن.'
                                    : 'Ask the store merchant directly about product specifications, bulk orders, or shipping.'}
                            </DialogDescription>
                        </DialogHeader>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                if (!chatMessage.trim() || isSendingChat) return;
                                setIsSendingChat(true);
                                router.post(
                                    `/stores/${product.store?.id}/chat`,
                                    {
                                        message: chatMessage,
                                        subject: isRtl
                                            ? `استفسار حول: ${resolveBilingual(product.name)}`
                                            : `Inquiry on: ${resolveBilingual(product.name)}`,
                                    },
                                    {
                                        preserveScroll: true,
                                        onSuccess: (page: any) => {
                                            if (!page?.props?.flash?.error) {
                                                setChatModalOpen(false);
                                                setChatMessage('');
                                                toast.success(
                                                    isRtl
                                                        ? 'تم إرسال الرسالة إلى البائع بنجاح!'
                                                        : 'Message sent to the seller!'
                                                );
                                            }
                                        },
                                        onError: (errors) => {
                                            toast.error((Object.values(errors)[0] as string) || (isRtl ? 'تعذّر إرسال الرسالة.' : 'Failed to send inquiry.'));
                                        },
                                        onFinish: () => setIsSendingChat(false),
                                    }
                                );
                            }}
                            className="space-y-4 pt-2"
                        >
                            <Textarea
                                rows={4}
                                placeholder={isRtl ? 'اكتب استفسارك للتاجر هنا...' : 'Write your question for the seller...'}
                                value={chatMessage}
                                onChange={(e) => setChatMessage(e.target.value)}
                                required
                                className="text-xs"
                            />
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setChatModalOpen(false)} className="cursor-pointer">
                                    {isRtl ? 'إلغاء' : 'Cancel'}
                                </Button>
                                <Button type="submit" disabled={isSendingChat || !chatMessage.trim()} className="font-bold cursor-pointer">
                                    {isSendingChat ? (isRtl ? 'جاري الإرسال...' : 'Sending...') : (isRtl ? 'إرسال الاستفسار' : 'Send Inquiry')}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            )}
        </StorefrontLayout>
    );
}
