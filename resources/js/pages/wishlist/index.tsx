import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { useWishlist } from '@/hooks/use-wishlist';
import { useCart } from '@/hooks/use-cart';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Heart,
    ShoppingBag,
    Trash2,
    Store as StoreIcon,
    Star,
    ChevronRight,
    ChevronLeft,
    Check,
    ArrowRight,
    Sparkles,
} from 'lucide-react';

interface ProductImage {
    id: number;
    product_id: number;
    image_path: string;
    is_primary: boolean;
}

interface WishlistProduct {
    id: number;
    store_id: number;
    category_id: number;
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
    };
    category?: {
        id: number;
        name: Record<string, string>;
        slug: string;
    };
    images?: ProductImage[];
}

interface WishlistIndexProps {
    wishlistProducts: WishlistProduct[];
}

export default function WishlistIndex({ wishlistProducts = [] }: WishlistIndexProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();
    const { isInWishlist, removeFromWishlist, clearWishlist } = useWishlist();
    const { addItem, toggleCart } = useCart();
    const ArrowIcon = isRtl ? ChevronLeft : ChevronRight;

    // Filter to only display products currently recognized in the local/server wishlist
    const visibleProducts = wishlistProducts.filter((p) => isInWishlist(p.id));

    const [allAddedToast, setAllAddedToast] = useState(false);
    const [confirmClearOpen, setConfirmClearOpen] = useState(false);

    const handleAddToCart = (product: WishlistProduct, openDrawer = true) => {
        addItem(
            {
                id: product.id,
                slug: product.slug,
                name: product.name,
                price: Number(product.price),
                compare_at_price: product.compare_at_price ? Number(product.compare_at_price) : null,
                thumbnail:
                    product.thumbnail ||
                    product.images?.find((img) => img.is_primary)?.image_path ||
                    product.images?.[0]?.image_path,
                store: product.store,
            },
            1
        );

        if (openDrawer) {
            toggleCart(true);
        }
    };

    const handleAddAllToCart = () => {
        visibleProducts.forEach((product) => {
            if (product.stock_quantity > 0) {
                addItem(
                    {
                        id: product.id,
                        slug: product.slug,
                        name: product.name,
                        price: Number(product.price),
                        compare_at_price: product.compare_at_price ? Number(product.compare_at_price) : null,
                        thumbnail:
                            product.thumbnail ||
                            product.images?.find((img) => img.is_primary)?.image_path ||
                            product.images?.[0]?.image_path,
                        store: product.store,
                    },
                    1
                );
            }
        });

        setAllAddedToast(true);
        setTimeout(() => setAllAddedToast(false), 3000);
        toggleCart(true);
    };

    const handleClearAll = () => {
        setConfirmClearOpen(true);
    };

    const confirmClearAll = () => {
        clearWishlist();
        setConfirmClearOpen(false);
    };

    return (
        <StorefrontLayout>
            <Head title={`${t('wishlist.title')} | MV-Store`} />

            {/* Breadcrumbs */}
            <nav className="bg-muted/30 border-b border-border/60 py-3.5 text-xs">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center gap-2 text-muted-foreground">
                    <Link href="/" className="hover:text-foreground transition-colors font-medium">
                        {t('nav.home')}
                    </Link>
                    <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                    <span className="font-semibold text-foreground">
                        {t('wishlist.title')}
                    </span>
                </div>
            </nav>

            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-6 border-b border-border/70">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground flex items-center gap-3">
                            <Heart className="size-7 text-red-500 fill-red-500" />
                            <span>{t('wishlist.title')}</span>
                        </h1>
                        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                            {visibleProducts.length} {t('wishlist.items_count')}
                        </p>
                    </div>

                    {visibleProducts.length > 0 && (
                        <div className="flex items-center gap-2.5">
                            <Button
                                size="sm"
                                onClick={handleAddAllToCart}
                                className="text-xs font-bold rounded-xl gap-2 h-9 px-4 shadow-xs cursor-pointer"
                            >
                                <ShoppingBag className="size-3.5" />
                                <span>{t('wishlist.add_all_to_cart')}</span>
                            </Button>
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={handleClearAll}
                                className="text-xs font-semibold rounded-xl gap-1.5 h-9 text-muted-foreground hover:text-destructive cursor-pointer"
                            >
                                <Trash2 className="size-3.5" />
                                <span>{t('wishlist.clear_all')}</span>
                            </Button>
                        </div>
                    )}
                </div>

                {allAddedToast && (
                    <div className="mb-6 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-2">
                        <Check className="size-4" />
                        <span>{t('wishlist.all_added_to_cart')}</span>
                    </div>
                )}

                {/* Empty State */}
                {visibleProducts.length === 0 ? (
                    <div className="rounded-3xl border border-dashed border-border/80 bg-card p-12 sm:p-16 text-center max-w-md mx-auto my-8">
                        <div className="size-16 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mx-auto mb-4">
                            <Heart className="size-8" />
                        </div>
                        <h2 className="font-extrabold text-lg text-foreground mb-1.5">
                            {t('wishlist.empty')}
                        </h2>
                        <p className="text-xs text-muted-foreground max-w-xs mx-auto mb-6 leading-relaxed">
                            {t('wishlist.empty_sub')}
                        </p>
                        <Button asChild size="lg" className="rounded-2xl font-bold text-xs px-6 shadow-md cursor-pointer">
                            <Link href="/">
                                <span>{t('wishlist.explore_cta')}</span>
                                <ArrowIcon className="size-4 ms-1" />
                            </Link>
                        </Button>
                    </div>
                ) : (
                    /* Products Grid */
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {visibleProducts.map((p) => {
                            const price = Number(p.price);
                            const compare = p.compare_at_price ? Number(p.compare_at_price) : 0;
                            const discountPercent =
                                compare > price ? Math.round(((compare - price) / compare) * 100) : 0;
                            const imgUrl =
                                p.thumbnail ||
                                p.images?.find((img) => img.is_primary)?.image_path ||
                                p.images?.[0]?.image_path ||
                                'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop';
                            const isOutOfStock = p.stock_quantity <= 0;

                            return (
                                <div
                                    key={p.id}
                                    className="group rounded-3xl border border-border/70 bg-card p-4 shadow-xs flex flex-col justify-between transition-all hover:border-primary/50 hover:shadow-lg relative overflow-hidden"
                                >
                                    {/* Discount badge */}
                                    {discountPercent > 0 && (
                                        <div className="absolute top-4 start-4 z-10 px-2.5 py-0.5 rounded-full bg-red-600 text-white font-extrabold text-[10px] shadow-xs">
                                            -{discountPercent}%
                                        </div>
                                    )}

                                    {/* Remove from Wishlist button */}
                                    <button
                                        type="button"
                                        onClick={() => removeFromWishlist(p.id)}
                                        className="absolute top-4 end-4 z-10 size-8 rounded-full bg-background/80 backdrop-blur-md border border-border/80 text-red-500 hover:bg-destructive hover:text-white transition-all flex items-center justify-center shadow-xs cursor-pointer"
                                        title={t('wishlist.remove')}
                                    >
                                        <Heart className="size-4 fill-current" />
                                    </button>

                                    <div>
                                        {/* Product Image Link */}
                                        <Link
                                            href={`/products/${p.slug}`}
                                            className="block relative aspect-square rounded-2xl overflow-hidden bg-muted/40 mb-3 border border-border/50 group/img"
                                        >
                                            <img
                                                src={imgUrl}
                                                alt={resolveBilingual(p.name, 'Product')}
                                                className="w-full h-full object-cover transition-transform duration-300 group-hover/img:scale-105"
                                            />
                                        </Link>

                                        {/* Store vendor badge */}
                                        <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                                            <div className="flex items-center gap-1 font-semibold text-primary truncate">
                                                <StoreIcon className="size-3" />
                                                <span className="truncate">{resolveBilingual(p.store?.name, 'Store')}</span>
                                            </div>
                                            {p.category && (
                                                <span className="text-[11px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground shrink-0">
                                                    {resolveBilingual(p.category.name)}
                                                </span>
                                            )}
                                        </div>

                                        {/* Product Title */}
                                        <h3 className="font-bold text-sm tracking-tight text-foreground line-clamp-2 group-hover:text-primary transition-colors mb-2">
                                            <Link href={`/products/${p.slug}`}>
                                                {resolveBilingual(p.name, 'Product')}
                                            </Link>
                                        </h3>

                                        {/* Star Rating */}
                                        <div className="flex items-center gap-1.5 text-xs mb-3 text-amber-500">
                                            <Star className="size-3.5 fill-current" />
                                            <span className="font-bold text-foreground">
                                                {Number(p.rating_cache).toFixed(1)}
                                            </span>
                                            <span className="text-muted-foreground">
                                                ({p.reviews_count})
                                            </span>
                                        </div>
                                    </div>

                                    {/* Bottom Area: Pricing & Actions */}
                                    <div className="pt-3 border-t border-border/60 space-y-3">
                                        <div className="flex items-baseline justify-between">
                                            <div>
                                                <span className="text-lg font-black text-foreground">
                                                    {format(price)}
                                                </span>
                                                {compare > price && (
                                                    <span className="text-xs text-muted-foreground line-through ms-2">
                                                        {format(compare)}
                                                    </span>
                                                )}
                                            </div>

                                            <span
                                                className={`text-[11px] font-semibold ${
                                                    isOutOfStock ? 'text-red-500' : 'text-emerald-600 dark:text-emerald-400'
                                                }`}
                                            >
                                                {isOutOfStock ? t('wishlist.out_of_stock') : t('wishlist.in_stock')}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2">
                                            <Button
                                                size="sm"
                                                disabled={isOutOfStock}
                                                onClick={() => handleAddToCart(p, true)}
                                                className="w-full gap-1.5 font-bold text-xs h-9 rounded-xl shadow-xs cursor-pointer"
                                            >
                                                <ShoppingBag className="size-3.5" />
                                                <span>{t('wishlist.move_to_cart')}</span>
                                            </Button>

                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => removeFromWishlist(p.id)}
                                                className="w-full gap-1 text-xs h-9 rounded-xl text-muted-foreground hover:text-destructive cursor-pointer"
                                            >
                                                <Trash2 className="size-3.5" />
                                                <span>{t('wishlist.remove')}</span>
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <Dialog open={confirmClearOpen} onOpenChange={setConfirmClearOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{isRtl ? 'إفراغ قائمة الرغبات' : 'Clear Wishlist'}</DialogTitle>
                        <DialogDescription className="text-xs">
                            {isRtl
                                ? 'هل أنت متأكد من رغبتك في إفراغ قائمة الرغبات بالكامل؟'
                                : 'Are you sure you want to clear your entire wishlist?'}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button type="button" variant="outline" onClick={() => setConfirmClearOpen(false)} className="cursor-pointer">
                            {t('action.cancel')}
                        </Button>
                        <Button type="button" variant="destructive" onClick={confirmClearAll} className="cursor-pointer font-bold">
                            {t('wishlist.clear_all')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </StorefrontLayout>
    );
}
