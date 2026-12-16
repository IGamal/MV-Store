import React, { useState, useMemo, useEffect } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { useCart } from '@/hooks/use-cart';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { translateVariantKey, translateVariantValue } from '@/lib/labels';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    ShoppingBag,
    Trash2,
    Plus,
    Minus,
    Check,
    CheckCircle2,
    Truck,
    Zap,
    Clock,
    Tag,
    ShieldCheck,
    ArrowRight,
    ArrowLeft,
    MapPin,
    CreditCard,
    DollarSign,
    Lock,
    Store as StoreIcon,
    AlertCircle,
    Loader2,
    X,
    ChevronRight,
    ChevronLeft,
    Sparkles,
    Wallet,
    Package,
} from 'lucide-react';

interface SavedAddress {
    id: number;
    user_id: number;
    type: 'shipping' | 'billing';
    full_name: string;
    phone: string;
    country: string;
    city: string;
    district?: string | null;
    street_address: string;
    postal_code?: string | null;
    is_default: boolean;
}

interface SavedPaymentMethod {
    id: number;
    user_id: number;
    type: string;
    card_brand?: string | null;
    last_four?: string | null;
    holder_name: string;
    expiry_month?: number | null;
    expiry_year?: number | null;
    is_default: boolean;
}

interface ShippingOption {
    id: 'regular' | 'fast' | 'next_day';
    name: Record<string, string>;
    description: Record<string, string>;
    base_rate: number;
    free_threshold?: number | null;
}

interface AppliedCoupon {
    code: string;
    name?: Record<string, string>;
    discount_type: 'percentage' | 'fixed_amount';
    discount_value: number;
    discount_amount: number;
    max_discount_amount?: number | null;
    min_order_amount: number;
    message?: string;
}

interface StoreInfo {
    id: number;
    name: Record<string, string> | string;
    slug?: string;
    logo?: string | null;
}

interface ProductStoreEntry {
    id: number;
    store_id: number;
    store?: StoreInfo | null;
}

interface CheckoutProps {
    addresses?: SavedAddress[];
    paymentMethods?: SavedPaymentMethod[];
    shippingOptions?: ShippingOption[];
    productStores?: Record<number, ProductStoreEntry>;
    walletBalance?: number;
}

