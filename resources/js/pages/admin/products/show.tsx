import { useState, useMemo } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Package,
    ArrowLeft,
    ArrowRight,
    ExternalLink,
    CheckCircle2,
    XCircle,
    Trash2,
    Store as StoreIcon,
    Tag,
    FolderTree,
    DollarSign,
    Layers,
    User,
    Mail,
    Phone,
    ShoppingCart,
    Clock,
    AlertTriangle,
    Star,
    Palette,
    HardDrive,
    Ruler,
    Sparkles,
    Check,
    Eye,
    Percent,
    ShieldCheck,
    Truck,
    RotateCcw,
    Lock,
    Barcode,
    Hash,
    HelpCircle,
    Info,
    Calendar,
    MessageSquare,
    ChevronRight,
    ChevronLeft,
} from 'lucide-react';
import { toast } from 'sonner';

export interface VariantColor {
    name?: { en?: string; ar?: string } | string;
    name_en?: string;
    name_ar?: string;
    value: string;
    hex?: string;
    image?: string;
}

export interface VariantOption {
    name?: { en?: string; ar?: string } | string;
    name_en?: string;
    name_ar?: string;
    value: string;
    price_diff?: number | string;
}

export interface ProductVariants {
    colors?: VariantColor[];
    sizes?: VariantOption[];
    configurations?: VariantOption[];
}

export interface ProductImage {
    id: number;
    product_id: number;
    image_path: string;
    variant_color?: string | null;
    order: number;
    is_primary: boolean;
}

export interface ReviewUser {
    id: number;
    name: string;
    avatar?: string | null;
}

export interface ReviewData {
    id: number;
    user_id: number;
    product_id?: number;
    rating: number;
    comment: string;
    is_approved: boolean;
    created_at: string;
    user?: ReviewUser | null;
}

interface ProductShowProps {
    product: {
        id: number;
        store_id: number;
        category_id?: number | null;
        brand_id?: number | null;
        name: { en: string; ar: string };
        slug: string;
        sku: string;
        barcode?: string | null;
        price: number | string;
        compare_at_price?: number | string | null;
        cost_price?: number | string | null;
        stock_quantity: number;
        low_stock_threshold?: number | null;
        status: 'published' | 'pending' | 'declined' | 'draft';
        is_featured?: boolean;
        thumbnail?: string | null;
        images?: ProductImage[];
        description?: { en?: string; ar?: string } | null;
        short_description?: { en?: string; ar?: string } | null;
        variants?: ProductVariants | null;
        rating_cache?: number | string;
        reviews_count?: number;
        created_at: string;
        updated_at: string;
        store?: {
            id: number;
            name: { en: string; ar: string } | string;
            slug: string;
            logo?: string | null;
            status: string;
            user?: {
                id: number;
                name: string;
                email: string;
                phone?: string | null;
            } | null;
        };
        category?: {
            id: number;
            name: { en: string; ar: string } | string;
            slug?: string;
        } | null;
        brand?: {
            id: number;
            name: { en: string; ar: string } | string;
            slug?: string;
        } | null;
        reviews?: ReviewData[];
    };
    stats?: {
        sales_count: number;
        units_sold: number;
    };
}

function getVariantBilingual(item: VariantColor | VariantOption): { en: string; ar: string } {
    if (!item) return { en: '', ar: '' };
    let en = '';
    let ar = '';
    if (item.name && typeof item.name === 'object') {
        en = item.name.en || '';
        ar = item.name.ar || '';
    }
    if (!en && item.name_en) en = item.name_en;
    if (!ar && item.name_ar) ar = item.name_ar;
    if (!en && typeof item.name === 'string') en = item.name;
    if (!ar && typeof item.name === 'string') ar = item.name;
    if (!en) en = item.value || '';
    if (!ar) ar = en;
    return { en, ar };
}

