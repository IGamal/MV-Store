import { useCart } from '@/hooks/use-cart';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { Button } from '@/components/ui/button';
import { Link, router } from '@inertiajs/react';
import {
    ShoppingBag,
    X,
    Plus,
    Minus,
    Trash2,
    Store,
    ArrowRight,
    ArrowLeft,
    ShieldCheck,
} from 'lucide-react';

export default function CartDrawer() {
    const { items, isOpen, toggleCart, updateQuantity, removeItem, clearCart, subtotal, totalCount } =
        useCart();
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();

    if (!isOpen) return null;

    const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

    return (
        <div className="fixed inset-0 z-50 overflow-hidden">
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
                onClick={() => toggleCart(false)}
            />

            {/* Slide-over panel */}
            <div
                className={`fixed inset-y-0 ${
                    isRtl ? 'left-0' : 'right-0'
                } flex max-w-full z-50 animate-in ${
                    isRtl ? 'slide-in-from-left' : 'slide-in-from-right'
                } duration-300`}
            >
                <div className="w-screen max-w-md bg-card border-s border-border/80 shadow-2xl flex flex-col h-full">
                    {/* Header */}
                    <div className="p-4 sm:p-5 border-b border-border/70 flex items-center justify-between bg-muted/40">
                        <div className="flex items-center gap-2.5">
                            <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                                <ShoppingBag className="size-4.5" />
                            </div>
                            <div>
                                <h2 className="font-bold text-base text-foreground">
                                    {t('store.cart')}
                                </h2>
                                <span className="text-xs text-muted-foreground">
                                    {totalCount} {totalCount === 1 ? t('store.item') : t('store.items')}
                                </span>
                            </div>
                        </div>

                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleCart(false)}
                            className="h-8 w-8 p-0 rounded-full"
                        >
                            <X className="size-4" />
                        </Button>
                    </div>

                    {/* Cart Items List */}
                    <div className="flex-1 overflow-y-auto p-4 sm:p-5 divide-y divide-border/60">
                        {items.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center p-6">
                                <div className="size-16 rounded-full bg-muted flex items-center justify-center text-muted-foreground mb-4">
                                    <ShoppingBag className="size-8 stroke-[1.5]" />
                                </div>
                                <h3 className="font-bold text-base text-foreground mb-1">
                                    {t('store.cart_empty')}
                                </h3>
                                <p className="text-xs text-muted-foreground max-w-xs mb-6">
                                    {t('store.cart_empty_sub')}
                                </p>
                                <Button
                                    onClick={() => toggleCart(false)}
                                    className="font-semibold text-xs"
                                >
                                    {t('store.browse_cta')}
                                </Button>
                            </div>
                        ) : (
                            items.map((item) => {
                                const itemKey = item.cartKey || String(item.id);
                                return (
                                <div key={itemKey} className="py-4 flex gap-3.5 first:pt-0 last:pb-0">
                                    {/* Thumbnail */}
                                    <div className="size-16 sm:size-20 rounded-xl bg-muted/60 border border-border/60 overflow-hidden shrink-0 flex items-center justify-center">
                                        {item.slug ? (
                                            <Link
                                                href={`/products/${item.slug}`}
                                                onClick={() => toggleCart(false)}
                                                className="w-full h-full block"
                                            >
                                                {item.image ? (
                                                    <img
                                                        src={item.image}
                                                        alt={resolveBilingual(item.name, 'Product')}
                                                        className="w-full h-full object-cover transition-transform hover:scale-105"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center">
                                                        <ShoppingBag className="size-6 text-muted-foreground/40" />
                                                    </div>
                                                )}
                                            </Link>
                                        ) : item.image ? (
                                            <img
                                                src={item.image}
                                                alt={resolveBilingual(item.name, 'Product')}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <ShoppingBag className="size-6 text-muted-foreground/40" />
                                        )}
                                    </div>

                                    {/* Details */}
                                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                                        <div>
                                            <div className="flex items-start justify-between gap-2">
                                                {item.slug ? (
                                                    <Link
                                                        href={`/products/${item.slug}`}
                                                        onClick={() => toggleCart(false)}
                                                        className="font-semibold text-xs text-foreground line-clamp-1 hover:text-primary transition-colors"
                                                    >
                                                        {resolveBilingual(item.name, 'Product')}
                                                    </Link>
                                                ) : (
                                                    <h4 className="font-semibold text-xs text-foreground line-clamp-1">
                                                        {resolveBilingual(item.name, 'Product')}
                                                    </h4>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => removeItem(itemKey)}
                                                    className="text-muted-foreground hover:text-destructive transition-colors p-0.5"
                                                    title={t('store.remove')}
                                                >
                                                    <Trash2 className="size-3.5" />
                                                </button>
                                            </div>

                                            {/* Variant Options pills */}
                                            {item.selectedOptions && Object.keys(item.selectedOptions).length > 0 && (
                                                <div className="flex flex-wrap gap-1 mt-1">
                                                    {Object.entries(item.selectedOptions).map(([key, val]) => (
                                                        <span
                                                            key={key}
                                                            className="inline-block px-1.5 py-0.5 rounded text-[10px] bg-muted text-muted-foreground border border-border/60"
                                                        >
                                                            {val}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}

                                            {item.storeName && (
                                                <div className="text-[11px] text-muted-foreground flex items-center gap-1 mt-1">
                                                    <Store className="size-3 text-primary" />
                                                    <span className="truncate">
                                                        {resolveBilingual(item.storeName, 'Store')}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex items-center justify-between mt-3">
                                            {/* Price */}
                                            <div>
                                                <span className="font-bold text-sm text-foreground">
                                                    {format(item.price)}
                                                </span>
                                                {item.compare_at_price && item.compare_at_price > item.price && (
                                                    <span className="text-[10px] text-muted-foreground line-through ms-1.5">
                                                        {format(item.compare_at_price)}
                                                    </span>
                                                )}
                                            </div>

                                            {/* Quantity Controls */}
                                            <div className="inline-flex items-center gap-1 bg-muted/60 border border-border/70 rounded-lg p-0.5 text-xs">
                                                <button
                                                    type="button"
                                                    onClick={() => updateQuantity(itemKey, item.quantity - 1)}
                                                    className="size-6 flex items-center justify-center rounded-md hover:bg-card text-muted-foreground hover:text-foreground transition-colors"
                                                >
                                                    <Minus className="size-3" />
                                                </button>
                                                <span className="font-bold px-1.5 min-w-5 text-center text-xs">
                                                    {item.quantity}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => updateQuantity(itemKey, item.quantity + 1)}
                                                    className="size-6 flex items-center justify-center rounded-md hover:bg-card text-muted-foreground hover:text-foreground transition-colors"
                                                >
                                                    <Plus className="size-3" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                            })
                        )}
                    </div>

                    {/* Footer Summary & Checkout */}
                    {items.length > 0 && (
                        <div className="p-4 sm:p-5 border-t border-border/70 bg-muted/30 space-y-3.5">
                            <div className="space-y-1.5 text-xs">
                                <div className="flex items-center justify-between text-muted-foreground">
                                    <span>{t('store.subtotal')}</span>
                                    <span className="font-semibold text-foreground">
                                        {format(subtotal)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between text-muted-foreground">
                                    <span>{t('store.shipping')}</span>
                                    <span className="text-muted-foreground font-medium">
                                        {isRtl ? 'يُحسب عند إتمام الطلب' : 'Calculated at checkout'}
                                    </span>
                                </div>
                                <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                                    {isRtl
                                        ? 'شحن عادي مجاني للطلبات فوق 150$ لكل متجر'
                                        : 'Free regular shipping on $150+ per store'}
                                </div>
                                <div className="border-t border-border/60 pt-2 flex items-center justify-between text-sm font-bold text-foreground">
                                    <div>
                                        <span>{t('store.total')}</span>
                                        <span className="block text-[10px] font-normal text-muted-foreground">
                                            {isRtl ? 'قبل الشحن والضريبة' : 'Excl. shipping & tax'}
                                        </span>
                                    </div>
                                    <span className="text-base text-primary">
                                        {format(subtotal)}
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    size="lg"
                                    onClick={() => {
                                        toggleCart(false);
                                        router.visit('/checkout');
                                    }}
                                    className="flex-1 font-bold gap-2 text-xs shadow-md cursor-pointer"
                                >
                                    <span>{t('store.checkout')}</span>
                                    <ArrowIcon className="size-4" />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={clearCart}
                                    className="h-10 text-xs text-muted-foreground hover:text-destructive"
                                    title={t('store.clear_cart')}
                                >
                                    <Trash2 className="size-3.5" />
                                </Button>
                            </div>

                            <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
                                <ShieldCheck className="size-3.5 text-emerald-500" />
                                <span>{t('auth.escrow_guarantee')}</span>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
