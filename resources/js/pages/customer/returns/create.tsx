import { useState, useMemo } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
    RotateCcw,
    ChevronRight,
    ChevronLeft,
    CheckCircle2,
    ShieldCheck,
    AlertCircle,
    UploadCloud,
    X,
    Package,
    Store as StoreIcon,
    DollarSign,
    Clock,
    ArrowLeft,
    ArrowRight,
} from 'lucide-react';

interface OrderItemOption {
    id: number;
    product_id: number;
    product_name: Record<string, string>;
    price: number;
    quantity: number;
    returnable_quantity: number;
    product?: {
        id: number;
        name: Record<string, string>;
        slug: string;
        thumbnail?: string | null;
        sku?: string;
    };
    store?: {
        id: number;
        name: Record<string, string>;
        slug: string;
        logo?: string | null;
    };
}

interface ReturnCreateProps {
    order: {
        id: number;
        order_number: string;
        delivered_at?: string | null;
        days_remaining: number;
        currency: string;
        shipping_address: any;
        items: OrderItemOption[];
    };
}

interface SelectedItemState {
    order_item_id: number;
    quantity: number;
    condition: 'unopened' | 'opened_like_new' | 'damaged';
    reason_details: string;
}

export default function CustomerReturnCreate({ order }: ReturnCreateProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const ArrowIcon = isRtl ? ChevronLeft : ChevronRight;
    const BackIcon = isRtl ? ArrowRight : ArrowLeft;

    // Track which items are checked and their return quantities/conditions
    const [selectedItems, setSelectedItems] = useState<Record<number, SelectedItemState>>(() => {
        // By default, select the first item
        const first = order.items[0];
        if (!first) return {};
        return {
            [first.id]: {
                order_item_id: first.id,
                quantity: 1,
                condition: 'opened_like_new',
                reason_details: '',
            },
        };
    });

    const [selectedReason, setSelectedReason] = useState<string>('damaged_or_defective');
    const [preferredResolution, setPreferredResolution] = useState<string>('refund');
    const [customerNotes, setCustomerNotes] = useState<string>('');
    const [imageFiles, setImageFiles] = useState<File[]>([]);
    const [imagePreviews, setImagePreviews] = useState<string[]>([]);

    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleToggleItem = (itemId: number) => {
        setSelectedItems((prev) => {
            const next = { ...prev };
            if (next[itemId]) {
                delete next[itemId];
            } else {
                next[itemId] = {
                    order_item_id: itemId,
                    quantity: 1,
                    condition: 'opened_like_new',
                    reason_details: '',
                };
            }
            return next;
        });
    };

    const handleQuantityChange = (itemId: number, newQty: number, maxQty: number) => {
        const validatedQty = Math.max(1, Math.min(newQty, maxQty));
        setSelectedItems((prev) => {
            if (!prev[itemId]) return prev;
            return {
                ...prev,
                [itemId]: {
                    ...prev[itemId],
                    quantity: validatedQty,
                },
            };
        });
    };

    const handleConditionChange = (itemId: number, condition: 'unopened' | 'opened_like_new' | 'damaged') => {
        setSelectedItems((prev) => {
            if (!prev[itemId]) return prev;
            return {
                ...prev,
                [itemId]: {
                    ...prev[itemId],
                    condition,
                },
            };
        });
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files) return;
        const files = Array.from(e.target.files).slice(0, 4); // Max 4 photos
        setImageFiles(files);

        // Previews
        const previews = files.map((file) => URL.createObjectURL(file));
        setImagePreviews(previews);
    };

    const removeImage = (index: number) => {
        setImageFiles((prev) => prev.filter((_, i) => i !== index));
        setImagePreviews((prev) => prev.filter((_, i) => i !== index));
    };

    // Calculate estimated refund
    const estimatedRefund = useMemo(() => {
        let total = 0;
        Object.values(selectedItems).forEach((sel) => {
            const item = order.items.find((i) => i.id === sel.order_item_id);
            if (item) {
                total += item.price * sel.quantity;
            }
        });
        return total;
    }, [selectedItems, order.items]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const itemsList = Object.values(selectedItems);
        if (itemsList.length === 0) {
            alert('Please select at least one item to return.');
            return;
        }

        const formData = new FormData();
        itemsList.forEach((item, index) => {
            formData.append(`items[${index}][order_item_id]`, String(item.order_item_id));
            formData.append(`items[${index}][quantity]`, String(item.quantity));
            formData.append(`items[${index}][condition]`, item.condition);
            if (item.reason_details) {
                formData.append(`items[${index}][reason_details]`, item.reason_details);
            }
        });

        formData.append('reason', selectedReason);
        formData.append('preferred_resolution', preferredResolution);
        if (customerNotes) {
            formData.append('customer_notes', customerNotes);
        }

        imageFiles.forEach((file) => {
            formData.append('images[]', file);
        });

        setIsSubmitting(true);
        router.post(`/orders/${order.order_number}/return`, formData, {
            forceFormData: true,
            onFinish: () => setIsSubmitting(false),
        });
    };

    return (
        <StorefrontLayout>
            <Head title={`Request Return - Order ${order.order_number} | MV-Store`} />

            {/* Breadcrumb Navigation */}
            <nav className="bg-muted/30 border-b border-border/60 py-3.5 text-xs">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center gap-2 text-muted-foreground">
                    <Link href="/" className="hover:text-foreground transition-colors font-medium">
                        {t('nav.home')}
                    </Link>
                    <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                    <Link href="/orders" className="hover:text-foreground transition-colors font-medium">
                        {t('orders.title')}
                    </Link>
                    <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                    <Link href={`/orders/${order.order_number}`} className="hover:text-foreground transition-colors font-medium">
                        Order #{order.order_number}
                    </Link>
                    <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                    <span className="font-semibold text-foreground">{t('returns.request_return')}</span>
                </div>
            </nav>

            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
                {/* Header Title & Subtitle */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-border/60">
                    <div>
                        <Button variant="ghost" size="sm" asChild className="mb-2 -ms-2 rounded-full gap-1.5 text-xs text-muted-foreground hover:text-foreground">
                            <Link href={`/orders/${order.order_number}`}>
                                <BackIcon className="size-3.5" />
                                <span>Back to Order #{order.order_number}</span>
                            </Link>
                        </Button>
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2.5">
                            <RotateCcw className="size-7 text-primary" />
                            <span>{t('returns.request_return')}</span>
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Select the product(s) you wish to return and tell us why. We will process your return quickly.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <Badge variant="outline" className="bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30 gap-1.5 px-3 py-1.5 text-xs font-bold">
                            <Clock className="size-3.5" />
                            <span>{order.days_remaining} {t('returns.days_left')}</span>
                        </Badge>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left 2 Columns: Items Selection & Reasons Form */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* 1. Item Selection Section */}
                        <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
                            <div className="flex items-center justify-between pb-3 border-b border-border/60">
                                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                    <Package className="size-5 text-primary" />
                                    <span>{t('returns.select_items')}</span>
                                </h2>
                                <span className="text-xs text-muted-foreground">
                                    {Object.keys(selectedItems).length} selected
                                </span>
                            </div>

                            <div className="divide-y divide-border/60">
                                {order.items.map((item) => {
                                    const isSelected = !!selectedItems[item.id];
                                    const currentSelection = selectedItems[item.id];
                                    const productName = resolveBilingual(item.product_name, 'Product');
                                    const storeName = item.store ? resolveBilingual(item.store.name, 'Store') : null;
                                    const thumb =
                                        item.product?.thumbnail ||
                                        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&auto=format&fit=crop';

                                    return (
                                        <div
                                            key={item.id}
                                            className={`py-4 first:pt-0 last:pb-0 transition-colors rounded-xl p-3 ${
                                                isSelected ? 'bg-primary/5 border border-primary/20' : 'hover:bg-muted/30'
                                            }`}
                                        >
                                            <div className="flex items-start gap-3.5">
                                                <input
                                                    type="checkbox"
                                                    id={`item-${item.id}`}
                                                    checked={isSelected}
                                                    onChange={() => handleToggleItem(item.id)}
                                                    className="mt-1.5 size-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
                                                />

                                                <div className="size-16 rounded-xl border border-border/70 bg-muted/40 overflow-hidden shrink-0">
                                                    <img src={thumb} alt={productName} className="size-full object-cover" />
                                                </div>

                                                <div className="flex-1 min-w-0 space-y-1">
                                                    <label htmlFor={`item-${item.id}`} className="font-bold text-foreground text-sm cursor-pointer hover:text-primary transition-colors block">
                                                        {productName}
                                                    </label>

                                                    <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                                                        {storeName && (
                                                            <span className="flex items-center gap-1">
                                                                <StoreIcon className="size-3" />
                                                                <span>{storeName}</span>
                                                            </span>
                                                        )}
                                                        <span>•</span>
                                                        <span className="font-semibold text-foreground">
                                                            ${item.price.toFixed(2)}
                                                        </span>
                                                        <span>•</span>
                                                        <span>Returnable: {item.returnable_quantity} max</span>
                                                    </div>

                                                    {/* Quantity and Condition controls (when selected) */}
                                                    {isSelected && currentSelection && (
                                                        <div className="pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2 border-t border-border/50">
                                                            <div>
                                                                <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                                                                    {t('returns.quantity_to_return')}
                                                                </label>
                                                                <div className="flex items-center gap-2">
                                                                    <Button
                                                                        type="button"
                                                                        variant="outline"
                                                                        size="sm"
                                                                        disabled={currentSelection.quantity <= 1}
                                                                        onClick={() => handleQuantityChange(item.id, currentSelection.quantity - 1, item.returnable_quantity)}
                                                                        className="h-8 w-8 p-0"
                                                                    >
                                                                        -
                                                                    </Button>
                                                                    <span className="font-bold text-sm w-6 text-center">
                                                                        {currentSelection.quantity}
                                                                    </span>
                                                                    <Button
                                                                        type="button"
                                                                        variant="outline"
                                                                        size="sm"
                                                                        disabled={currentSelection.quantity >= item.returnable_quantity}
                                                                        onClick={() => handleQuantityChange(item.id, currentSelection.quantity + 1, item.returnable_quantity)}
                                                                        className="h-8 w-8 p-0"
                                                                    >
                                                                        +
                                                                    </Button>
                                                                    <span className="text-[11px] text-muted-foreground ms-1">
                                                                        of {item.returnable_quantity}
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            <div>
                                                                <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                                                                    {t('returns.condition')}
                                                                </label>
                                                                <select
                                                                    value={currentSelection.condition}
                                                                    onChange={(e) => handleConditionChange(item.id, e.target.value as any)}
                                                                    className="w-full text-xs rounded-lg border border-border bg-background px-2.5 py-1.5 focus:ring-1 focus:ring-primary"
                                                                >
                                                                    <option value="opened_like_new">Opened, Like New / Unused</option>
                                                                    <option value="unopened">Unopened in Original Packaging</option>
                                                                    <option value="damaged">Damaged or Defective</option>
                                                                </select>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* 2. Reason & Resolution Section */}
                        <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-5">
                            <h2 className="text-base font-bold text-foreground pb-2 border-b border-border/60">
                                {t('returns.reason')} & {t('returns.resolution')}
                            </h2>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-bold text-foreground block mb-1.5">
                                        Primary Reason for Return *
                                    </label>
                                    <select
                                        value={selectedReason}
                                        onChange={(e) => setSelectedReason(e.target.value)}
                                        className="w-full text-xs rounded-xl border border-border bg-background px-3 py-2.5 focus:ring-1 focus:ring-primary"
                                    >
                                        <option value="damaged_or_defective">Damaged or Defective Item</option>
                                        <option value="wrong_item">Received Wrong Item</option>
                                        <option value="not_as_described">Does Not Match Description or Photos</option>
                                        <option value="changed_mind">Changed Mind / No Longer Needed</option>
                                        <option value="missing_parts">Missing Parts or Accessories</option>
                                        <option value="quality_not_expected">Quality Not as Expected</option>
                                        <option value="other">Other Reason</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="text-xs font-bold text-foreground block mb-1.5">
                                        {t('returns.resolution')} *
                                    </label>
                                    <select
                                        value={preferredResolution}
                                        onChange={(e) => setPreferredResolution(e.target.value)}
                                        className="w-full text-xs rounded-xl border border-border bg-background px-3 py-2.5 focus:ring-1 focus:ring-primary"
                                    >
                                        <option value="refund">{t('returns.refund')}</option>
                                        <option value="store_credit">{t('returns.store_credit')}</option>
                                        <option value="exchange">{t('returns.exchange')}</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="text-xs font-bold text-foreground block mb-1.5">
                                    Additional Comments / Explanation (Optional)
                                </label>
                                <Textarea
                                    rows={3}
                                    placeholder={t('returns.notes_placeholder')}
                                    value={customerNotes}
                                    onChange={(e) => setCustomerNotes(e.target.value)}
                                    className="text-xs rounded-xl"
                                />
                            </div>

                            {/* 3. Proof Photos Upload */}
                            <div>
                                <label className="text-xs font-bold text-foreground block mb-1.5">
                                    {t('returns.upload_photos')}
                                </label>
                                <div className="border-2 border-dashed border-border/80 rounded-2xl p-4 text-center hover:border-primary/50 transition-colors">
                                    <UploadCloud className="size-8 text-muted-foreground mx-auto mb-2" />
                                    <p className="text-xs text-muted-foreground">
                                        Upload up to 4 photos showing condition or defects (PNG, JPG up to 5MB)
                                    </p>
                                    <label className="mt-2.5 inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold hover:bg-primary/20 transition-colors cursor-pointer">
                                        <span>Select Files</span>
                                        <input
                                            type="file"
                                            multiple
                                            accept="image/*"
                                            onChange={handleImageChange}
                                            className="hidden"
                                        />
                                    </label>
                                </div>

                                {imagePreviews.length > 0 && (
                                    <div className="flex items-center gap-3 mt-3 flex-wrap">
                                        {imagePreviews.map((src, idx) => (
                                            <div key={idx} className="relative size-16 rounded-xl border border-border overflow-hidden group">
                                                <img src={src} alt="Preview" className="size-full object-cover" />
                                                <button
                                                    type="button"
                                                    onClick={() => removeImage(idx)}
                                                    className="absolute top-1 end-1 size-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-90 hover:opacity-100"
                                                >
                                                    <X className="size-3" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right 1 Column: Estimated Refund & Submit Summary */}
                    <div className="space-y-6">
                        <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-5 sticky top-24">
                            <h3 className="font-bold text-foreground text-base pb-3 border-b border-border/60">
                                Return Summary
                            </h3>

                            <div className="space-y-3 text-xs">
                                <div className="flex justify-between text-muted-foreground">
                                    <span>Selected Items:</span>
                                    <span className="font-bold text-foreground">
                                        {Object.keys(selectedItems).length} item(s)
                                    </span>
                                </div>
                                <div className="flex justify-between text-muted-foreground">
                                    <span>Return Window:</span>
                                    <span className="font-bold text-amber-600 dark:text-amber-400">
                                        {order.days_remaining} days left
                                    </span>
                                </div>
                                <div className="flex justify-between text-muted-foreground">
                                    <span>Resolution:</span>
                                    <span className="font-semibold text-foreground capitalize">
                                        {preferredResolution.replace(/_/g, ' ')}
                                    </span>
                                </div>
                            </div>

                            <div className="pt-4 border-t border-border/60 flex items-center justify-between">
                                <span className="font-bold text-sm text-foreground">
                                    {t('returns.refund_amount')}:
                                </span>
                                <span className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                                    ${estimatedRefund.toFixed(2)}
                                </span>
                            </div>

                            <Button
                                type="submit"
                                disabled={isSubmitting || Object.keys(selectedItems).length === 0}
                                className="w-full rounded-full gap-2 font-bold text-sm shadow-xs cursor-pointer"
                            >
                                <RotateCcw className="size-4" />
                                <span>{isSubmitting ? 'Submitting...' : t('returns.submit_request')}</span>
                            </Button>

                            <div className="rounded-xl bg-muted/40 p-3.5 space-y-2 text-[11px] text-muted-foreground">
                                <div className="flex items-center gap-2 font-semibold text-foreground">
                                    <ShieldCheck className="size-4 text-primary" />
                                    <span>30-Day Hassle-Free Policy</span>
                                </div>
                                <p className="leading-relaxed">
                                    Once approved, you'll receive free return shipping instructions. Once received at our facility, refunds are processed within 2-3 business days.
                                </p>
                            </div>
                        </div>
                    </div>
                </form>
            </div>
        </StorefrontLayout>
    );
}