export default function AdminProductShow({ product, stats }: ProductShowProps) {
    const { t, isRtl, resolveBilingual, locale } = useLocale();
    const { format } = useCurrency();
    const BackIcon = isRtl ? ArrowRight : ArrowLeft;

    const [declineModalOpen, setDeclineModalOpen] = useState(false);
    const [declineReason, setDeclineReason] = useState('');
    const [confirmAcceptOpen, setConfirmAcceptOpen] = useState(false);
    const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    const variantLabel = (bi: { en: string; ar: string }) =>
        isRtl ? (bi.ar || bi.en) : (bi.en || bi.ar);

    // Variant options
    const colors = product.variants?.colors || [];
    const configs = product.variants?.configurations || [];
    const sizes = product.variants?.sizes || [];

    const [selectedColor, setSelectedColor] = useState<VariantColor | null>(
        colors.length > 0 ? colors[0] : null
    );
    const [selectedConfig, setSelectedConfig] = useState<VariantOption | null>(
        configs.length > 0 ? configs[0] : null
    );
    const [selectedSize, setSelectedSize] = useState<VariantOption | null>(
        sizes.length > 0 ? sizes[0] : null
    );

    // Gallery assembly
    const allGalleryImages = useMemo(() => {
        const list: Array<{
            url: string;
            variantColor?: string;
            isPrimary?: boolean;
            colorLabel?: string;
            colorHex?: string;
        }> = [];

        // Database gallery images
        if (product.images && product.images.length > 0) {
            product.images.forEach((img) => {
                if (!list.some((item) => item.url === img.image_path)) {
                    const matchColor = colors.find((c) => c.value === img.variant_color);
                    list.push({
                        url: img.image_path,
                        variantColor: img.variant_color || undefined,
                        isPrimary: Boolean(img.is_primary),
                        colorLabel: matchColor ? getVariantBilingual(matchColor).en : undefined,
                        colorHex: matchColor?.hex,
                    });
                }
            });
        }

        // Color assigned images
        colors.forEach((c) => {
            if (c.image && !list.some((item) => item.url === c.image)) {
                list.push({
                    url: c.image,
                    variantColor: c.value,
                    colorLabel: variantLabel(getVariantBilingual(c)),
                    colorHex: c.hex,
                });
            }
        });

        // Primary thumbnail fallback
        if (product.thumbnail && !list.some((item) => item.url === product.thumbnail)) {
            list.unshift({
                url: product.thumbnail,
                isPrimary: true,
            });
        }

        // Empty placeholder fallback
        if (list.length === 0) {
            list.push({
                url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop',
                isPrimary: true,
            });
        }

        return list;
    }, [product.images, colors, product.thumbnail]);

    // Active hero preview image
    const [activeImage, setActiveImage] = useState<string>(() => {
        if (selectedColor?.image) return selectedColor.image;
        return allGalleryImages[0]?.url || product.thumbnail || '';
    });

    // Handle color selection (switches hero image to assigned photo if present)
    const handleColorClick = (color: VariantColor) => {
        setSelectedColor(color);
        if (color.image) {
            setActiveImage(color.image);
            return;
        }
        const matchingImg = allGalleryImages.find((img) => img.variantColor === color.value);
        if (matchingImg) {
            setActiveImage(matchingImg.url);
        }
    };

    // Dynamic Price Calculation
    const basePrice = Number(product.price) || 0;
    const configDiff = selectedConfig?.price_diff ? Number(selectedConfig.price_diff) : 0;
    const sizeDiff = selectedSize?.price_diff ? Number(selectedSize.price_diff) : 0;
    const currentPrice = basePrice + configDiff + sizeDiff;

    const baseCompare = product.compare_at_price ? Number(product.compare_at_price) : null;
    const currentCompareAtPrice = baseCompare !== null ? baseCompare + configDiff + sizeDiff : null;
    const discountPercent =
        currentCompareAtPrice && currentCompareAtPrice > currentPrice
            ? Math.round(((currentCompareAtPrice - currentPrice) / currentCompareAtPrice) * 100)
            : 0;

    // Cost and margin calculation
    const costPrice = product.cost_price ? Number(product.cost_price) : null;
    const profitAmount = costPrice !== null ? currentPrice - costPrice : null;
    const profitMarginPercent =
        costPrice !== null && currentPrice > 0
            ? Math.round((profitAmount! / currentPrice) * 100)
            : null;

    // Admin Action Handlers
    const confirmAccept = () => {
        if (isProcessing) return;
        setIsProcessing(true);
        router.patch(`/admin/products/${product.id}/accept`, {}, {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    setConfirmAcceptOpen(false);
                    toast.success(isRtl ? 'تمت الموافقة على المنتج ونشره.' : 'Product approved and published.');
                }
            },
            onError: () => toast.error(isRtl ? 'فشل اعتماد المنتج.' : 'Failed to approve product.'),
            onFinish: () => setIsProcessing(false),
        });
    };

    const handleDecline = (e: React.FormEvent) => {
        e.preventDefault();
        if (isProcessing) return;
        setIsProcessing(true);
        router.patch(
            `/admin/products/${product.id}/decline`,
            { reason: declineReason },
            {
                preserveScroll: true,
                onSuccess: (page: any) => {
                    if (!page?.props?.flash?.error) {
                        setDeclineModalOpen(false);
                        setDeclineReason('');
                        toast.success(isRtl ? 'تم رفض المنتج.' : 'Product declined.');
                    }
                },
                onError: () => toast.error(isRtl ? 'فشل رفض المنتج.' : 'Failed to decline product.'),
                onFinish: () => setIsProcessing(false),
            }
        );
    };

    const handleToggleFeatured = () => {
        if (isProcessing) return;
        setIsProcessing(true);
        router.patch(`/admin/products/${product.id}/toggle-featured`, {}, {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    toast.success(isRtl ? 'تم تحديث حالة التمييز.' : 'Featured status updated.');
                }
            },
            onError: () => toast.error(isRtl ? 'فشل تحديث حالة التمييز.' : 'Failed to toggle featured status.'),
            onFinish: () => setIsProcessing(false),
        });
    };

    const confirmDelete = () => {
        if (isProcessing) return;
        setIsProcessing(true);
        router.delete(`/admin/products/${product.id}`, {
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    setConfirmDeleteOpen(false);
                    toast.success(isRtl ? 'تم حذف المنتج بنجاح.' : 'Product deleted.');
                    router.visit('/admin/products');
                }
            },
            onError: () => toast.error(isRtl ? 'فشل حذف المنتج.' : 'Failed to delete product.'),
            onFinish: () => setIsProcessing(false),
        });
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'published':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs px-3 py-1 font-bold gap-1.5">
                        <CheckCircle2 className="size-3.5" />
                        <span>{isRtl ? 'معروض للبيع' : 'Published'}</span>
                    </Badge>
                );
            case 'pending':
                return (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 text-xs px-3 py-1 font-bold gap-1.5">
                        <Clock className="size-3.5" />
                        <span>{isRtl ? 'في انتظار الموافقة' : 'Pending Approval'}</span>
                    </Badge>
                );
            case 'declined':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30 text-xs px-3 py-1 font-bold gap-1.5">
                        <XCircle className="size-3.5" />
                        <span>{isRtl ? 'مرفوض' : 'Declined'}</span>
                    </Badge>
                );
            default:
                return (
                    <Badge variant="outline" className="bg-muted text-muted-foreground border-border text-xs px-3 py-1 font-bold">
                        {status}
                    </Badge>
                );
        }
    };

    const activeImageItem = allGalleryImages.find((img) => img.url === activeImage);
    const prodName = typeof product.name === 'object' ? resolveBilingual(product.name) : product.name;

    return (
        <PanelLayout variant="admin">
            <Head title={`${isRtl ? 'معاينة المنتج' : 'Product Inspection'}: ${prodName} - ${isRtl ? 'لوحة التحكم' : 'Admin Console'}`} />

            <div className="space-y-6 max-w-7xl mx-auto pb-12">
                {/* Header & Back Button */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <Button variant="ghost" size="sm" asChild className="rounded-full gap-1.5 text-xs text-muted-foreground hover:text-foreground">
                            <Link href="/admin/products">
                                <BackIcon className="size-4" />
                                <span>{isRtl ? 'العودة إلى المنتجات' : 'Back to Products'}</span>
                            </Link>
                        </Button>
                        <span className="text-muted-foreground/40 hidden sm:inline">|</span>
                        <div className="flex items-center gap-2">
                            {getStatusBadge(product.status)}
                            {product.is_featured && (
                                <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/30 text-xs px-2.5 py-0.5 font-bold gap-1">
                                    <Star className="size-3 fill-amber-500 text-amber-500" />
                                    <span>{isRtl ? 'مميز' : 'Featured'}</span>
                                </Badge>
                            )}
                        </div>
                    </div>

                    {/* Actions Bar */}
                    <div className="flex items-center gap-2 flex-wrap">
                        {product.status !== 'published' && (
                            <Button
                                type="button"
                                size="sm"
                                disabled={isProcessing}
                                onClick={() => setConfirmAcceptOpen(true)}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 text-xs font-semibold shadow-xs cursor-pointer"
                            >
                                <CheckCircle2 className="size-4" />
                                <span>{isRtl ? 'موافقة ونشر' : 'Approve & Publish'}</span>
                            </Button>
                        )}

                        {product.status !== 'declined' && (
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isProcessing}
                                onClick={() => setDeclineModalOpen(true)}
                                className="border-red-500/30 text-red-600 hover:bg-red-500/10 gap-1.5 text-xs font-semibold cursor-pointer"
                            >
                                <XCircle className="size-4" />
                                <span>{isRtl ? 'رفض المنتج' : 'Decline Product'}</span>
                            </Button>
                        )}

                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isProcessing}
                            onClick={handleToggleFeatured}
                            className={`gap-1.5 text-xs font-semibold cursor-pointer ${
                                product.is_featured ? 'text-amber-600 border-amber-500/30 hover:bg-amber-500/10' : 'text-muted-foreground'
                            }`}
                        >
                            <Star className={`size-3.5 ${product.is_featured ? 'fill-amber-500 text-amber-500' : ''}`} />
                            <span>{isRtl ? (product.is_featured ? 'إلغاء التمييز' : 'تمييز المنتج') : (product.is_featured ? 'Unfeature' : 'Feature Product')}</span>
                        </Button>

                        <Button size="sm" variant="outline" asChild className="gap-1.5 text-xs font-semibold">
                            <a href={`/products/${product.slug}`} target="_blank" rel="noopener noreferrer">
                                <ExternalLink className="size-3.5" />
                                <span>{isRtl ? 'عرض في المتجر' : 'View on Storefront'}</span>
                            </a>
                        </Button>

                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isProcessing}
                            onClick={() => setConfirmDeleteOpen(true)}
                            className="border-border text-muted-foreground hover:text-destructive hover:bg-destructive/10 gap-1.5 text-xs font-semibold cursor-pointer"
                        >
                            <Trash2 className="size-4" />
                            <span>{isRtl ? 'حذف' : 'Delete'}</span>
                        </Button>
                    </div>
                </div>

                {/* Main 2-Column Inspection Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* LEFT COLUMN: Visuals & Live Customer Storefront Preview (5 Cols) */}
                    <div className="lg:col-span-5 space-y-6">
                        {/* Interactive Gallery Card */}
                        <div className="rounded-3xl border border-border/80 bg-card p-5 shadow-xs space-y-4">
                            <div className="flex items-center justify-between pb-2 border-b border-border/60">
                                <div className="flex items-center gap-2">
                                    <Eye className="size-4 text-primary" />
                                    <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                                        {isRtl ? 'معاينة معرض صور المنتج' : 'Product Gallery Inspection'}
                                    </h3>
                                </div>
                                <span className="text-xs font-semibold text-muted-foreground">
                                    {allGalleryImages.length} {isRtl ? 'صور' : (allGalleryImages.length === 1 ? 'Photo' : 'Photos')}
                                </span>
                            </div>

                            {/* Large Hero Active Photo */}
                            <div className="relative aspect-square rounded-2xl overflow-hidden bg-muted/30 border border-border/60 group">
                                <img
                                    src={activeImage}
                                    alt={product.name?.en}
                                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                />

                                {/* Badges overlay on active hero */}
                                <div className="absolute top-3 start-3 flex flex-col gap-1.5 pointer-events-none">
                                    {activeImageItem?.isPrimary && (
                                        <Badge className="bg-amber-500 text-white font-bold text-[10px] px-2 py-0.5 shadow-sm gap-1">
                                            <Star className="size-2.5 fill-white" />
                                            <span>{isRtl ? 'الغلاف الرئيسي' : 'Primary Cover'}</span>
                                        </Badge>
                                    )}
                                    {activeImageItem?.colorLabel && (
                                        <Badge className="bg-foreground/90 text-background backdrop-blur-md font-semibold text-[10px] px-2 py-0.5 shadow-sm gap-1.5">
                                            {activeImageItem.colorHex && (
                                                <span
                                                    className="size-2 rounded-full border border-background/40"
                                                    style={{ backgroundColor: activeImageItem.colorHex }}
                                                />
                                            )}
                                            <span>{isRtl ? 'اللون: ' : 'Color: '}{activeImageItem.colorLabel}</span>
                                        </Badge>
                                    )}
                                </div>
                            </div>

                            {/* Thumbnail Carousel / Grid */}
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                                        {isRtl ? 'جميع صور المعرض' : 'All Gallery Photos'}
                                    </span>
                                    <span className="text-[10px] text-muted-foreground">
                                        {isRtl ? 'انقر على الصورة أو اللون للمعاينة' : 'Click photo or color below to preview'}
                                    </span>
                                </div>

                                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
                                    {allGalleryImages.map((img, idx) => {
                                        const isSelected = img.url === activeImage;
                                        return (
                                            <button
                                                key={idx}
                                                type="button"
                                                onClick={() => {
                                                    setActiveImage(img.url);
                                                    if (img.variantColor) {
                                                        const matchColor = colors.find((c) => c.value === img.variantColor);
                                                        if (matchColor) setSelectedColor(matchColor);
                                                    }
                                                }}
                                                className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all p-0.5 group cursor-pointer ${
                                                    isSelected
                                                        ? 'border-primary ring-2 ring-primary/20 shadow-xs'
                                                        : 'border-border/60 hover:border-foreground/40 bg-muted/30'
                                                }`}
                                            >
                                                <img
                                                    src={img.url}
                                                    alt={`Gallery thumbnail ${idx + 1}`}
                                                    className="w-full h-full object-cover rounded-lg"
                                                />

                                                {/* Mini Indicators */}
                                                {img.isPrimary && (
                                                    <div className="absolute top-1 start-1 bg-amber-500 rounded-full p-0.5 shadow-xs">
                                                        <Star className="size-2.5 fill-white text-white" />
                                                    </div>
                                                )}

                                                {img.colorHex && (
                                                    <div
                                                        className="absolute bottom-1 end-1 size-3 rounded-full border border-white shadow-xs"
                                                        style={{ backgroundColor: img.colorHex }}
                                                        title={`Linked to color ${img.colorLabel || img.variantColor}`}
                                                    />
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Customer Storefront Experience Simulation */}
                        <div className="rounded-3xl border border-primary/20 bg-primary/[0.02] p-5 shadow-xs space-y-4">
                            <div className="flex items-center justify-between pb-2 border-b border-border/60">
                                <div className="flex items-center gap-2">
                                    <Sparkles className="size-4 text-primary" />
                                    <h3 className="font-bold text-xs uppercase tracking-wider text-primary">
                                        {isRtl ? 'محاكاة المتجر (واجهة العميل)' : 'Storefront Simulation (Customer View)'}
                                    </h3>
                                </div>
                                <Badge variant="secondary" className="text-[10px] font-bold uppercase tracking-wider">
                                    {isRtl ? 'معاينة حية' : 'Live Preview'}
                                </Badge>
                            </div>

                            {/* Simulated Pricing Block */}
                            <div className="rounded-2xl border border-border/70 bg-card p-4 space-y-2">
                                <div className="flex items-baseline gap-2.5 flex-wrap">
                                    <span className="text-2xl font-black text-foreground font-mono">
                                        {format(currentPrice)}
                                    </span>
                                    {currentCompareAtPrice && currentCompareAtPrice > currentPrice && (
                                        <>
                                            <span className="text-sm text-muted-foreground line-through font-mono">
                                                {format(currentCompareAtPrice)}
                                            </span>
                                            <Badge className="bg-red-500 hover:bg-red-500 text-white font-bold text-[10px] px-2 py-0.2">
                                                -{discountPercent}% {isRtl ? 'خصم' : 'OFF'}
                                            </Badge>
                                        </>
                                    )}
                                </div>

                                <div className="text-xs text-muted-foreground space-y-1 pt-1 border-t border-border/50">
                                    <div className="flex items-center justify-between">
                                        <span>{isRtl ? 'السعر الأساسي:' : 'Base Catalog Price:'}</span>
                                        <span className="font-mono text-foreground font-semibold">{format(basePrice)}</span>
                                    </div>
                                    {selectedConfig && Number(selectedConfig.price_diff) !== 0 && (
                                        <div className="flex items-center justify-between text-primary">
                                            <span>{isRtl ? 'المواصفة' : 'Spec'} ({variantLabel(getVariantBilingual(selectedConfig))}):</span>
                                            <span className="font-mono font-semibold">
                                                {Number(selectedConfig.price_diff) > 0 ? `+${format(selectedConfig.price_diff)}` : `-${format(Math.abs(Number(selectedConfig.price_diff)))}`}
                                            </span>
                                        </div>
                                    )}
                                    {selectedSize && Number(selectedSize.price_diff) !== 0 && (
                                        <div className="flex items-center justify-between text-primary">
                                            <span>{isRtl ? 'المقاس' : 'Size'} ({variantLabel(getVariantBilingual(selectedSize))}):</span>
                                            <span className="font-mono font-semibold">
                                                {Number(selectedSize.price_diff) > 0 ? `+${format(selectedSize.price_diff)}` : `-${format(Math.abs(Number(selectedSize.price_diff)))}`}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Simulated Selected Options Summary */}
                            <div className="text-xs space-y-1.5 p-3 rounded-2xl bg-card border border-border/60">
                                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                                    {isRtl ? 'المحدد حالياً من قبل العميل:' : 'Currently Selected by Customer:'}
                                </span>
                                <div className="flex flex-wrap gap-1.5 pt-0.5">
                                    {selectedColor ? (
                                        <Badge variant="outline" className="gap-1.5 text-xs py-1">
                                            {selectedColor.hex && (
                                                <span
                                                    className="size-2.5 rounded-full border border-border"
                                                    style={{ backgroundColor: selectedColor.hex }}
                                                />
                                            )}
                                            <span>{variantLabel(getVariantBilingual(selectedColor))}</span>
                                        </Badge>
                                    ) : (
                                        <span className="text-muted-foreground text-xs">{isRtl ? 'اللون القياسي' : 'Standard Color'}</span>
                                    )}

                                    {selectedConfig && (
                                        <Badge variant="outline" className="text-xs py-1">
                                            {variantLabel(getVariantBilingual(selectedConfig))}
                                        </Badge>
                                    )}

                                    {selectedSize && (
                                        <Badge variant="outline" className="text-xs py-1">
                                            {isRtl ? 'المقاس:' : 'Size:'} {variantLabel(getVariantBilingual(selectedSize))}
                                        </Badge>
                                    )}
                                </div>
                            </div>

                            {/* Simulated Call to Action */}
                            <div className="space-y-2">
                                <Button
                                    disabled
                                    className="w-full h-11 bg-primary text-primary-foreground font-bold text-xs gap-2 rounded-xl shadow-xs opacity-90 cursor-default"
                                >
                                    <ShoppingCart className="size-4" />
                                    <span>{isRtl ? `أضف إلى السلة — ${format(currentPrice)} (زر العميل)` : `Add to Cart — ${format(currentPrice)} (Customer Button)`}</span>
                                </Button>
                            </div>

                            {/* Trust badges customer sees */}
                            <div className="grid grid-cols-2 gap-2 pt-2 text-[11px] text-muted-foreground">
                                <div className="flex items-center gap-1.5">
                                    <Truck className="size-3.5 text-primary" />
                                    <span>{isRtl ? 'توصيل سريع' : 'Fast Delivery'}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <ShieldCheck className="size-3.5 text-primary" />
                                    <span>{isRtl ? 'أصلي 100%' : '100% Authentic'}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <RotateCcw className="size-3.5 text-primary" />
                                    <span>{isRtl ? 'استرجاع خلال 14 يوماً' : '14-Day Returns'}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <Lock className="size-3.5 text-primary" />
                                    <span>{isRtl ? 'دفع آمن' : 'Secure Checkout'}</span>
                                </div>
                            </div>
                        </div>

                        {/* Store & Vendor Owner Details */}
                        {product.store && (
                            <div className="rounded-3xl border border-border/80 bg-card p-5 shadow-xs space-y-3">
                                <div className="flex items-center justify-between pb-2 border-b border-border/60">
                                    <div className="flex items-center gap-2">
                                        <StoreIcon className="size-4 text-primary" />
                                        <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                                            {isRtl ? 'المتجر وحساب التاجر' : 'Store & Vendor Owner'}
                                        </h3>
                                    </div>
                                    <Badge variant="outline" className="text-[10px] uppercase font-bold px-2 py-0.5">
                                        {product.store.status === 'approved'
                                            ? (isRtl ? 'معتمد' : 'Approved')
                                            : product.store.status === 'pending'
                                            ? (isRtl ? 'قيد الانتظار' : 'Pending')
                                            : product.store.status === 'suspended' || product.store.status === 'blocked'
                                            ? (isRtl ? 'محظور' : 'Suspended')
                                            : product.store.status}
                                    </Badge>
                                </div>

                                <div className="flex items-start gap-3">
                                    {product.store.logo ? (
                                        <img
                                            src={product.store.logo}
                                            alt={resolveBilingual(product.store.name as any, 'Store')}
                                            className="size-12 rounded-xl object-cover border border-border/60"
                                        />
                                    ) : (
                                        <div className="size-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-base border border-border/60">
                                            {String(resolveBilingual(product.store.name as any, 'S')).charAt(0).toUpperCase()}
                                        </div>
                                    )}

                                    <div className="min-w-0 flex-1">
                                        <h4 className="font-bold text-sm text-foreground truncate">
                                            {resolveBilingual(product.store.name as any, 'Store')}
                                        </h4>
                                        <p className="text-xs text-muted-foreground font-mono truncate">
                                            {isRtl ? 'المعرف اللطيف:' : 'Store Slug:'} {product.store.slug}
                                        </p>
                                        <div className="flex items-center gap-2 mt-1">
                                            <a
                                                href={`/stores/${product.store.slug}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-[11px] text-primary hover:underline inline-flex items-center gap-1 font-semibold"
                                            >
                                                <span>{isRtl ? 'زيارة المتجر' : 'Visit Storefront'}</span>
                                                <ExternalLink className="size-2.5" />
                                            </a>
                                        </div>
                                    </div>
                                </div>

                                {product.store.user && (
                                    <div className="pt-2 border-t border-border/50 text-xs space-y-1.5">
                                        <div className="flex items-center gap-2 text-foreground font-medium">
                                            <User className="size-3.5 text-muted-foreground" />
                                            <span>{isRtl ? 'التاجر:' : 'Vendor:'} {product.store.user.name}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-muted-foreground">
                                            <Mail className="size-3.5 text-muted-foreground" />
                                            <span>{product.store.user.email}</span>
                                        </div>
                                        {product.store.user.phone && (
                                            <div className="flex items-center gap-2 text-muted-foreground">
                                                <Phone className="size-3.5 text-muted-foreground" />
                                                <span>{product.store.user.phone}</span>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* RIGHT COLUMN: Full Product Details, Variants Inspection, Specs & Descriptions (7 Cols) */}
                    <div className="lg:col-span-7 space-y-6">
                        {/* Title & Metadata Card */}
                        <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-xs space-y-5">
                            {/* SKU / Barcode / Timestamps */}
                            <div className="flex items-center justify-between flex-wrap gap-2 text-xs text-muted-foreground">
                                <div className="flex items-center gap-3">
                                    <span className="font-mono bg-muted/40 px-2.5 py-1 rounded-lg border border-border/50">
                                        SKU: {product.sku}
                                    </span>
                                    {product.barcode && (
                                        <span className="font-mono bg-muted/40 px-2.5 py-1 rounded-lg border border-border/50 flex items-center gap-1">
                                            <Barcode className="size-3.5" />
                                            <span>{product.barcode}</span>
                                        </span>
                                    )}
                                </div>
                                <span className="text-[11px]">
                                    {isRtl ? `أُضيف في ${new Date(product.created_at).toLocaleDateString()}` : `Added on ${new Date(product.created_at).toLocaleDateString()}`}
                                </span>
                            </div>

                            {/* Bilingual Titles */}
                            <div className="space-y-1.5">
                                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                                    {isRtl ? (product.name?.ar || product.name?.en) : product.name?.en}
                                </h1>
                                <h2
                                    className="text-xl sm:text-2xl font-semibold text-muted-foreground"
                                    dir={isRtl ? 'ltr' : 'rtl'}
                                >
                                    {isRtl ? product.name?.en : product.name?.ar}
                                </h2>
                            </div>

                            {/* Short Descriptions if present */}
                            {(product.short_description?.en || product.short_description?.ar) && (
                                <div className="rounded-2xl bg-muted/20 border border-border/50 p-3.5 space-y-2 text-xs">
                                    {product.short_description?.en && (
                                        <p className="text-foreground leading-relaxed">
                                            {product.short_description.en}
                                        </p>
                                    )}
                                    {product.short_description?.ar && (
                                        <p className="font-arabic text-muted-foreground leading-relaxed" dir="rtl">
                                            {product.short_description.ar}
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* Key Stats Grid */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                                {/* Base Price */}
                                <div className="rounded-2xl border border-border/60 bg-muted/15 p-3.5">
                                    <span className="text-[11px] text-muted-foreground font-semibold block">
                                        {isRtl ? 'سعر الكتالوج' : 'Catalog Price'}
                                    </span>
                                    <span className="text-xl font-black text-foreground font-mono">
                                        {format(basePrice)}
                                    </span>
                                    {product.compare_at_price && (
                                        <span className="text-xs text-muted-foreground line-through block font-mono">
                                            {format(product.compare_at_price)}
                                        </span>
                                    )}
                                </div>

                                {/* Stock Quantity */}
                                <div className="rounded-2xl border border-border/60 bg-muted/15 p-3.5">
                                    <span className="text-[11px] text-muted-foreground font-semibold block">
                                        {isRtl ? 'مستوى المخزون' : 'Stock Level'}
                                    </span>
                                    <div className="flex items-center gap-1.5 mt-0.5">
                                        <span
                                            className={`text-xl font-black font-mono ${
                                                product.stock_quantity === 0
                                                    ? 'text-red-500'
                                                    : product.low_stock_threshold && product.stock_quantity <= product.low_stock_threshold
                                                    ? 'text-amber-500'
                                                    : 'text-foreground'
                                            }`}
                                        >
                                            {product.stock_quantity}
                                        </span>
                                        <span className="text-xs text-muted-foreground">{isRtl ? 'وحدة' : 'units'}</span>
                                    </div>
                                    <span className="text-[10px] text-muted-foreground block">
                                        {product.stock_quantity === 0
                                            ? (isRtl ? 'نفد المخزون' : 'Out of Stock')
                                            : product.low_stock_threshold && product.stock_quantity <= product.low_stock_threshold
                                            ? (isRtl ? `مخزون منخفض (الحد: ${product.low_stock_threshold})` : `Low Stock (Threshold: ${product.low_stock_threshold})`)
                                            : (isRtl ? 'متوفر للطلب' : 'Available for order')}
                                    </span>
                                </div>

                                {/* Category */}
                                <div className="rounded-2xl border border-border/60 bg-muted/15 p-3.5">
                                    <span className="text-[11px] text-muted-foreground font-semibold block">
                                        {isRtl ? 'القسم' : 'Category'}
                                    </span>
                                    {product.category ? (
                                        <Link
                                            href={`/admin/categories/${product.category.id}`}
                                            className="text-sm font-bold text-primary hover:underline block truncate mt-0.5"
                                        >
                                            {resolveBilingual(product.category.name as any)}
                                        </Link>
                                    ) : (
                                        <span className="text-sm font-bold text-muted-foreground block mt-0.5">—</span>
                                    )}
                                    <span className="text-[10px] text-muted-foreground block">{isRtl ? 'انقر لعرض القسم' : 'Click to view category'}</span>
                                </div>

                                {/* Brand */}
                                <div className="rounded-2xl border border-border/60 bg-muted/15 p-3.5">
                                    <span className="text-[11px] text-muted-foreground font-semibold block">
                                        {isRtl ? 'العلامة التجارية' : 'Brand'}
                                    </span>
                                    {product.brand ? (
                                        <Link
                                            href={`/admin/brands/${product.brand.id}`}
                                            className="text-sm font-bold text-primary hover:underline block truncate mt-0.5"
                                        >
                                            {resolveBilingual(product.brand.name as any)}
                                        </Link>
                                    ) : (
                                        <span className="text-sm font-bold text-muted-foreground block mt-0.5">—</span>
                                    )}
                                    <span className="text-[10px] text-muted-foreground block">{isRtl ? 'انقر لعرض العلامة' : 'Click to view brand'}</span>
                                </div>
                            </div>

                            {/* Additional Metrics Row */}
                            <div className="pt-3 border-t border-border/60 flex items-center justify-between flex-wrap gap-4 text-xs text-muted-foreground">
                                <div className="flex items-center gap-5 flex-wrap">
                                    <div>
                                        <span>{isRtl ? 'إجمالي الطلبات: ' : 'Total Orders: '}</span>
                                        <strong className="text-foreground">{stats?.sales_count ?? 0}</strong>
                                    </div>
                                    <div>
                                        <span>{isRtl ? 'الوحدات المباعة: ' : 'Units Sold: '}</span>
                                        <strong className="text-foreground">{stats?.units_sold ?? 0}</strong>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <Star className="size-3.5 fill-amber-400 text-amber-400" />
                                        <strong className="text-foreground">{Number(product.rating_cache || 0).toFixed(1)}</strong>
                                        <span>({product.reviews_count || 0} {isRtl ? 'تقييم' : 'reviews'})</span>
                                    </div>
                                </div>

                                {costPrice !== null && (
                                    <div className="text-xs bg-muted/30 px-3 py-1.5 rounded-xl border border-border/50">
                                        <span>{isRtl ? 'التكلفة: ' : 'Cost: '}</span>
                                        <span className="font-mono font-semibold text-foreground">{format(costPrice)}</span>
                                        {profitAmount !== null && (
                                            <span className="ms-2 text-emerald-600 font-semibold">
                                                ({isRtl ? 'الربح:' : 'Profit:'} +{format(profitAmount)} / {profitMarginPercent}%)
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* PRODUCT OPTIONS & VARIANTS INSPECTION CARD */}
                        <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-xs space-y-6">
                            <div className="flex items-center justify-between pb-3 border-b border-border/60 flex-wrap gap-2">
                                <div className="flex items-center gap-2">
                                    <Palette className="size-4 text-primary" />
                                    <h3 className="font-bold text-sm text-foreground">
                                        {isRtl ? 'فحص خيارات وخصائص المنتج' : 'Product Options & Variants Inspection'}
                                    </h3>
                                </div>
                                <div className="flex items-center gap-2 text-xs">
                                    <Badge variant="outline" className="text-[11px] font-semibold gap-1">
                                        <span>{colors.length}</span> {isRtl ? 'ألوان' : 'Colors'}
                                    </Badge>
                                    <Badge variant="outline" className="text-[11px] font-semibold gap-1">
                                        <span>{configs.length}</span> {isRtl ? 'مواصفات' : 'Specs'}
                                    </Badge>
                                    <Badge variant="outline" className="text-[11px] font-semibold gap-1">
                                        <span>{sizes.length}</span> {isRtl ? 'مقاسات' : 'Sizes'}
                                    </Badge>
                                </div>
                            </div>

                            {/* Section 1: Color Variants */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                        <Palette className="size-3.5 text-primary" />
                                        <span>{isRtl ? `خيارات الألوان (${colors.length})` : `Color Variants (${colors.length})`}</span>
                                    </label>
                                    <span className="text-[11px] text-muted-foreground">
                                        {isRtl ? 'انقر على اللون لاختبار تبديل الصورة الرئيسية' : 'Click a color to test live hero image change'}
                                    </span>
                                </div>

                                {colors.length === 0 ? (
                                    <div className="rounded-2xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                                        {isRtl ? 'لا توجد خيارات ألوان محددة لهذا المنتج.' : 'No color variants defined for this product.'}
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {colors.map((c, idx) => {
                                            const bi = getVariantBilingual(c);
                                            const isSelected = selectedColor?.value === c.value;
                                            return (
                                                <button
                                                    key={idx}
                                                    type="button"
                                                    onClick={() => handleColorClick(c)}
                                                    className={`flex items-center justify-between p-3 rounded-2xl border text-start transition-all cursor-pointer ${
                                                        isSelected
                                                            ? 'border-primary bg-primary/[0.04] ring-2 ring-primary/20 shadow-xs'
                                                            : 'border-border/70 hover:border-foreground/30 bg-card'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <div
                                                            className="size-7 rounded-full border-2 border-background shadow-xs shrink-0 relative flex items-center justify-center"
                                                            style={{ backgroundColor: c.hex || '#000000' }}
                                                        >
                                                            {isSelected && (
                                                                <Check className="size-3.5 text-white drop-shadow-md stroke-[3]" />
                                                            )}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="font-bold text-xs text-foreground truncate">
                                                                {bi.en}
                                                            </div>
                                                            <div className="font-arabic text-[11px] text-muted-foreground truncate" dir="rtl">
                                                                {bi.ar}
                                                            </div>
                                                            {c.hex && (
                                                                <span className="font-mono text-[10px] text-muted-foreground/80 uppercase">
                                                                    {c.hex}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* Photo Attachment Status */}
                                                    <div className="shrink-0 ms-2">
                                                        {c.image ? (
                                                            <div className="flex items-center gap-1.5 bg-muted/40 p-1 rounded-xl border border-border/60">
                                                                <img
                                                                    src={c.image}
                                                                    alt={bi.en}
                                                                    className="size-8 rounded-lg object-cover"
                                                                />
                                                                <span className="text-[10px] font-semibold text-emerald-600 pe-1">
                                                                    {isRtl ? 'صورة مرتبطة' : 'Photo Bound'}
                                                                </span>
                                                            </div>
                                                        ) : (
                                                            <span className="text-[10px] text-muted-foreground italic">
                                                                {isRtl ? 'بدون صورة' : 'No Photo'}
                                                            </span>
                                                        )}
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Section 2: Storage & Configurations */}
                            <div className="space-y-3 pt-2 border-t border-border/50">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                        <HardDrive className="size-3.5 text-primary" />
                                        <span>{isRtl ? `المساحة والمواصفات (${configs.length})` : `Storage & Hardware Configurations (${configs.length})`}</span>
                                    </label>
                                    <span className="text-[11px] text-muted-foreground">
                                        {isRtl ? 'انقر على الخيار لاختبار إعادة احتساب السعر' : 'Click option to test price recalculation'}
                                    </span>
                                </div>

                                {configs.length === 0 ? (
                                    <div className="rounded-2xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                                        {isRtl ? 'لا توجد خيارات مواصفات محددة.' : 'No storage or configuration options defined.'}
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                                        {configs.map((cfg, idx) => {
                                            const bi = getVariantBilingual(cfg);
                                            const diff = Number(cfg.price_diff) || 0;
                                            const isSelected = selectedConfig?.value === cfg.value;
                                            return (
                                                <button
                                                    key={idx}
                                                    type="button"
                                                    onClick={() => setSelectedConfig(cfg)}
                                                    className={`p-3 rounded-2xl border text-start transition-all cursor-pointer ${
                                                        isSelected
                                                            ? 'border-primary bg-primary/[0.04] ring-2 ring-primary/20 shadow-xs'
                                                            : 'border-border/70 hover:border-foreground/30 bg-card'
                                                    }`}
                                                >
                                                    <div className="font-bold text-xs text-foreground truncate">
                                                        {bi.en}
                                                    </div>
                                                    <div className="font-arabic text-[11px] text-muted-foreground truncate" dir="rtl">
                                                        {bi.ar}
                                                    </div>
                                                    <div className="mt-2 flex items-center justify-between text-xs">
                                                        <span className="text-[11px] text-muted-foreground">{isRtl ? 'الفارق:' : 'Adjustment:'}</span>
                                                        <span className="font-mono font-bold text-primary">
                                                            {diff > 0 ? `+${format(diff)}` : diff < 0 ? `-${format(Math.abs(diff))}` : `+${format(0)}`}
                                                        </span>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Section 3: Sizes */}
                            <div className="space-y-3 pt-2 border-t border-border/50">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                        <Ruler className="size-3.5 text-primary" />
                                        <span>{isRtl ? `المقاسات (${sizes.length})` : `Sizes (${sizes.length})`}</span>
                                    </label>
                                    <span className="text-[11px] text-muted-foreground">
                                        {isRtl ? 'انقر على الخيار لاختبار إعادة احتساب السعر' : 'Click option to test price recalculation'}
                                    </span>
                                </div>

                                {sizes.length === 0 ? (
                                    <div className="rounded-2xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                                        {isRtl ? 'لا توجد خيارات مقاسات محددة لهذا المنتج.' : 'No size options defined for this product.'}
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                        {sizes.map((s, idx) => {
                                            const bi = getVariantBilingual(s);
                                            const diff = Number(s.price_diff) || 0;
                                            const isSelected = selectedSize?.value === s.value;
                                            return (
                                                <button
                                                    key={idx}
                                                    type="button"
                                                    onClick={() => setSelectedSize(s)}
                                                    className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                                                        isSelected
                                                            ? 'border-primary bg-primary/[0.04] ring-2 ring-primary/20 shadow-xs'
                                                            : 'border-border/70 hover:border-foreground/30 bg-card'
                                                    }`}
                                                >
                                                    <div className="font-bold text-xs text-foreground truncate">
                                                        {bi.en}
                                                    </div>
                                                    <div className="font-arabic text-[11px] text-muted-foreground truncate" dir="rtl">
                                                        {bi.ar}
                                                    </div>
                                                    <div className="mt-1 text-[11px] font-mono font-semibold text-primary">
                                                        {diff > 0 ? `+${format(diff)}` : diff < 0 ? `-${format(Math.abs(diff))}` : format(0)}
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Full Product Descriptions (Bilingual) */}
                        <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
                            <h3 className="font-bold text-sm text-foreground flex items-center gap-2 pb-2 border-b border-border/60">
                                <Layers className="size-4 text-primary" />
                                <span>{isRtl ? 'وصف المنتج التفصيلي' : 'Detailed Product Descriptions'}</span>
                            </h3>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
                                <div className="space-y-2">
                                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                                        {isRtl ? 'الوصف بالإنجليزية' : 'English Full Description'}
                                    </span>
                                    <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 text-xs text-foreground whitespace-pre-wrap leading-relaxed min-h-[140px]">
                                        {product.description?.en || (isRtl ? 'لم يتم تقديم وصف بالإنجليزية.' : 'No English description provided.')}
                                    </div>
                                </div>

                                <div className="space-y-2" dir="rtl">
                                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                                        الوصف التفصيلي بالعربية
                                    </span>
                                    <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 text-xs font-arabic text-foreground whitespace-pre-wrap leading-relaxed min-h-[140px]">
                                        {product.description?.ar || 'لا يوجد وصف تفصيلي بالعربية.'}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Customer Reviews & Feedback Inspection */}
                        <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
                            <div className="flex items-center justify-between pb-2 border-b border-border/60 flex-wrap gap-2">
                                <div className="flex items-center gap-2">
                                    <MessageSquare className="size-4 text-primary" />
                                    <h3 className="font-bold text-sm text-foreground">
                                        {isRtl ? 'تقييمات وآراء العملاء' : 'Customer Reviews & Ratings'}
                                    </h3>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-muted-foreground font-semibold">
                                        {isRtl ? 'متوسط التقييم: ' : 'Rating Score: '}{Number(product.rating_cache || 0).toFixed(1)} ★
                                    </span>
                                    <Button variant="ghost" size="sm" asChild className="text-xs h-7 gap-1">
                                        <Link href="/admin/reviews">
                                            <span>{isRtl ? 'إدارة التقييمات' : 'Manage Reviews'}</span>
                                            {isRtl ? <ChevronLeft className="size-3" /> : <ChevronRight className="size-3" />}
                                        </Link>
                                    </Button>
                                </div>
                            </div>

                            {(!product.reviews || product.reviews.length === 0) ? (
                                <div className="p-6 rounded-2xl border border-dashed border-border/70 text-center text-xs text-muted-foreground">
                                    {isRtl ? 'لا توجد تقييمات من العملاء لهذا المنتج حتى الآن.' : 'No customer reviews submitted yet for this product.'}
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {product.reviews.map((rev) => (
                                        <div
                                            key={rev.id}
                                            className="p-4 rounded-2xl border border-border/60 bg-muted/15 space-y-2 text-xs"
                                        >
                                            <div className="flex items-center justify-between flex-wrap gap-2">
                                                <div className="flex items-center gap-2.5">
                                                    {rev.user?.avatar ? (
                                                        <img
                                                            src={rev.user.avatar}
                                                            alt={rev.user?.name || 'User'}
                                                            className="size-7 rounded-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="size-7 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                                                            {(rev.user?.name || 'U').charAt(0).toUpperCase()}
                                                        </div>
                                                    )}
                                                    <div>
                                                        <span className="font-bold text-foreground block">
                                                            {rev.user?.name || (isRtl ? 'مشتري موثق' : 'Verified Buyer')}
                                                        </span>
                                                        <span className="text-[10px] text-muted-foreground">
                                                            {new Date(rev.created_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-2">
                                                    <div className="flex items-center gap-0.5 text-amber-500">
                                                        {Array.from({ length: 5 }).map((_, i) => (
                                                            <Star
                                                                key={i}
                                                                className={`size-3 ${
                                                                    i < rev.rating
                                                                        ? 'fill-amber-400 text-amber-400'
                                                                        : 'text-muted-foreground/30'
                                                                }`}
                                                            />
                                                        ))}
                                                    </div>
                                                    <Badge
                                                        variant="outline"
                                                        className={`text-[10px] px-2 py-0 font-semibold ${
                                                            rev.is_approved
                                                                ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                                                                : 'bg-amber-500/10 text-amber-600 border-amber-500/30'
                                                        }`}
                                                    >
                                                        {rev.is_approved ? (isRtl ? 'معتمد' : 'Approved') : (isRtl ? 'قيد المراجعة' : 'Pending')}
                                                    </Badge>
                                                </div>
                                            </div>

                                            <p className="text-foreground leading-relaxed pt-1">
                                                {rev.comment}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Decline Product Dialog */}
            <Dialog open={declineModalOpen} onOpenChange={(open) => { if (!open && !isProcessing) setDeclineModalOpen(false); }}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-red-600">
                            <AlertTriangle className="size-5" />
                            <span>{isRtl ? 'رفض المنتج' : 'Decline Product'}</span>
                        </DialogTitle>
                        <DialogDescription>
                            {isRtl ? 'يرجى تقديم سبب رفض هذا المنتج. سيتم إرسال إشعار عبر البريد الإلكتروني إلى التاجر يوضح التعديلات المطلوبة.' : 'Please provide a reason for declining this product. An email notification will be sent to the vendor explaining the corrections required.'}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleDecline} className="space-y-4 pt-2">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground">
                                {isRtl ? 'سبب الرفض *' : 'Reason for Rejection *'}
                            </label>
                            <Textarea
                                required
                                rows={4}
                                value={declineReason}
                                onChange={(e) => setDeclineReason(e.target.value)}
                                placeholder={isRtl ? 'مثال: يرجى تحديث صور المنتج لتتوافق مع معايير المنصة أو التحقق من دقة رمز SKU...' : 'e.g. Please update product images to meet marketplace resolution standards or verify SKU specifications...'}
                                className="text-xs rounded-xl"
                            />
                        </div>

                        <DialogFooter className="gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setDeclineModalOpen(false)}
                                disabled={isProcessing}
                            >
                                {isRtl ? 'إلغاء' : 'Cancel'}
                            </Button>
                            <Button
                                type="submit"
                                variant="destructive"
                                disabled={isProcessing || !declineReason.trim()}
                                className="bg-red-600 hover:bg-red-700 text-white font-semibold"
                            >
                                {isProcessing ? (isRtl ? 'جاري الرفض...' : 'Declining...') : (isRtl ? 'تأكيد الرفض' : 'Confirm Rejection')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Approve Confirmation Dialog */}
            <Dialog open={confirmAcceptOpen} onOpenChange={(open) => { if (!open && !isProcessing) setConfirmAcceptOpen(false); }}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{isRtl ? 'اعتماد ونشر المنتج' : 'Approve & Publish Product'}</DialogTitle>
                        <DialogDescription>
                            {isRtl ? 'الموافقة على هذا المنتج ونشره في المتجر المباشر؟' : 'Approve and publish this product to the live storefront?'}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button type="button" variant="outline" onClick={() => setConfirmAcceptOpen(false)} disabled={isProcessing}>
                            {isRtl ? 'إلغاء' : 'Cancel'}
                        </Button>
                        <Button type="button" onClick={confirmAccept} disabled={isProcessing} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                            {isProcessing ? (isRtl ? 'جاري الاعتماد...' : 'Approving...') : (isRtl ? 'تأكيد الاعتماد' : 'Approve & Publish')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog open={confirmDeleteOpen} onOpenChange={(open) => { if (!open && !isProcessing) setConfirmDeleteOpen(false); }}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{isRtl ? 'حذف المنتج نهائياً' : 'Delete Product'}</DialogTitle>
                        <DialogDescription>
                            {isRtl ? 'هل أنت متأكد من رغبتك في حذف هذا المنتج نهائياً؟ لا يمكن التراجع عن هذا الإجراء.' : 'Are you sure you want to permanently delete this product? This action cannot be undone.'}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button type="button" variant="outline" onClick={() => setConfirmDeleteOpen(false)} disabled={isProcessing}>
                            {isRtl ? 'إلغاء' : 'Cancel'}
                        </Button>
                        <Button type="button" variant="destructive" onClick={confirmDelete} disabled={isProcessing}>
                            {isProcessing ? (isRtl ? 'جاري الحذف...' : 'Deleting...') : (isRtl ? 'تأكيد الحذف' : 'Delete')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </PanelLayout>
    );
}
