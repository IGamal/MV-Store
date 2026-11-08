import React, { useState, useMemo, useEffect } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { useCart } from '@/hooks/use-cart';
import { useLocale } from '@/hooks/use-locale';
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

interface CheckoutProps {
    addresses?: SavedAddress[];
    paymentMethods?: SavedPaymentMethod[];
    shippingOptions?: ShippingOption[];
    walletBalance?: number;
}

export default function CheckoutPage({
    addresses = [],
    paymentMethods = [],
    shippingOptions = [],
    walletBalance = 0,
}: CheckoutProps) {
    const { items, updateQuantity, removeItem, clearCart, subtotal } = useCart();
    const { t, isRtl, resolveBilingual } = useLocale();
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

    // --- 2. Shipping Option State ---
    const [selectedShippingType, setSelectedShippingType] = useState<'regular' | 'fast' | 'next_day'>('regular');

    // Dynamic Shipping Rate Calculation based on selected address country & shipping type
    const shippingFee = useMemo(() => {
        if (items.length === 0) return 0;

        const country = (activeAddress.country || '').toLowerCase().trim();
        const isDomestic =
            country === 'united states' ||
            country === 'usa' ||
            country === 'us' ||
            country === 'saudi arabia' ||
            country === 'sa' ||
            country === 'uae' ||
            country === 'egypt';

        const baseRate = isDomestic ? 10.0 : 20.0;

        switch (selectedShippingType) {
            case 'fast':
                return baseRate + 15.0; // $25 domestic / $35 intl
            case 'next_day':
                return baseRate + 35.0; // $45 domestic / $55 intl
            case 'regular':
            default:
                // Free regular shipping over $150
                return subtotal >= 150.0 ? 0.0 : baseRate;
        }
    }, [activeAddress.country, selectedShippingType, subtotal, items.length]);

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
                })),
                shipping_type: selectedShippingType,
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
                    // Only clear cart when order was genuinely created and redirected to order details
                    if (page?.url?.includes('/orders/')) {
                        clearCart();
                    }
                },
                onError: (errors) => {
                    setIsSubmitting(false);
                    const firstMsg = Object.values(errors)[0] as string;
                    setSubmitError(firstMsg || 'Failed to place order. Please review your details.');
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
                                Complete your multi-vendor order with full buyer escrow protection.
                            </p>
                        </div>

                        <div className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
                            <ShieldCheck className="size-4" />
                            <span>256-Bit SSL Encrypted Escrow</span>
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
                                    {/* SECTION 1: Products Added to Cart (Real-Time Interactive) */}
                                    <div className="rounded-3xl border border-border/70 bg-card p-5 sm:p-6 shadow-xs">
                                        <div className="flex items-center justify-between pb-4 border-b border-border/60 mb-4">
                                            <div className="flex items-center gap-2">
                                                <ShoppingBag className="size-5 text-primary" />
                                                <h2 className="font-bold text-base text-foreground">
                                                    {t('checkout.cart_items', '1. Cart Items & Quantities')}
                                                </h2>
                                            </div>
                                            <span className="text-xs font-semibold text-muted-foreground">
                                                {items.length} {items.length === 1 ? 'item' : 'items'}
                                            </span>
                                        </div>

                                        {/* Cart Items List with Real-Time Subtotals */}
                                        <div className="divide-y divide-border/60">
                                            {items.map((item) => {
                                                const itemKey = item.cartKey || String(item.id);
                                                const lineSubtotal = item.price * item.quantity;

                                                return (
                                                    <div
                                                        key={itemKey}
                                                        className="py-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 first:pt-2 last:pb-2"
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

                                                                {/* Store Badge */}
                                                                {item.storeName && (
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
                                                                                {k}: {v}
                                                                            </span>
                                                                        ))}
                                                                    </div>
                                                                )}

                                                                <div className="text-xs text-muted-foreground mt-1.5 font-medium sm:hidden">
                                                                    Unit: ${item.price.toFixed(2)}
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
                                                                    title="Decrease quantity"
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
                                                                    title="Increase quantity"
                                                                >
                                                                    <Plus className="size-3" />
                                                                </button>
                                                            </div>

                                                            {/* Real-time Subtotal for this product */}
                                                            <div className="text-end min-w-20">
                                                                <div className="font-black text-sm sm:text-base text-foreground">
                                                                    ${lineSubtotal.toFixed(2)}
                                                                </div>
                                                                <div className="text-[10px] text-muted-foreground hidden sm:block">
                                                                    (${item.price.toFixed(2)} ea)
                                                                </div>
                                                            </div>

                                                            {/* Delete Item Button */}
                                                            <button
                                                                type="button"
                                                                onClick={() => removeItem(itemKey)}
                                                                className="size-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                                                                title="Remove item"
                                                            >
                                                                <Trash2 className="size-4" />
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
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
                                                                        Default
                                                                    </span>
                                                                )}
                                                            </div>

                                                            <div className="text-xs text-muted-foreground space-y-0.5 ps-6">
                                                                <p className="line-clamp-2">{addr.street_address}</p>
                                                                <p>
                                                                    {addr.city}, {addr.country} {addr.postal_code || ''}
                                                                </p>
                                                                <p className="text-[11px] pt-1">{addr.phone}</p>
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
                                                        <Label className="text-xs font-semibold mb-1.5 block">Full Name *</Label>
                                                        <Input
                                                            type="text"
                                                            required
                                                            value={newAddress.full_name}
                                                            onChange={(e) =>
                                                                setNewAddress({ ...newAddress, full_name: e.target.value })
                                                            }
                                                            placeholder="John Doe"
                                                            className="h-10 text-xs rounded-xl bg-muted/40"
                                                        />
                                                    </div>
                                                    <div>
                                                        <Label className="text-xs font-semibold mb-1.5 block">Phone Number *</Label>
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
                                                        <Label className="text-xs font-semibold mb-1.5 block">Country *</Label>
                                                        <select
                                                            value={newAddress.country}
                                                            onChange={(e) =>
                                                                setNewAddress({ ...newAddress, country: e.target.value })
                                                            }
                                                            className="w-full h-10 px-3 rounded-xl border border-border/80 bg-muted/40 text-foreground text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                                                        >
                                                            <option value="United States">United States (Domestic)</option>
                                                            <option value="Saudi Arabia">Saudi Arabia (KSA)</option>
                                                            <option value="United Arab Emirates">United Arab Emirates (UAE)</option>
                                                            <option value="Egypt">Egypt</option>
                                                            <option value="United Kingdom">United Kingdom</option>
                                                            <option value="Canada">Canada</option>
                                                            <option value="Germany">Germany</option>
                                                            <option value="Other">Other / International</option>
                                                        </select>
                                                    </div>
                                                    <div>
                                                        <Label className="text-xs font-semibold mb-1.5 block">City *</Label>
                                                        <Input
                                                            type="text"
                                                            required
                                                            value={newAddress.city}
                                                            onChange={(e) =>
                                                                setNewAddress({ ...newAddress, city: e.target.value })
                                                            }
                                                            placeholder="New York / Riyadh"
                                                            className="h-10 text-xs rounded-xl bg-muted/40"
                                                        />
                                                    </div>
                                                    <div>
                                                        <Label className="text-xs font-semibold mb-1.5 block">Postal Code</Label>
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
                                                    <Label className="text-xs font-semibold mb-1.5 block">Street Address *</Label>
                                                    <Input
                                                        type="text"
                                                        required
                                                        value={newAddress.street_address}
                                                        onChange={(e) =>
                                                            setNewAddress({ ...newAddress, street_address: e.target.value })
                                                        }
                                                        placeholder="Building 42, Main St, Suite 5"
                                                        className="h-10 text-xs rounded-xl bg-muted/40"
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* SECTION 3: 3 Shipping Types (Real-Time Total Update) */}
                                    <div className="rounded-3xl border border-border/70 bg-card p-5 sm:p-6 shadow-xs">
                                        <div className="flex items-center gap-2 pb-4 border-b border-border/60 mb-4">
                                            <Truck className="size-5 text-primary" />
                                            <div>
                                                <h2 className="font-bold text-base text-foreground">
                                                    {t('checkout.shipping_method', '3. Choose Shipping Method')}
                                                </h2>
                                                <p className="text-[11px] text-muted-foreground">
                                                    Selection immediately updates the order total in real time.
                                                </p>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                                            {/* Type 1: Regular Shipping */}
                                            <div
                                                onClick={() => setSelectedShippingType('regular')}
                                                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer relative flex flex-col justify-between ${
                                                    selectedShippingType === 'regular'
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
                                                            selectedShippingType === 'regular'
                                                                ? 'border-primary bg-primary text-primary-foreground'
                                                                : 'border-muted-foreground'
                                                        }`}
                                                    >
                                                        {selectedShippingType === 'regular' && (
                                                            <div className="size-1.5 rounded-full bg-white" />
                                                        )}
                                                    </div>
                                                </div>

                                                <div>
                                                    <h3 className="font-bold text-xs text-foreground mb-1">
                                                        {t('checkout.regular_shipping', 'Regular Shipping')}
                                                    </h3>
                                                    <p className="text-[11px] text-muted-foreground mb-3 leading-relaxed">
                                                        Standard ground delivery (3 - 5 business days).
                                                    </p>
                                                </div>

                                                <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs">
                                                    <span className="text-muted-foreground">Rate:</span>
                                                    <span className="font-extrabold text-foreground">
                                                        {subtotal >= 150 ? (
                                                            <span className="text-emerald-600 font-bold">FREE</span>
                                                        ) : (
                                                            '$10.00'
                                                        )}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Type 2: Fast Express Shipping */}
                                            <div
                                                onClick={() => setSelectedShippingType('fast')}
                                                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer relative flex flex-col justify-between ${
                                                    selectedShippingType === 'fast'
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
                                                            selectedShippingType === 'fast'
                                                                ? 'border-primary bg-primary text-primary-foreground'
                                                                : 'border-muted-foreground'
                                                        }`}
                                                    >
                                                        {selectedShippingType === 'fast' && (
                                                            <div className="size-1.5 rounded-full bg-white" />
                                                        )}
                                                    </div>
                                                </div>

                                                <div>
                                                    <h3 className="font-bold text-xs text-foreground mb-1 flex items-center gap-1.5">
                                                        <span>{t('checkout.fast_shipping', 'Fast Shipping')}</span>
                                                        <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-primary/10 text-primary font-bold">
                                                            Popular
                                                        </span>
                                                    </h3>
                                                    <p className="text-[11px] text-muted-foreground mb-3 leading-relaxed">
                                                        Expedited courier delivery (1 - 2 business days).
                                                    </p>
                                                </div>

                                                <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs">
                                                    <span className="text-muted-foreground">Rate:</span>
                                                    <span className="font-extrabold text-foreground">$25.00</span>
                                                </div>
                                            </div>

                                            {/* Type 3: Next Day Delivery */}
                                            <div
                                                onClick={() => setSelectedShippingType('next_day')}
                                                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer relative flex flex-col justify-between ${
                                                    selectedShippingType === 'next_day'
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
                                                            selectedShippingType === 'next_day'
                                                                ? 'border-primary bg-primary text-primary-foreground'
                                                                : 'border-muted-foreground'
                                                        }`}
                                                    >
                                                        {selectedShippingType === 'next_day' && (
                                                            <div className="size-1.5 rounded-full bg-white" />
                                                        )}
                                                    </div>
                                                </div>

                                                <div>
                                                    <h3 className="font-bold text-xs text-foreground mb-1">
                                                        {t('checkout.next_day_shipping', 'Next Day Delivery')}
                                                    </h3>
                                                    <p className="text-[11px] text-muted-foreground mb-3 leading-relaxed">
                                                        Guaranteed next business day overnight delivery.
                                                    </p>
                                                </div>

                                                <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs">
                                                    <span className="text-muted-foreground">Rate:</span>
                                                    <span className="font-extrabold text-foreground">$45.00</span>
                                                </div>
                                            </div>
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
                                                                <span>Use Account Wallet Balance</span>
                                                                <span className="bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full text-[10px] font-bold">
                                                                    ${Number(walletBalance).toFixed(2)} Available
                                                                </span>
                                                            </div>
                                                            <div className="text-[10px] text-muted-foreground mt-0.5">
                                                                Apply refund money and store credit to pay for this order.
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
                                                        {t('checkout.cash_on_delivery', 'Cash on Delivery')}
                                                    </div>
                                                    <div className="text-[10px] text-muted-foreground">
                                                        Pay upon inspection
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
                                                        {t('checkout.credit_card', 'Credit / Debit Card')}
                                                    </div>
                                                    <div className="text-[10px] text-muted-foreground">
                                                        Visa, MC, Mada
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
                                                        Apple Pay / Wallet
                                                    </div>
                                                    <div className="text-[10px] text-muted-foreground">
                                                        Instant 1-Click
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="mt-4">
                                            <Label className="text-xs font-semibold mb-1.5 block">
                                                {t('checkout.order_notes', 'Order Notes / Delivery Instructions')}
                                            </Label>
                                            <Input
                                                type="text"
                                                value={orderNotes}
                                                onChange={(e) => setOrderNotes(e.target.value)}
                                                placeholder="e.g. Leave package by the front door or call upon arrival"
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
                                                {items.length} {items.length === 1 ? 'item' : 'items'}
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
                                                                (-${discountAmount.toFixed(2)})
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={handleRemoveCoupon}
                                                        className="text-muted-foreground hover:text-destructive p-1 rounded-full transition-colors cursor-pointer"
                                                        title="Remove coupon"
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
                                                        placeholder="e.g. FLASH20"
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
                                                    ${subtotal.toFixed(2)}
                                                </span>
                                            </div>

                                            {/* Coupon Discount */}
                                            {discountAmount > 0 && (
                                                <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 font-semibold animate-in fade-in-50">
                                                    <span className="flex items-center gap-1">
                                                        <Tag className="size-3" />
                                                        <span>{t('checkout.discount', 'Coupon Discount')}</span>
                                                    </span>
                                                    <span>-${discountAmount.toFixed(2)}</span>
                                                </div>
                                            )}

                                            {/* Shipping Fee */}
                                            <div className="flex items-center justify-between text-muted-foreground">
                                                <span>
                                                    {t('checkout.shipping_cost', 'Shipping Fee')}{' '}
                                                    <span className="text-[10px] text-muted-foreground/80">
                                                        ({selectedShippingType})
                                                    </span>
                                                </span>
                                                <span className="font-bold text-foreground">
                                                    {shippingFee === 0 ? (
                                                        <span className="text-emerald-600 font-bold">FREE</span>
                                                    ) : (
                                                        `$${shippingFee.toFixed(2)}`
                                                    )}
                                                </span>
                                            </div>

                                            {/* Tax */}
                                            <div className="flex items-center justify-between text-muted-foreground">
                                                <span>{t('checkout.tax', 'Estimated Tax (5%)')}</span>
                                                <span className="font-bold text-foreground">
                                                    ${estimatedTax.toFixed(2)}
                                                </span>
                                            </div>

                                            {/* Wallet Balance Applied */}
                                            {appliedWalletAmount > 0 && (
                                                <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 font-semibold animate-in fade-in-50">
                                                    <span className="flex items-center gap-1">
                                                        <Wallet className="size-3" />
                                                        <span>Wallet Balance Applied</span>
                                                    </span>
                                                    <span>-${appliedWalletAmount.toFixed(2)}</span>
                                                </div>
                                            )}

                                            {/* Grand Total */}
                                            <div className="pt-3 border-t-2 border-border/80 flex items-center justify-between">
                                                <div>
                                                    <span className="text-sm font-extrabold text-foreground block">
                                                        {t('checkout.grand_total', 'Grand Total')}
                                                    </span>
                                                    <span className="text-[10px] text-muted-foreground">
                                                        Includes tax and shipping
                                                    </span>
                                                </div>
                                                <span className="text-2xl font-black text-primary">
                                                    ${grandTotal.toFixed(2)}
                                                </span>
                                            </div>
                                        </div>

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
                                                        {t('checkout.signin_to_place_order', 'Sign In to Place Order')} • ${grandTotal.toFixed(2)}
                                                    </span>
                                                </>
                                            ) : isSubmitting ? (
                                                <>
                                                    <Loader2 className="size-4 animate-spin" />
                                                    <span>Processing Order...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Lock className="size-4" />
                                                    <span>
                                                        {t('checkout.place_order', 'Place Order')} • ${grandTotal.toFixed(2)}
                                                    </span>
                                                </>
                                            )}
                                        </Button>

                                        {/* Trust & Guarantee Badges */}
                                        <div className="pt-3 border-t border-border/60 space-y-2 text-[11px] text-muted-foreground">
                                            <div className="flex items-center gap-2">
                                                <ShieldCheck className="size-4 text-emerald-500 shrink-0" />
                                                <span>Multi-vendor escrow: funds released upon delivery.</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Truck className="size-4 text-primary shrink-0" />
                                                <span>Live parcel tracking & doorstep delivery dispatch.</span>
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