export default function CheckoutPage({
    addresses = [],
    paymentMethods = [],
    shippingOptions = [],
    productStores = {},
    walletBalance = 0,
}: CheckoutProps) {
    const { items, updateQuantity, removeItem, clearCart, subtotal } = useCart();
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();
    const page = usePage();
    const auth = (page.props as any).auth as {
        user?: {
            id: number;
            name: string;
            email: string;
        } | null;
    } | undefined;

    const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

    // --- 1. Address State ---
    const defaultAddress = addresses.find((a) => a.is_default) || addresses[0] || null;
    const [selectedAddressId, setSelectedAddressId] = useState<number | null>(
        defaultAddress ? defaultAddress.id : null
    );
    const [isAddingNewAddress, setIsAddingNewAddress] = useState(addresses.length === 0);

    // New Address Form State
    const [newAddress, setNewAddress] = useState({
        full_name: auth?.user?.name || '',
        phone: '',
        country: 'United States',
        city: '',
        district: '',
        street_address: '',
        postal_code: '',
    });

    const activeAddress = useMemo(() => {
        if (!isAddingNewAddress && selectedAddressId) {
            const found = addresses.find((a) => a.id === selectedAddressId);
            if (found) return found;
        }
        return {
            full_name: newAddress.full_name,
            phone: newAddress.phone,
            country: newAddress.country,
            city: newAddress.city,
            district: newAddress.district,
            street_address: newAddress.street_address,
            postal_code: newAddress.postal_code,
        };
    }, [isAddingNewAddress, selectedAddressId, addresses, newAddress]);

    // --- Store Packages Grouping ---
    const storePackages = useMemo(() => {
        const map = new Map<number, {
            storeId: number;
            storeName: Record<string, string> | string;
            storeSlug?: string;
            storeLogo?: string | null;
            items: {
                cartItem: any;
                itemKey: string;
                lineSubtotal: number;
            }[];
            subtotal: number;
        }>();

        items.forEach((item) => {
            const itemKey = item.cartKey || `${item.id}-${JSON.stringify(item.selectedOptions || {})}`;
            const lineSubtotal = Number(item.price) * item.quantity;

            const productStore = productStores ? productStores[item.id] : undefined;
            const storeObj = productStore?.store || item.store;
            const storeId = Number(storeObj?.id || productStore?.store_id || (item as any).storeId || 1);
            const storeName = storeObj?.name || item.storeName || `Store #${storeId}`;
            const storeSlug = storeObj?.slug || item.slug;
            const storeLogo = storeObj?.logo || null;

            if (!map.has(storeId)) {
                map.set(storeId, {
                    storeId,
                    storeName,
                    storeSlug,
                    storeLogo,
                    items: [],
                    subtotal: 0,
                });
            }

            const pkg = map.get(storeId)!;
            pkg.items.push({
                cartItem: item,
                itemKey,
                lineSubtotal,
            });
            pkg.subtotal += lineSubtotal;
        });

        return Array.from(map.values());
    }, [items, productStores]);

    // --- 2. Shipping Option State ---
    // Individual shipping speed per store: { [storeId]: 'regular' | 'fast' | 'next_day' }
    const [storeShippingTypes, setStoreShippingTypes] = useState<Record<number, 'regular' | 'fast' | 'next_day'>>({});

    const handleSelectStoreShipping = (storeId: number, type: 'regular' | 'fast' | 'next_day') => {
        setStoreShippingTypes((prev) => ({
            ...prev,
            [storeId]: type,
        }));
    };

    const getPackageShippingType = (storeId: number): 'regular' | 'fast' | 'next_day' => {
        return storeShippingTypes[storeId] || 'regular';
    };

    const isDomestic = useMemo(() => {
        const country = (activeAddress.country || '').toLowerCase().trim();
        return [
            'united states', 'usa', 'us', 'saudi arabia', 'sa', 'uae', 'egypt',
            'الولايات المتحدة', 'الولايات المتحدة الأمريكية', 'أمريكا',
            'السعودية', 'المملكة العربية السعودية',
            'الإمارات', 'الإمارات العربية المتحدة',
            'مصر', 'جمهورية مصر العربية',
        ].includes(country);
    }, [activeAddress.country]);

    const baseRate = isDomestic ? 10.0 : 20.0;

    const getPackageShippingFee = (pkgSubtotal: number, shipType: 'regular' | 'fast' | 'next_day') => {
        switch (shipType) {
            case 'fast':
                return baseRate + 15.0; // $25 domestic / $35 intl
            case 'next_day':
                return baseRate + 35.0; // $45 domestic / $55 intl
            case 'regular':
            default:
                // Free regular shipping over $150 per store package
                return pkgSubtotal >= 150.0 ? 0.0 : baseRate;
        }
    };

    // Dynamic Shipping Rate Calculation: Sum of all store package shipping fees
    const shippingFee = useMemo(() => {
        if (storePackages.length === 0) return 0;
        return storePackages.reduce((sum, pkg) => {
            const shipType = getPackageShippingType(pkg.storeId);
            return sum + getPackageShippingFee(pkg.subtotal, shipType);
        }, 0);
    }, [storePackages, storeShippingTypes, baseRate]);

    // --- 3. Coupon State & Real-Time Calculation ---
    const [couponInput, setCouponInput] = useState('');
    const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
    const [couponError, setCouponError] = useState<string | null>(null);
    const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);

    // Calculate real-time discount amount from subtotal
    const discountAmount = useMemo(() => {
        if (!appliedCoupon || subtotal <= 0) return 0;

        if (subtotal < appliedCoupon.min_order_amount) {
            return 0;
        }

        if (appliedCoupon.discount_type === 'percentage') {
            let discount = (subtotal * appliedCoupon.discount_value) / 100;
            if (appliedCoupon.max_discount_amount) {
                discount = Math.min(discount, appliedCoupon.max_discount_amount);
            }
            return Math.round(discount * 100) / 100;
        }

        return Math.min(subtotal, appliedCoupon.discount_value);
    }, [appliedCoupon, subtotal]);

    // Apply Coupon via backend validator
    const handleApplyCoupon = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        const code = couponInput.trim();
        if (!code) return;

        setIsApplyingCoupon(true);
        setCouponError(null);

        try {
            const res = await fetch('/checkout/validate-coupon', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN':
                        (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content || '',
                },
                body: JSON.stringify({
                    code,
                    subtotal,
                    store_ids: storePackages.map((p) => p.storeId),
                    store_subtotals: Object.fromEntries(storePackages.map((p) => [p.storeId, p.subtotal])),
                }),
            });

            const data = await res.json();

            if (res.ok && data.valid) {
                setAppliedCoupon(data);
                setCouponInput('');
                setCouponError(null);
            } else {
                setCouponError(data.message || 'Invalid or expired coupon code.');
            }
        } catch {
            setCouponError('Network error verifying coupon code. Please try again.');
        } finally {
            setIsApplyingCoupon(false);
        }
    };

    const handleRemoveCoupon = () => {
        setAppliedCoupon(null);
        setCouponError(null);
    };

    // --- 4. Wallet & Grand Totals ---
    const [useWalletBalance, setUseWalletBalance] = useState(false);
    const taxableAmount = Math.max(0, subtotal - discountAmount);
    const estimatedTax = subtotal > 0 ? Math.round(taxableAmount * 0.05 * 100) / 100 : 0;
    const totalBeforeWallet = Math.max(0, taxableAmount + shippingFee + estimatedTax);
    const appliedWalletAmount = useWalletBalance && walletBalance > 0
        ? Math.min(walletBalance, totalBeforeWallet)
        : 0;
    const grandTotal = Math.max(0, totalBeforeWallet - appliedWalletAmount);

    // --- 5. Payment Method State ---
    const [paymentMethod, setPaymentMethod] = useState<'cash_on_delivery' | 'credit_card' | 'apple_pay'>(
        'cash_on_delivery'
    );
    const [orderNotes, setOrderNotes] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);

    // --- 6. Submit Order ---
    const handlePlaceOrder = (e: React.FormEvent) => {
        e.preventDefault();
        if (items.length === 0) return;

        // If guest is not logged in, preserve cart and redirect to login
        if (!auth?.user) {
            router.visit('/login?redirect=/checkout');
            return;
        }

        // Validation for address
        if (
            !activeAddress.full_name ||
            !activeAddress.phone ||
            !activeAddress.street_address ||
            !activeAddress.city ||
            !activeAddress.country
        ) {
            setSubmitError('Please complete all required shipping address fields.');
            window.scrollTo({ top: 300, behavior: 'smooth' });
            return;
        }

        setIsSubmitting(true);
        setSubmitError(null);

        router.post(
            '/checkout',
            {
                items: items.map((i) => ({
                    id: i.id,
                    quantity: i.quantity,
                    price: i.price,
                    selected_options: i.selectedOptions || null,
                })),
                shipping_type: storePackages.length === 1 ? getPackageShippingType(storePackages[0].storeId) : 'regular',
                store_shipping: storeShippingTypes,
                shipping_address: {
                    full_name: activeAddress.full_name,
                    phone: activeAddress.phone,
                    country: activeAddress.country,
                    city: activeAddress.city,
                    district: activeAddress.district || '',
                    street_address: activeAddress.street_address,
                    postal_code: activeAddress.postal_code || '',
                },
                coupon_code: appliedCoupon?.code || null,
                use_wallet_balance: useWalletBalance,
                payment_method: grandTotal === 0 && useWalletBalance ? 'wallet' : paymentMethod,
                notes: orderNotes || null,
            },
            {
                onSuccess: (page: any) => {
                    // Only clear cart when order was genuinely created and redirected to order details or index
                    if (page?.url?.includes('/orders')) {
                        clearCart();
                    } else if (page?.props?.flash?.error) {
                        setSubmitError(page.props.flash.error);
                    }
                },
                onError: (errors) => {
                    const firstMsg = Object.values(errors)[0] as string;
                    setSubmitError(firstMsg || 'Failed to place order. Please review your details.');
                },
                onFinish: () => {
                    setIsSubmitting(false);
                },
            }
        );
    };

    return (
        <StorefrontLayout>
            <Head title={`${t('checkout.title', 'Secure Checkout')} | MV-Store`} />

            {/* Breadcrumb Navigation */}
            <nav className="bg-muted/30 border-b border-border/60 py-3 text-xs">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center gap-2 text-muted-foreground">
                    <Link href="/" className="hover:text-foreground transition-colors font-medium">
                        {t('nav.home', 'Home')}
                    </Link>
                    <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                    <span className="text-foreground font-semibold">
                        {t('checkout.title', 'Checkout')}
                    </span>
                </div>
            </nav>

            <main className="flex-1 py-8 sm:py-12 bg-background">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="flex items-center justify-between pb-6 border-b border-border/70 mb-8">
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-3">
                                <Lock className="size-6 text-primary shrink-0" />
                                <span>{t('checkout.title', 'Secure Checkout')}</span>
                            </h1>
                            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                                {isRtl
                                    ? 'أكمل طلبك متعدد المتاجر مع حماية مالية كاملة للمشتري عبر الضمان.'
                                    : 'Complete your multi-vendor order with full buyer escrow protection.'}
                            </p>
                        </div>

                        <div className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
                            <ShieldCheck className="size-4" />
                            <span>{isRtl ? 'ضمان مالي مشفّر 256-Bit SSL' : '256-Bit SSL Encrypted Escrow'}</span>
                        </div>
                    </div>

                    {submitError && (
                        <div className="mb-6 p-4 rounded-2xl bg-destructive/10 border border-destructive/30 text-destructive text-xs font-semibold flex items-center gap-2.5">
                            <AlertCircle className="size-4.5 shrink-0" />
                            <span>{submitError}</span>
                        </div>
                    )}

                    {/* Guest Checkout Notice */}
                    {!auth?.user && items.length > 0 && (
                        <div className="mb-8 p-4.5 rounded-3xl bg-primary/10 border border-primary/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs shadow-xs">
                            <div className="flex items-center gap-3">
                                <div className="size-10 rounded-2xl bg-primary/20 text-primary flex items-center justify-center shrink-0">
                                    <ShieldCheck className="size-5" />
                                </div>
                                <div>
                                    <p className="font-extrabold text-sm text-foreground">
                                        {t('checkout.guest_banner_title', 'Checkout as Guest or Sign In')}
                                    </p>
                                    <p className="text-muted-foreground text-xs mt-0.5">
                                        {t('checkout.guest_banner_sub', 'Please sign in or create an account to finalize your order. Your cart items will remain saved in your browser.')}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                <Button asChild size="sm" variant="outline" className="rounded-full text-xs font-bold bg-card">
                                    <Link href="/login?redirect=/checkout">
                                        <span>{t('nav.signin', 'Sign In')}</span>
                                    </Link>
                                </Button>
                                <Button asChild size="sm" className="rounded-full text-xs font-bold shadow-xs">
                                    <Link href="/register?redirect=/checkout">
                                        <span>{t('nav.signup', 'Create Account')}</span>
                                    </Link>
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* Empty Cart View */}
                    {items.length === 0 ? (
                        <div className="rounded-3xl border border-border/70 bg-card p-12 text-center max-w-md mx-auto my-12 shadow-xs">
                            <div className="size-16 rounded-full bg-muted/80 flex items-center justify-center text-muted-foreground mx-auto mb-4">
                                <ShoppingBag className="size-8 stroke-[1.5]" />
                            </div>
                            <h2 className="font-bold text-lg text-foreground mb-1">
                                {t('checkout.empty_cart', 'Your cart is empty')}
                            </h2>
                            <p className="text-xs text-muted-foreground mb-6">
                                {t(
                                    'checkout.empty_cart_sub',
                                    'Add items to your cart before proceeding to checkout.'
                                )}
                            </p>
                            <Button asChild size="lg" className="rounded-full font-bold text-xs">
                                <Link href="/">
                                    <span>{t('checkout.continue_shopping', 'Start Shopping')}</span>
                                    <ArrowIcon className="size-4 ms-2" />
                                </Link>
                            </Button>
                        </div>
                    ) : (
                        <form onSubmit={handlePlaceOrder}>
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                                {/* LEFT COLUMN (8 cols): Products, Address, Shipping, Payment */}
                                <div className="lg:col-span-7 xl:col-span-8 space-y-8">
                                    {/* SECTION 1: Products Added to Cart (Grouped by Store Package) */}
                                    <div className="rounded-3xl border border-border/70 bg-card p-5 sm:p-6 shadow-xs">
                                        <div className="flex items-center justify-between pb-4 border-b border-border/60 mb-4">
                                            <div className="flex items-center gap-2">
                                                <ShoppingBag className="size-5 text-primary" />
                                                <h2 className="font-bold text-base text-foreground">
                                                    {storePackages.length > 1
                                                        ? t('checkout.store_packages', '1. Store Packages & Items')
                                                        : t('checkout.cart_items', '1. Cart Items & Quantities')}
                                                </h2>
                                            </div>
                                            <span className="text-xs font-semibold text-muted-foreground">
                                                {items.length} {items.length === 1 ? (isRtl ? 'منتج' : 'item') : (isRtl ? 'منتجات' : 'items')}
                                                {storePackages.length > 1 && ` • ${storePackages.length} ${isRtl ? 'طرود متاجر' : 'Store Packages'}`}
                                            </span>
                                        </div>

                                        {storePackages.length > 1 && (
                                            <div className="mb-5 p-3.5 rounded-2xl bg-primary/5 border border-primary/20 text-xs text-muted-foreground flex items-center gap-2.5">
                                                <Package className="size-4 text-primary shrink-0" />
                                                <span>
                                                    {isRtl ? (
                                                        <>سلتك تحتوي على منتجات من <strong>{storePackages.length} متاجر تجار مستقلة</strong>. سيتم تغليف وشحن منتجات كل متجر بشكل منفصل.</>
                                                    ) : (
                                                        <>Your cart contains items from <strong>{storePackages.length} independent merchant stores</strong>. Items will be packaged and dispatched separately.</>
                                                    )}
                                                </span>
                                            </div>
                                        )}

                                        {/* Store Packages List with Real-Time Subtotals */}
                                        <div className="space-y-5">
                                            {storePackages.map((pkg, pkgIndex) => (
                                                <div
                                                    key={pkg.storeId}
                                                    className={`rounded-2xl border transition-all ${
                                                        storePackages.length > 1
                                                            ? 'border-border/80 bg-muted/20 p-4 sm:p-5'
                                                            : 'border-transparent p-0'
                                                    }`}
                                                >
                                                    {storePackages.length > 1 && (
                                                        <div className="flex items-center justify-between pb-3 border-b border-border/60 mb-3">
                                                            <div className="flex items-center gap-2">
                                                                <div className="size-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                                                                    <StoreIcon className="size-4" />
                                                                </div>
                                                                <div className="min-w-0">
                                                                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                                                                        {isRtl ? `طرد ${pkgIndex + 1} من ${storePackages.length}` : `Package ${pkgIndex + 1} of ${storePackages.length}`}
                                                                    </span>
                                                                    <span className="font-extrabold text-xs sm:text-sm text-foreground truncate block">
                                                                        {resolveBilingual(pkg.storeName, isRtl ? 'متجر' : 'Store')}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                            <div className="text-end shrink-0">
                                                                <span className="text-[10px] text-muted-foreground block">
                                                                    {pkg.items.length} {pkg.items.length === 1 ? (isRtl ? 'منتج' : 'product') : (isRtl ? 'منتجات' : 'products')}
                                                                </span>
                                                                <span className="text-xs font-black text-foreground">
                                                                    {format(pkg.subtotal)}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    )}

                                                    <div className="divide-y divide-border/60">
                                                        {pkg.items.map(({ cartItem: item, itemKey, lineSubtotal }) => (
                                                            <div
                                                                key={itemKey}
                                                                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 first:pt-1 last:pb-1"
                                                            >
                                                                {/* Thumbnail & Title */}
                                                                <div className="flex items-start gap-3.5 flex-1 min-w-0">
                                                                    <div className="size-16 sm:size-20 rounded-2xl bg-muted/60 border border-border/60 overflow-hidden shrink-0 flex items-center justify-center">
                                                                        {item.image ? (
                                                                            <img
                                                                                src={item.image}
                                                                                alt={resolveBilingual(item.name, 'Product')}
                                                                                className="w-full h-full object-cover"
                                                                            />
                                                                        ) : (
                                                                            <ShoppingBag className="size-6 text-muted-foreground/40" />
                                                                        )}
                                                                    </div>

                                                                    <div className="min-w-0 flex-1">
                                                                        <h3 className="font-bold text-xs sm:text-sm text-foreground hover:text-primary transition-colors truncate">
                                                                            {item.slug ? (
                                                                                <Link href={`/products/${item.slug}`}>
                                                                                    {resolveBilingual(item.name, 'Product')}
                                                                                </Link>
                                                                            ) : (
                                                                                resolveBilingual(item.name, 'Product')
                                                                            )}
                                                                        </h3>

                                                                        {/* Store Badge when single package */}
                                                                        {storePackages.length === 1 && item.storeName && (
                                                                            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary mt-0.5 truncate">
                                                                                <StoreIcon className="size-3 shrink-0" />
                                                                                <span>{resolveBilingual(item.storeName)}</span>
                                                                            </div>
                                                                        )}

                                                                        {/* Selected Variants */}
                                                                        {item.selectedOptions && Object.keys(item.selectedOptions).length > 0 && (
                                                                            <div className="flex flex-wrap gap-1 mt-1.5">
                                                                                {Object.entries(item.selectedOptions).map(([k, v]) => (
                                                                                    <span
                                                                                        key={k}
                                                                                        className="text-[10px] px-2 py-0.5 rounded-md bg-muted/80 text-muted-foreground font-medium"
                                                                                    >
                                                                                        {translateVariantKey(k, isRtl)}: {translateVariantValue(String(v ?? ''), isRtl)}
                                                                                    </span>
                                                                                ))}
                                                                            </div>
                                                                        )}

                                                                        <div className="text-xs text-muted-foreground mt-1.5 font-medium sm:hidden">
                                                                            {isRtl ? 'الوحدة:' : 'Unit:'} {format(item.price)}
                                                                        </div>
                                                                    </div>
                                                                </div>

                                                                {/* Quantity Stepper & Real-time Subtotal */}
                                                                <div className="flex items-center justify-between sm:justify-end gap-5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/40">
                                                                    {/* Quantity Controls */}
                                                                    <div className="inline-flex items-center gap-1 bg-muted/70 border border-border/80 rounded-xl p-0.5 text-xs shadow-2xs">
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => updateQuantity(itemKey, item.quantity - 1)}
                                                                            className="size-7 flex items-center justify-center rounded-lg hover:bg-card text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                                                                            title={isRtl ? 'تقليل الكمية' : 'Decrease quantity'}
                                                                        >
                                                                            <Minus className="size-3" />
                                                                        </button>
                                                                        <span className="font-extrabold px-2 min-w-6 text-center text-xs text-foreground">
                                                                            {item.quantity}
                                                                        </span>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => updateQuantity(itemKey, item.quantity + 1)}
                                                                            className="size-7 flex items-center justify-center rounded-lg hover:bg-card text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                                                                            title={isRtl ? 'زيادة الكمية' : 'Increase quantity'}
                                                                        >
                                                                            <Plus className="size-3" />
                                                                        </button>
                                                                    </div>

                                                                    {/* Real-time Subtotal for this product */}
                                                                    <div className="text-end min-w-20">
                                                                        <div className="font-black text-sm sm:text-base text-foreground">
                                                                            {format(lineSubtotal)}
                                                                        </div>
                                                                        <div className="text-[10px] text-muted-foreground hidden sm:block">
                                                                            ({format(item.price)} {isRtl ? 'للحبة' : 'ea'})
                                                                        </div>
                                                                    </div>

                                                                    {/* Delete Item Button */}
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => removeItem(itemKey)}
                                                                        className="size-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                                                                        title={isRtl ? 'حذف المنتج' : 'Remove item'}
                                                                    >
                                                                        <Trash2 className="size-4" />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* SECTION 2: Shipping Address (Saved Addresses + Live Cost Update) */}
                                    <div className="rounded-3xl border border-border/70 bg-card p-5 sm:p-6 shadow-xs">
                                        <div className="flex items-center justify-between pb-4 border-b border-border/60 mb-4">
                                            <div className="flex items-center gap-2">
                                                <MapPin className="size-5 text-primary" />
                                                <h2 className="font-bold text-base text-foreground">
                                                    {t('checkout.shipping_address', '2. Shipping Address')}
                                                </h2>
                                            </div>

                                            {addresses.length > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={() => setIsAddingNewAddress(!isAddingNewAddress)}
                                                    className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                                                >
                                                    {isAddingNewAddress
                                                        ? t('checkout.saved_addresses', 'Use Saved Address')
                                                        : t('checkout.add_new_address', '+ Add New Address')}
                                                </button>
                                            )}
                                        </div>

                                        {/* Saved Addresses Cards */}
                                        {!isAddingNewAddress && addresses.length > 0 ? (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                                                {addresses.map((addr) => {
                                                    const isSelected = selectedAddressId === addr.id;
                                                    return (
                                                        <div
                                                            key={addr.id}
                                                            onClick={() => setSelectedAddressId(addr.id)}
                                                            className={`p-4 rounded-2xl border-2 transition-all cursor-pointer relative flex flex-col justify-between ${
                                                                isSelected
                                                                    ? 'border-primary bg-primary/5 shadow-xs'
                                                                    : 'border-border/70 hover:border-border bg-card'
                                                            }`}
                                                        >
                                                            <div className="flex items-start justify-between mb-2">
                                                                <div className="flex items-center gap-2">
                                                                    <div
                                                                        className={`size-4 rounded-full border flex items-center justify-center ${
                                                                            isSelected
                                                                                ? 'border-primary bg-primary text-primary-foreground'
                                                                                : 'border-muted-foreground'
                                                                        }`}
                                                                    >
                                                                        {isSelected && <div className="size-1.5 rounded-full bg-white" />}
                                                                    </div>
                                                                    <span className="font-bold text-xs text-foreground">
                                                                        {addr.full_name}
                                                                    </span>
                                                                </div>

                                                                {addr.is_default && (
                                                                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-bold">
                                                                        {isRtl ? 'افتراضي' : 'Default'}
                                                                    </span>
                                                                )}
                                                            </div>

                                                            <div className="text-xs text-muted-foreground space-y-0.5 ps-6">
                                                                <p className="line-clamp-2">{addr.street_address}</p>
                                                                <p>
                                                                    {addr.city}, {addr.country} {addr.postal_code || ''}
                                                                </p>
                                                                <p className="text-[11px] pt-1" dir="ltr">{addr.phone}</p>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            /* Inline / New Address Form */
                                            <div className="space-y-4 pt-1">
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                    <div>
                                                        <Label className="text-xs font-semibold mb-1.5 block">
                                                            {t('checkout.full_name', isRtl ? 'الاسم الكامل *' : 'Full Name *')}
                                                        </Label>
                                                        <Input
                                                            type="text"
                                                            required
                                                            value={newAddress.full_name}
                                                            onChange={(e) =>
                                                                setNewAddress({ ...newAddress, full_name: e.target.value })
                                                            }
                                                            placeholder={isRtl ? 'الاسم الكامل' : 'John Doe'}
                                                            className="h-10 text-xs rounded-xl bg-muted/40"
                                                        />
                                                    </div>
                                                    <div>
                                                        <Label className="text-xs font-semibold mb-1.5 block">
                                                            {t('checkout.phone', isRtl ? 'رقم الهاتف *' : 'Phone Number *')}
                                                        </Label>
                                                        <Input
                                                            type="tel"
                                                            required
                                                            value={newAddress.phone}
                                                            onChange={(e) =>
                                                                setNewAddress({ ...newAddress, phone: e.target.value })
                                                            }
                                                            placeholder="+1 555-0199"
                                                            className="h-10 text-xs rounded-xl bg-muted/40"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                                    <div>
                                                        <Label className="text-xs font-semibold mb-1.5 block">
                                                            {t('checkout.country', isRtl ? 'الدولة *' : 'Country *')}
                                                        </Label>
                                                        <select
                                                            value={newAddress.country}
                                                            onChange={(e) =>
                                                                setNewAddress({ ...newAddress, country: e.target.value })
                                                            }
                                                            className="w-full h-10 px-3 rounded-xl border border-border/80 bg-muted/40 text-foreground text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                                                        >
                                                            <option value="United States">{isRtl ? 'الولايات المتحدة' : 'United States (Domestic)'}</option>
                                                            <option value="Saudi Arabia">{isRtl ? 'المملكة العربية السعودية (KSA)' : 'Saudi Arabia (KSA)'}</option>
                                                            <option value="United Arab Emirates">{isRtl ? 'الإمارات العربية المتحدة (UAE)' : 'United Arab Emirates (UAE)'}</option>
                                                            <option value="Egypt">{isRtl ? 'مصر' : 'Egypt'}</option>
                                                            <option value="United Kingdom">{isRtl ? 'المملكة المتحدة' : 'United Kingdom'}</option>
                                                            <option value="Canada">{isRtl ? 'كندا' : 'Canada'}</option>
                                                            <option value="Germany">{isRtl ? 'ألمانيا' : 'Germany'}</option>
                                                            <option value="Other">{isRtl ? 'دولة أخرى / دولي' : 'Other / International'}</option>
                                                        </select>
                                                    </div>
                                                    <div>
                                                        <Label className="text-xs font-semibold mb-1.5 block">
                                                            {t('checkout.city', isRtl ? 'المدينة *' : 'City *')}
                                                        </Label>
                                                        <Input
                                                            type="text"
                                                            required
                                                            value={newAddress.city}
                                                            onChange={(e) =>
                                                                setNewAddress({ ...newAddress, city: e.target.value })
                                                            }
                                                            placeholder={isRtl ? 'الرياض / القاهرة / نيويورك' : 'New York / Riyadh'}
                                                            className="h-10 text-xs rounded-xl bg-muted/40"
                                                        />
                                                    </div>
                                                    <div>
                                                        <Label className="text-xs font-semibold mb-1.5 block">
                                                            {t('checkout.postal_code', isRtl ? 'الرمز البريدي' : 'Postal Code')}
                                                        </Label>
                                                        <Input
                                                            type="text"
                                                            value={newAddress.postal_code}
                                                            onChange={(e) =>
                                                                setNewAddress({ ...newAddress, postal_code: e.target.value })
                                                            }
                                                            placeholder="10001"
                                                            className="h-10 text-xs rounded-xl bg-muted/40"
                                                        />
                                                    </div>
                                                </div>

                                                <div>
                                                    <Label className="text-xs font-semibold mb-1.5 block">
                                                        {t('checkout.street_address', isRtl ? 'عنوان الشارع بالتفصيل *' : 'Street Address *')}
                                                    </Label>
                                                    <Input
                                                        type="text"
                                                        required
                                                        value={newAddress.street_address}
                                                        onChange={(e) =>
                                                            setNewAddress({ ...newAddress, street_address: e.target.value })
                                                        }
                                                        placeholder={isRtl ? 'رقم المبنى، اسم الشارع، الشقة' : 'Building 42, Main St, Suite 5'}
                                                        className="h-10 text-xs rounded-xl bg-muted/40"
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* SECTION 3: Shipping Types (Per-Store Package Selection) */}
                                    <div className="rounded-3xl border border-border/70 bg-card p-5 sm:p-6 shadow-xs">
                                        <div className="flex items-center gap-2 pb-4 border-b border-border/60 mb-4">
                                            <Truck className="size-5 text-primary" />
                                            <div>
                                                <h2 className="font-bold text-base text-foreground">
                                                    {storePackages.length > 1
                                                        ? t('checkout.shipping_packages', isRtl ? '3. اختر طريقة الشحن لكل متجر' : '3. Choose Shipping Method for Each Store')
                                                        : t('checkout.shipping_method', isRtl ? '3. اختر طريقة الشحن' : '3. Choose Shipping Method')}
                                                </h2>
                                                <p className="text-[11px] text-muted-foreground">
                                                    {storePackages.length > 1
                                                        ? (isRtl ? 'يشحن كل تاجر بشكل مستقل. اختر سرعة الشحن المفضلة لكل طرد أدناه.' : 'Each merchant dispatches independently. Choose your preferred shipping speed for each store package below.')
                                                        : (isRtl ? 'التحديد يحدّث إجمالي الطلب مباشرة وفي الوقت الفعلي.' : 'Selection immediately updates the order total in real time.')}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="space-y-6">
                                            {storePackages.map((pkg, idx) => {
                                                const currentType = getPackageShippingType(pkg.storeId);
                                                const regularCost = getPackageShippingFee(pkg.subtotal, 'regular');
                                                const fastCost = getPackageShippingFee(pkg.subtotal, 'fast');
                                                const nextDayCost = getPackageShippingFee(pkg.subtotal, 'next_day');

                                                return (
                                                    <div
                                                        key={pkg.storeId}
                                                        className={storePackages.length > 1 ? 'p-4 sm:p-5 rounded-2xl border border-border/80 bg-muted/20' : ''}
                                                    >
                                                        {storePackages.length > 1 && (
                                                            <div className="flex items-center justify-between pb-3 mb-3 border-b border-border/60">
                                                                <div className="flex items-center gap-2">
                                                                    <div className="size-6 rounded-md bg-primary/10 text-primary flex items-center justify-center text-xs">
                                                                        <StoreIcon className="size-3.5" />
                                                                    </div>
                                                                    <span className="font-extrabold text-xs sm:text-sm text-foreground">
                                                                        {isRtl ? `طرد ${idx + 1}:` : `Package ${idx + 1}:`} {resolveBilingual(pkg.storeName, isRtl ? 'متجر' : 'Store')}
                                                                    </span>
                                                                </div>
                                                                <span className="text-[11px] font-bold text-muted-foreground">
                                                                    {pkg.items.length} {pkg.items.length === 1 ? (isRtl ? 'منتج' : 'item') : (isRtl ? 'منتجات' : 'items')} • {isRtl ? 'المجموع الفرعي:' : 'Subtotal:'} {format(pkg.subtotal)}
                                                                </span>
                                                            </div>
                                                        )}

                                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                                                            {/* Type 1: Regular Shipping */}
                                                            <div
                                                                onClick={() => handleSelectStoreShipping(pkg.storeId, 'regular')}
                                                                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer relative flex flex-col justify-between ${
                                                                    currentType === 'regular'
                                                                        ? 'border-primary bg-primary/5 shadow-xs'
                                                                        : 'border-border/70 hover:border-border bg-card'
                                                                }`}
                                                            >
                                                                <div className="flex items-start justify-between mb-3">
                                                                    <div className="size-9 rounded-xl bg-muted/80 flex items-center justify-center text-primary">
                                                                        <Truck className="size-4.5" />
                                                                    </div>
                                                                    <div
                                                                        className={`size-4 rounded-full border flex items-center justify-center ${
                                                                            currentType === 'regular'
                                                                                ? 'border-primary bg-primary text-primary-foreground'
                                                                                : 'border-muted-foreground'
                                                                        }`}
                                                                    >
                                                                        {currentType === 'regular' && (
                                                                            <div className="size-1.5 rounded-full bg-white" />
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                <div>
                                                                    <h3 className="font-bold text-xs text-foreground mb-1">
                                                                        {t('checkout.regular_shipping', isRtl ? 'الشحن العادي' : 'Regular Shipping')}
                                                                    </h3>
                                                                    <p className="text-[11px] text-muted-foreground mb-3 leading-relaxed">
                                                                        {isRtl ? 'توصيل بري قياسي (3 - 5 أيام عمل).' : 'Standard ground delivery (3 - 5 business days).'}
                                                                    </p>
                                                                </div>

                                                                <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs">
                                                                    <span className="text-muted-foreground">{isRtl ? 'السعر:' : 'Rate:'}</span>
                                                                    <span className="font-extrabold text-foreground">
                                                                        {regularCost === 0 ? (
                                                                            <span className="text-emerald-600 font-bold">{isRtl ? 'مجاناً' : 'FREE'}</span>
                                                                        ) : (
                                                                            format(regularCost)
                                                                        )}
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            {/* Type 2: Fast Express Shipping */}
                                                            <div
                                                                onClick={() => handleSelectStoreShipping(pkg.storeId, 'fast')}
                                                                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer relative flex flex-col justify-between ${
                                                                    currentType === 'fast'
                                                                        ? 'border-primary bg-primary/5 shadow-xs'
                                                                        : 'border-border/70 hover:border-border bg-card'
                                                                }`}
                                                            >
                                                                <div className="flex items-start justify-between mb-3">
                                                                    <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                                                                        <Zap className="size-4.5" />
                                                                    </div>
                                                                    <div
                                                                        className={`size-4 rounded-full border flex items-center justify-center ${
                                                                            currentType === 'fast'
                                                                                ? 'border-primary bg-primary text-primary-foreground'
                                                                                : 'border-muted-foreground'
                                                                        }`}
                                                                    >
                                                                        {currentType === 'fast' && (
                                                                            <div className="size-1.5 rounded-full bg-white" />
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                <div>
                                                                    <h3 className="font-bold text-xs text-foreground mb-1 flex items-center gap-1.5">
                                                                        <span>{t('checkout.fast_shipping', isRtl ? 'الشحن السريع' : 'Fast Shipping')}</span>
                                                                        <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-primary/10 text-primary font-bold">
                                                                            {isRtl ? 'الأكثر طلباً' : 'Popular'}
                                                                        </span>
                                                                    </h3>
                                                                    <p className="text-[11px] text-muted-foreground mb-3 leading-relaxed">
                                                                        {isRtl ? 'توصيل سريع بالبريد السريع (1 - 2 يوم عمل).' : 'Expedited courier delivery (1 - 2 business days).'}
                                                                    </p>
                                                                </div>

                                                                <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs">
                                                                    <span className="text-muted-foreground">{isRtl ? 'السعر:' : 'Rate:'}</span>
                                                                    <span className="font-extrabold text-foreground">{format(fastCost)}</span>
                                                                </div>
                                                            </div>

                                                            {/* Type 3: Next Day Delivery */}
                                                            <div
                                                                onClick={() => handleSelectStoreShipping(pkg.storeId, 'next_day')}
                                                                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer relative flex flex-col justify-between ${
                                                                    currentType === 'next_day'
                                                                        ? 'border-primary bg-primary/5 shadow-xs'
                                                                        : 'border-border/70 hover:border-border bg-card'
                                                                }`}
                                                            >
                                                                <div className="flex items-start justify-between mb-3">
                                                                    <div className="size-9 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600">
                                                                        <Clock className="size-4.5" />
                                                                    </div>
                                                                    <div
                                                                        className={`size-4 rounded-full border flex items-center justify-center ${
                                                                            currentType === 'next_day'
                                                                                ? 'border-primary bg-primary text-primary-foreground'
                                                                                : 'border-muted-foreground'
                                                                        }`}
                                                                    >
                                                                        {currentType === 'next_day' && (
                                                                            <div className="size-1.5 rounded-full bg-white" />
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                <div>
                                                                    <h3 className="font-bold text-xs text-foreground mb-1">
                                                                        {t('checkout.next_day_shipping', isRtl ? 'التوصيل في اليوم التالي' : 'Next Day Delivery')}
                                                                    </h3>
                                                                    <p className="text-[11px] text-muted-foreground mb-3 leading-relaxed">
                                                                        {isRtl ? 'توصيل مضمون في يوم العمل التالي.' : 'Guaranteed next business day overnight delivery.'}
                                                                    </p>
                                                                </div>

                                                                <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs">
                                                                    <span className="text-muted-foreground">{isRtl ? 'السعر:' : 'Rate:'}</span>
                                                                    <span className="font-extrabold text-foreground">{format(nextDayCost)}</span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* SECTION 4: Payment Method */}
                                    <div className="rounded-3xl border border-border/70 bg-card p-5 sm:p-6 shadow-xs">
                                        <div className="flex items-center gap-2 pb-4 border-b border-border/60 mb-4">
                                            <CreditCard className="size-5 text-primary" />
                                            <h2 className="font-bold text-base text-foreground">
                                                {t('checkout.payment_method', '4. Payment Method')}
                                            </h2>
                                        </div>

                                        {/* Wallet / Refund Balance Option */}
                                        {walletBalance > 0 && (
                                            <div className={`p-4 rounded-2xl border-2 transition-all mb-4 ${
                                                useWalletBalance
                                                    ? 'border-emerald-500 bg-emerald-500/10 shadow-xs'
                                                    : 'border-border/70 bg-card hover:border-emerald-500/50'
                                            }`}>
                                                <label className="flex items-center justify-between cursor-pointer gap-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className="size-9 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                                            <Wallet className="size-5" />
                                                        </div>
                                                        <div>
                                                            <div className="font-bold text-xs text-foreground flex items-center gap-2 flex-wrap">
                                                                <span>{isRtl ? 'استخدام رصيد محفظة الحساب' : 'Use Account Wallet Balance'}</span>
                                                                <span className="bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full text-[10px] font-bold">
                                                                    {format(walletBalance)} {isRtl ? 'متاح' : 'Available'}
                                                                </span>
                                                            </div>
                                                            <div className="text-[10px] text-muted-foreground mt-0.5">
                                                                {isRtl ? 'استخدم أموال الاسترداد ورصيد المتجر لدفع قيمة هذا الطلب.' : 'Apply refund money and store credit to pay for this order.'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <input
                                                        type="checkbox"
                                                        checked={useWalletBalance}
                                                        onChange={(e) => setUseWalletBalance(e.target.checked)}
                                                        className="size-5 rounded border-input text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                                                    />
                                                </label>
                                            </div>
                                        )}

                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                            <div
                                                onClick={() => setPaymentMethod('cash_on_delivery')}
                                                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center gap-3 ${
                                                    paymentMethod === 'cash_on_delivery'
                                                        ? 'border-primary bg-primary/5 shadow-xs'
                                                        : 'border-border/70 bg-card'
                                                }`}
                                            >
                                                <DollarSign className="size-5 text-emerald-600 shrink-0" />
                                                <div className="min-w-0">
                                                    <div className="font-bold text-xs text-foreground">
                                                        {t('checkout.cash_on_delivery', isRtl ? 'الدفع عند الاستلام' : 'Cash on Delivery')}
                                                    </div>
                                                    <div className="text-[10px] text-muted-foreground">
                                                        {isRtl ? 'الدفع عند الاستلام والمعاينة' : 'Pay upon inspection'}
                                                    </div>
                                                </div>
                                            </div>

                                            <div
                                                onClick={() => setPaymentMethod('credit_card')}
                                                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center gap-3 ${
                                                    paymentMethod === 'credit_card'
                                                        ? 'border-primary bg-primary/5 shadow-xs'
                                                        : 'border-border/70 bg-card'
                                                }`}
                                            >
                                                <CreditCard className="size-5 text-primary shrink-0" />
                                                <div className="min-w-0">
                                                    <div className="font-bold text-xs text-foreground">
                                                        {t('checkout.credit_card', isRtl ? 'بطاقة الائتمان / الخصم' : 'Credit / Debit Card')}
                                                    </div>
                                                    <div className="text-[10px] text-muted-foreground">
                                                        {isRtl ? 'فيزا، ماستركارد، مدى' : 'Visa, MC, Mada'}
                                                    </div>
                                                </div>
                                            </div>

                                            <div
                                                onClick={() => setPaymentMethod('apple_pay')}
                                                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center gap-3 ${
                                                    paymentMethod === 'apple_pay'
                                                        ? 'border-primary bg-primary/5 shadow-xs'
                                                        : 'border-border/70 bg-card'
                                                }`}
                                            >
                                                <Zap className="size-5 text-amber-500 shrink-0" />
                                                <div className="min-w-0">
                                                    <div className="font-bold text-xs text-foreground">
                                                        {isRtl ? 'أبل باي / المحفظة' : 'Apple Pay / Wallet'}
                                                    </div>
                                                    <div className="text-[10px] text-muted-foreground">
                                                        {isRtl ? 'دفع فوري بنقرة واحدة' : 'Instant 1-Click'}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {(paymentMethod === 'credit_card' || paymentMethod === 'apple_pay') && (
                                            <div className="mt-3 p-3.5 rounded-2xl bg-primary/5 border border-primary/20 text-xs text-muted-foreground flex items-center gap-2.5">
                                                <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                                <div className="text-[11px] leading-relaxed">
                                                    <span className="font-bold text-foreground">
                                                        {isRtl ? 'دفع آمن ومشفّر عبر Stripe' : 'Secure 256-Bit Stripe Checkout'}:
                                                    </span>{' '}
                                                    {isRtl
                                                        ? 'عند تأكيد الطلب، سيتم تحويلك إلى صفحة Stripe الآمنة لإتمام الدفع بواسطة Visa أو Mastercard أو Apple Pay.'
                                                        : 'Upon placing order, you will be seamlessly redirected to Stripe’s secure hosted checkout page to complete payment.'}
                                                </div>
                                            </div>
                                        )}

                                        <div className="mt-4">
                                            <Label className="text-xs font-semibold mb-1.5 block">
                                                {t('checkout.order_notes', isRtl ? 'ملاحظات الطلب / تعليمات التوصيل' : 'Order Notes / Delivery Instructions')}
                                            </Label>
                                            <Input
                                                type="text"
                                                value={orderNotes}
                                                onChange={(e) => setOrderNotes(e.target.value)}
                                                placeholder={isRtl ? 'مثال: ترك الطرد عند الباب أو الاتصال فور الوصول' : 'e.g. Leave package by the front door or call upon arrival'}
                                                className="h-10 text-xs rounded-xl bg-muted/40"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* RIGHT COLUMN (4 cols): Order Summary & Real-Time Coupon */}
                                <div className="lg:col-span-5 xl:col-span-4 sticky top-24 space-y-6">
                                    <div className="rounded-3xl border border-border/70 bg-card p-5 sm:p-6 shadow-sm space-y-5">
                                        <div className="flex items-center justify-between pb-4 border-b border-border/60">
                                            <h2 className="font-extrabold text-base text-foreground">
                                                {t('checkout.order_summary', 'Order Summary')}
                                            </h2>
                                            <span className="text-xs text-muted-foreground font-semibold">
                                                {items.length} {isRtl ? (items.length === 1 ? 'منتج' : 'منتجات') : (items.length === 1 ? 'item' : 'items')}
                                            </span>
                                        </div>

                                        {/* Real-time Coupon Field */}
                                        <div>
                                            <Label className="text-xs font-bold text-foreground mb-2 flex items-center gap-1.5">
                                                <Tag className="size-3.5 text-primary" />
                                                <span>{t('checkout.coupon_code', 'Have a Coupon Code?')}</span>
                                            </Label>

                                            {appliedCoupon ? (
                                                <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between gap-2 animate-in fade-in-50">
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                                                        <div className="text-xs truncate">
                                                            <span className="font-bold text-emerald-700 dark:text-emerald-400">
                                                                {appliedCoupon.code}
                                                            </span>
                                                            <span className="text-[11px] text-muted-foreground ms-1">
                                                                (-{format(discountAmount)})
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={handleRemoveCoupon}
                                                        className="text-muted-foreground hover:text-destructive p-1 rounded-full transition-colors cursor-pointer"
                                                        title={isRtl ? 'إزالة الكوبون' : 'Remove coupon'}
                                                    >
                                                        <X className="size-4" />
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-2">
                                                    <Input
                                                        type="text"
                                                        value={couponInput}
                                                        onChange={(e) => setCouponInput(e.target.value)}
                                                        placeholder={isRtl ? 'مثال: FLASH20' : 'e.g. FLASH20'}
                                                        className="h-10 text-xs rounded-xl bg-muted/40 uppercase font-semibold"
                                                    />
                                                    <Button
                                                        type="button"
                                                        onClick={() => handleApplyCoupon()}
                                                        disabled={!couponInput.trim() || isApplyingCoupon}
                                                        className="h-10 px-4 rounded-xl text-xs font-bold shrink-0"
                                                    >
                                                        {isApplyingCoupon ? (
                                                            <Loader2 className="size-3.5 animate-spin" />
                                                        ) : (
                                                            t('checkout.apply_coupon', 'Apply')
                                                        )}
                                                    </Button>
                                                </div>
                                            )}

                                            {couponError && (
                                                <p className="text-[11px] font-semibold text-destructive mt-1.5 flex items-center gap-1">
                                                    <AlertCircle className="size-3 shrink-0" />
                                                    <span>{couponError}</span>
                                                </p>
                                            )}
                                        </div>

                                        {/* Real-time Cost Breakdown Table */}
                                        <div className="space-y-3 pt-3 border-t border-border/60 text-xs">
                                            {/* Subtotal of whole cart */}
                                            <div className="flex items-center justify-between text-muted-foreground">
                                                <span>{t('checkout.subtotal', 'Items Subtotal')}</span>
                                                <span className="font-bold text-foreground">
                                                    {format(subtotal)}
                                                </span>
                                            </div>

                                            {/* Coupon Discount */}
                                            {discountAmount > 0 && (
                                                <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 font-semibold animate-in fade-in-50">
                                                    <span className="flex items-center gap-1">
                                                        <Tag className="size-3" />
                                                        <span>{t('checkout.discount', 'Coupon Discount')}</span>
                                                    </span>
                                                    <span>-{format(discountAmount)}</span>
                                                </div>
                                            )}

                                            {/* Shipping Fee */}
                                            <div className="space-y-1.5">
                                                <div className="flex items-center justify-between text-muted-foreground">
                                                    <div>
                                                        <span>{t('checkout.shipping_cost', 'Shipping Fee')}</span>
                                                        {storePackages.length > 1 ? (
                                                            <span className="text-[10px] text-muted-foreground/80 block">
                                                                ({storePackages.length} {isRtl ? 'طرود متاجر' : 'Store Packages'})
                                                            </span>
                                                        ) : (
                                                            <span className="text-[10px] text-muted-foreground/80 ms-1">
                                                                ({storePackages[0] ? t(`checkout.${getPackageShippingType(storePackages[0].storeId)}`) : t('checkout.regular')})
                                                            </span>
                                                        )}
                                                    </div>
                                                    <span className="font-bold text-foreground">
                                                        {shippingFee === 0 ? (
                                                            <span className="text-emerald-600 font-bold">{isRtl ? 'مجاناً' : 'FREE'}</span>
                                                        ) : (
                                                            format(shippingFee)
                                                        )}
                                                    </span>
                                                </div>

                                                {/* Multi-store package shipping breakdown */}
                                                {storePackages.length > 1 && (
                                                    <div className="ps-2.5 pe-2 py-2 space-y-1 bg-muted/40 rounded-xl text-[11px] text-muted-foreground">
                                                        {storePackages.map((pkg) => {
                                                            const shipType = getPackageShippingType(pkg.storeId);
                                                            const cost = getPackageShippingFee(pkg.subtotal, shipType);
                                                            return (
                                                                <div key={pkg.storeId} className="flex items-center justify-between">
                                                                    <span className="truncate max-w-[170px]">
                                                                        {resolveBilingual(pkg.storeName)} ({shipType}):
                                                                    </span>
                                                                    <span className="font-semibold text-foreground shrink-0">
                                                                        {cost === 0 ? 'FREE' : format(cost)}
                                                                    </span>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Tax */}
                                            <div className="flex items-center justify-between text-muted-foreground">
                                                <span>{t('checkout.tax', 'Estimated Tax (5%)')}</span>
                                                <span className="font-bold text-foreground">
                                                    {format(estimatedTax)}
                                                </span>
                                            </div>

                                            {/* Wallet Balance Applied */}
                                            {appliedWalletAmount > 0 && (
                                                <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 font-semibold animate-in fade-in-50">
                                                    <span className="flex items-center gap-1">
                                                        <Wallet className="size-3" />
                                                        <span>{isRtl ? 'تم تطبيق رصيد المحفظة' : 'Wallet Balance Applied'}</span>
                                                    </span>
                                                    <span>-{format(appliedWalletAmount)}</span>
                                                </div>
                                            )}

                                            {/* Grand Total */}
                                            <div className="pt-3 border-t-2 border-border/80 flex items-center justify-between">
                                                <div>
                                                    <span className="text-sm font-extrabold text-foreground block">
                                                        {t('checkout.grand_total', isRtl ? 'المجموع الإجمالي' : 'Grand Total')}
                                                    </span>
                                                    <span className="text-[10px] text-muted-foreground">
                                                        {isRtl ? 'شامل الضريبة والشحن' : 'Includes tax and shipping'}
                                                    </span>
                                                </div>
                                                <span className="text-2xl font-black text-primary">
                                                    {format(grandTotal)}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Multi-Store Order Notice */}
                                        {storePackages.length > 1 && (
                                            <div className="p-3.5 rounded-2xl bg-primary/5 border border-primary/20 text-[11px] text-muted-foreground flex items-start gap-2.5">
                                                <Package className="size-4 text-primary shrink-0 mt-0.5" />
                                                <div className="space-y-0.5 leading-relaxed">
                                                    <p className="font-bold text-foreground">{isRtl ? 'فصل طرود المتاجر المتعددة' : 'Multi-Store Separation'}</p>
                                                    <p>
                                                        {isRtl
                                                            ? `يحتوي هذا الطلب على منتجات من ${storePackages.length} متاجر مستقلة. فور إتمام الطلب، سيتم إنشاء ${storePackages.length} طلبات منفصلة للتجهيز والشحن المباشر والتتبع الحي.`
                                                            : `This order contains items from ${storePackages.length} independent stores. Upon placement, ${storePackages.length} dedicated orders will be generated for merchant packing, direct shipping, and live tracking.`}
                                                    </p>
                                                </div>
                                            </div>
                                        )}

                                        {/* Place Order Button */}
                                        <Button
                                            type="submit"
                                            size="lg"
                                            disabled={isSubmitting || items.length === 0}
                                            className="w-full h-12 rounded-2xl font-extrabold text-sm shadow-md gap-2 cursor-pointer"
                                        >
                                            {!auth?.user ? (
                                                <>
                                                    <Lock className="size-4" />
                                                    <span>
                                                        {t('checkout.signin_to_place_order', isRtl ? 'تسجيل الدخول لإتمام الطلب' : 'Sign In to Place Order')} • {format(grandTotal)}
                                                    </span>
                                                </>
                                            ) : isSubmitting ? (
                                                <>
                                                    <Loader2 className="size-4 animate-spin" />
                                                    <span>{isRtl ? 'جاري معالجة الطلب...' : 'Processing Order...'}</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Lock className="size-4" />
                                                    <span>
                                                        {t('checkout.place_order', isRtl ? 'تأكيد وإتمام الطلب' : 'Place Order')} • {format(grandTotal)}
                                                    </span>
                                                </>
                                            )}
                                        </Button>

                                        {/* Trust & Guarantee Badges */}
                                        <div className="pt-3 border-t border-border/60 space-y-2 text-[11px] text-muted-foreground">
                                            <div className="flex items-center gap-2">
                                                <ShieldCheck className="size-4 text-emerald-500 shrink-0" />
                                                <span>{isRtl ? 'ضمان مالي متعدد التجار: يتم تحرير الأموال بعد استلام الطلب.' : 'Multi-vendor escrow: funds released upon delivery.'}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Truck className="size-4 text-primary shrink-0" />
                                                <span>{isRtl ? 'تتبع فوري ومباشر للشحنات حتى باب المنزل.' : 'Live parcel tracking & doorstep delivery dispatch.'}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </form>
                    )}
                </div>
            </main>
        </StorefrontLayout>
    );
}
