import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { translateResolution } from '@/lib/labels';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
    RotateCcw,
    ShoppingCart,
    Package,
    Store as StoreIcon,
    DollarSign,
    User,
    ArrowLeft,
    ArrowRight,
    AlertCircle,
    CheckCircle2,
    UploadCloud,
    X,
} from 'lucide-react';

interface OrderItemOption {
    id: number;
    product_id: number;
    product_name: any;
    price: number;
    quantity: number;
    returnable_quantity: number;
    product?: {
        id: number;
        name: any;
        slug: string;
        thumbnail?: string | null;
        sku?: string;
    } | null;
    store?: {
        id: number;
        name: any;
        slug: string;
        logo?: string | null;
    } | null;
}

interface CSReturnCreateProps {
    order: {
        id: number;
        order_number: string;
        status: string;
        delivered_at?: string | null;
        days_remaining: number;
        currency: string;
        shipping_address: any;
        user?: {
            id: number;
            name: string;
            email: string;
            phone?: string | null;
        } | null;
        items: OrderItemOption[];
    };
}

interface SelectedItemState {
    order_item_id: number;
    quantity: number;
    condition: 'unopened' | 'opened_like_new' | 'damaged';
    reason_details: string;
}

export default function CSReturnCreate({ order }: CSReturnCreateProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();

    // Default: select the first returnable item
    const [selectedItems, setSelectedItems] = useState<Record<number, SelectedItemState>>(() => {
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
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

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

    const handleQuantityChange = (itemId: number, qty: number, maxQty: number) => {
        const clampedQty = Math.max(1, Math.min(qty, maxQty));
        setSelectedItems((prev) => {
            if (!prev[itemId]) return prev;
            return {
                ...prev,
                [itemId]: {
                    ...prev[itemId],
                    quantity: clampedQty,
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

    const handleReasonDetailsChange = (itemId: number, note: string) => {
        setSelectedItems((prev) => {
            if (!prev[itemId]) return prev;
            return {
                ...prev,
                [itemId]: {
                    ...prev[itemId],
                    reason_details: note,
                },
            };
        });
    };

    // Calculate total estimated refund
    const calculatedRefund = useMemo(() => {
        return Object.values(selectedItems).reduce((sum, sel) => {
            const item = order.items.find((i) => i.id === sel.order_item_id);
            if (!item) return sum;
            return sum + item.price * sel.quantity;
        }, 0);
    }, [selectedItems, order.items]);

    const previewUrlsRef = useRef<string[]>([]);

    useEffect(() => {
        return () => {
            previewUrlsRef.current.forEach((url) => {
                if (url.startsWith('blob:')) URL.revokeObjectURL(url);
            });
        };
    }, []);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const picked = e.target.files ? Array.from(e.target.files) : [];
        e.target.value = '';
        if (picked.length === 0) return;

        const validFiles: File[] = [];
        for (const file of picked) {
            if (file.size > 5 * 1024 * 1024) {
                toast.error(isRtl ? `حجم "${file.name}" يتجاوز الحد الأقصى 5 ميجابايت.` : `"${file.name}" exceeds the 5MB limit.`);
                continue;
            }
            validFiles.push(file);
        }

        if (validFiles.length === 0) return;
        const newPreviews = validFiles.map((file) => URL.createObjectURL(file));
        previewUrlsRef.current.push(...newPreviews);
        setImageFiles((prev) => [...prev, ...validFiles]);
        setImagePreviews((prev) => [...prev, ...newPreviews]);
    };

    const handleRemoveImage = (index: number) => {
        const url = imagePreviews[index];
        if (url && url.startsWith('blob:')) {
            URL.revokeObjectURL(url);
            previewUrlsRef.current = previewUrlsRef.current.filter((u) => u !== url);
        }
        setImageFiles((prev) => prev.filter((_, i) => i !== index));
        setImagePreviews((prev) => prev.filter((_, i) => i !== index));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMessage(null);

        const itemsPayload = Object.values(selectedItems);
        if (itemsPayload.length === 0) {
            setErrorMessage(isRtl ? 'يرجى تحديد عنصر واحد على الأقل للإرجاع.' : 'Please select at least one item to return.');
            return;
        }

        setIsSubmitting(true);

        const formData = new FormData();
        formData.append('reason', selectedReason);
        formData.append('preferred_resolution', preferredResolution);
        if (customerNotes) {
            formData.append('customer_notes', customerNotes);
        }

        itemsPayload.forEach((item, index) => {
            formData.append(`items[${index}][order_item_id]`, String(item.order_item_id));
            formData.append(`items[${index}][quantity]`, String(item.quantity));
            formData.append(`items[${index}][condition]`, item.condition);
            if (item.reason_details) {
                formData.append(`items[${index}][reason_details]`, item.reason_details);
            }
        });

        imageFiles.forEach((file) => {
            formData.append('images[]', file);
        });

        router.post(`/cs/orders/${order.order_number}/returns`, formData, {
            forceFormData: true,
            onError: (errors) => {
                setIsSubmitting(false);
                const firstError = Object.values(errors)[0];
                setErrorMessage(
                    (typeof firstError === 'string' && firstError) ||
                        (isRtl ? 'حدث خطأ أثناء إنشاء طلب الإرجاع.' : 'An error occurred while creating the return request.')
                );
            },
            onFinish: () => {
                setIsSubmitting(false);
            },
        });
    };

    return (
        <PanelLayout variant="cs">
            <Head title={`${isRtl ? 'إنشاء طلب إرجاع' : 'Create Return'} - ${order.order_number}`} />

            <div className="space-y-6 max-w-5xl mx-auto">
                {/* Back Nav */}
                <div className="flex items-center justify-between gap-4">
                    <Button variant="ghost" size="sm" asChild className="rounded-xl text-xs gap-1.5 font-bold">
                        <Link href={`/cs/orders/${order.order_number}`}>
                            {isRtl ? <ArrowRight className="size-3.5" /> : <ArrowLeft className="size-3.5" />}
                            <span>{isRtl ? `العودة إلى الطلب #${order.order_number}` : `Back to Order #${order.order_number}`}</span>
                        </Link>
                    </Button>
                </div>

                {/* Header Banner */}
                <div className="p-6 bg-card border border-border/80 rounded-3xl shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <RotateCcw className="size-5 text-primary" />
                            <h1 className="text-xl font-black text-foreground">
                                {t('cs.create_return', isRtl ? 'إنشاء طلب إرجاع' : 'Create Return Request')}
                            </h1>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {t('cs.create_return_desc', isRtl ? 'بدء طلب إرجاع نيابة عن العميل لهذا الطلب.' : 'Initiate a return request on behalf of the customer for this order.')}
                        </p>
                    </div>

                    <div className="flex flex-col text-start md:text-end text-xs text-muted-foreground">
                        <span className="font-bold text-foreground">
                            {isRtl ? `طلب #${order.order_number}` : `Order #${order.order_number}`}
                        </span>
                        <span>
                            {isRtl ? 'العميل:' : 'Customer:'} {order.user?.name || (isRtl ? 'عميل' : 'Customer')}
                            {order.user?.email ? ` (${order.user.email})` : ''}
                        </span>
                    </div>
                </div>

                {errorMessage && (
                    <div className="p-4 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-xs font-semibold flex items-center gap-2">
                        <AlertCircle className="size-4 shrink-0" />
                        <span>{errorMessage}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left: Item Selection & Reason */}
                    <div className="lg:col-span-8 space-y-6">
                        {/* Items Selection Card */}
                        <div className="bg-card border border-border/80 rounded-3xl p-6 shadow-xs space-y-4">
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <Package className="size-4 text-primary" />
                                <span>{isRtl ? 'تحديد المنتجات للإرجاع' : 'Select Items to Return'}</span>
                            </h2>

                            <div className="divide-y divide-border/60">
                                {order.items.map((item) => {
                                    const isSelected = !!selectedItems[item.id];
                                    const selectedData = selectedItems[item.id];
                                    const productName = resolveBilingual(item.product_name || item.product?.name, isRtl ? 'منتج' : 'Product');
                                    const storeName = resolveBilingual(item.store?.name, isRtl ? 'متجر' : 'Store');

                                    return (
                                        <div key={item.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                                            <div className="flex items-start gap-3">
                                                <input
                                                    type="checkbox"
                                                    id={`item-${item.id}`}
                                                    checked={isSelected}
                                                    onChange={() => handleToggleItem(item.id)}
                                                    className="mt-1 size-4 rounded text-primary focus:ring-primary cursor-pointer"
                                                />
                                                <div className="flex-1 min-w-0">
                                                    <label
                                                        htmlFor={`item-${item.id}`}
                                                        className="font-bold text-sm text-foreground cursor-pointer block hover:text-primary transition-colors truncate"
                                                    >
                                                        {productName}
                                                    </label>
                                                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mt-0.5">
                                                        <span className="flex items-center gap-1">
                                                            <StoreIcon className="size-3 text-primary" />
                                                            <span>{storeName}</span>
                                                        </span>
                                                        <span>•</span>
                                                        <span>{isRtl ? `قابل للإرجاع: ${item.returnable_quantity} من ${item.quantity}` : `Returnable: ${item.returnable_quantity} of ${item.quantity}`}</span>
                                                        <span>•</span>
                                                        <span>{isRtl ? 'سعر الوحدة:' : 'Unit Price:'} {format(item.price)}</span>
                                                    </div>
                                                </div>

                                                <div className="text-end shrink-0">
                                                    <span className="font-bold text-sm text-foreground">
                                                        {format(Number(item.price) * (selectedData?.quantity || 1))}
                                                    </span>
                                                </div>
                                            </div>

                                            {isSelected && selectedData && (
                                                <div className="ms-7 p-3.5 rounded-2xl bg-muted/40 border border-border/70 space-y-3">
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                        <div>
                                                            <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                                                                {isRtl ? `كمية الإرجاع (الحد الأقصى: ${item.returnable_quantity})` : `Return Quantity (Max: ${item.returnable_quantity})`}
                                                            </label>
                                                            <Input
                                                                type="number"
                                                                min={1}
                                                                max={item.returnable_quantity}
                                                                value={selectedData.quantity}
                                                                onChange={(e) =>
                                                                    handleQuantityChange(
                                                                        item.id,
                                                                        parseInt(e.target.value) || 1,
                                                                        item.returnable_quantity
                                                                    )
                                                                }
                                                                className="h-9 rounded-xl text-xs bg-card"
                                                            />
                                                        </div>

                                                        <div>
                                                            <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                                                                {isRtl ? 'حالة المنتج' : 'Item Condition'}
                                                            </label>
                                                            <select
                                                                value={selectedData.condition}
                                                                onChange={(e) =>
                                                                    handleConditionChange(
                                                                        item.id,
                                                                        e.target.value as any
                                                                    )
                                                                }
                                                                className="h-9 w-full rounded-xl text-xs bg-card border border-border px-3 font-medium"
                                                            >
                                                                <option value="unopened">{isRtl ? 'لم يفتح / بحالة جديدة تماماً' : 'Unopened / Brand New'}</option>
                                                                <option value="opened_like_new">{isRtl ? 'مفتوح، بحالة الجديد' : 'Opened, Like New'}</option>
                                                                <option value="damaged">{isRtl ? 'تالف / به عيب مصنعي' : 'Damaged / Defective'}</option>
                                                            </select>
                                                        </div>
                                                    </div>

                                                    <div>
                                                        <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                                                            {isRtl ? 'ملاحظة خاصة بالمنتج (اختياري)' : 'Specific Item Note (Optional)'}
                                                        </label>
                                                        <Input
                                                            type="text"
                                                            placeholder={isRtl ? 'مثال: سحاب مكسور، مقاس غير صحيح، خدوش على السطح...' : 'e.g. Broken zipper, wrong size, scratched surface...'}
                                                            value={selectedData.reason_details}
                                                            onChange={(e) =>
                                                                handleReasonDetailsChange(item.id, e.target.value)
                                                            }
                                                            className="h-9 rounded-xl text-xs bg-card"
                                                        />
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Overall Return Reason & Details */}
                        <div className="bg-card border border-border/80 rounded-3xl p-6 shadow-xs space-y-4">
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <RotateCcw className="size-4 text-primary" />
                                <span>{isRtl ? 'تفاصيل الإرجاع وطريقة التسوية' : 'Return Details & Resolution'}</span>
                            </h2>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-bold text-foreground block mb-1.5">
                                        {isRtl ? 'السبب الرئيسي للإرجاع *' : 'Overall Return Reason *'}
                                    </label>
                                    <select
                                        value={selectedReason}
                                        onChange={(e) => setSelectedReason(e.target.value)}
                                        className="h-10 w-full rounded-xl text-xs bg-card border border-border px-3 font-medium"
                                    >
                                        <option value="damaged_or_defective">{isRtl ? 'منتج تالف أو به عيب مصنعي' : 'Damaged or Defective Item'}</option>
                                        <option value="wrong_item">{isRtl ? 'تم استلام منتج مختلف أو خاطئ' : 'Received Wrong Item'}</option>
                                        <option value="not_as_described">{isRtl ? 'المنتج غير مطابق للوصف' : 'Not as Described'}</option>
                                        <option value="changed_mind">{isRtl ? 'العميل غير رأيه' : 'Customer Changed Mind'}</option>
                                        <option value="missing_parts">{isRtl ? 'أجزاء أو ملحقات ناقصة' : 'Missing Parts / Accessories'}</option>
                                        <option value="quality_not_expected">{isRtl ? 'الجودة دون التوقعات' : 'Quality Not as Expected'}</option>
                                        <option value="other">{isRtl ? 'سبب آخر' : 'Other'}</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="text-xs font-bold text-foreground block mb-1.5">
                                        {isRtl ? 'طريقة التسوية المفضلة *' : 'Preferred Resolution *'}
                                    </label>
                                    <select
                                        value={preferredResolution}
                                        onChange={(e) => setPreferredResolution(e.target.value)}
                                        className="h-10 w-full rounded-xl text-xs bg-card border border-border px-3 font-medium"
                                    >
                                        <option value="refund">{isRtl ? 'استرداد إلى وسيلة الدفع الأصلية' : 'Refund to Original Payment'}</option>
                                        <option value="store_credit">{isRtl ? 'رصيد متجر / محفظة الحساب' : 'Store Credit / Wallet Balance'}</option>
                                        <option value="exchange">{isRtl ? 'استبدال بمنتج بديل' : 'Exchange / Replacement Item'}</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="text-xs font-bold text-foreground block mb-1.5">
                                    {isRtl ? 'ملاحظات وتوضيحات خدمة العملاء' : 'Customer Service Notes / Explanation'}
                                </label>
                                <Textarea
                                    rows={3}
                                    placeholder={isRtl ? 'وضح سبب طلب العميل للإرجاع، تفاصيل من المكالمة أو المحادثة، إلخ...' : 'Explain why the customer is requesting this return, details from support call/chat, etc.'}
                                    value={customerNotes}
                                    onChange={(e) => setCustomerNotes(e.target.value)}
                                    className="rounded-xl text-xs"
                                />
                            </div>

                            {/* Proof Images Upload (Optional) */}
                            <div>
                                <label className="text-xs font-bold text-foreground block mb-1.5">
                                    {isRtl ? 'رفع صور الإثبات (اختياري)' : 'Upload Proof Images (Optional)'}
                                </label>
                                <div className="border-2 border-dashed border-border rounded-2xl p-4 text-center hover:bg-muted/30 transition-colors">
                                    <UploadCloud className="size-8 mx-auto text-muted-foreground mb-2" />
                                    <label className="cursor-pointer text-xs font-bold text-primary hover:underline">
                                        <span>{isRtl ? 'انقر لاختيار الصور' : 'Click to select images'}</span>
                                        <input
                                            type="file"
                                            multiple
                                            accept="image/*"
                                            className="hidden"
                                            onChange={handleFileChange}
                                        />
                                    </label>
                                    <p className="text-[11px] text-muted-foreground mt-1">
                                        {isRtl ? 'صيغ PNG، JPG أو WEBP حتى 5 ميجابايت لكل صورة' : 'PNG, JPG, or WEBP up to 5MB each'}
                                    </p>
                                </div>

                                {imagePreviews.length > 0 && (
                                    <div className="flex flex-wrap gap-2 pt-3">
                                        {imagePreviews.map((src, idx) => (
                                            <div key={idx} className="relative size-16 rounded-xl overflow-hidden border border-border group">
                                                <img src={src} alt="preview" className="size-full object-cover" />
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveImage(idx)}
                                                    className="absolute top-1 end-1 size-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-95 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                                                >
                                                    <X className="size-4" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right: Summary & Submission */}
                    <div className="lg:col-span-4 space-y-6">
                        <div className="bg-card border border-border/80 rounded-3xl p-5 shadow-xs space-y-4 sticky top-24">
                            <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                                <DollarSign className="size-4 text-primary" />
                                <span>{isRtl ? 'ملخص الإرجاع' : 'Return Summary'}</span>
                            </h3>

                            <div className="space-y-2 text-xs divide-y divide-border/40">
                                <div className="flex justify-between py-1">
                                    <span className="text-muted-foreground">{isRtl ? 'المنتجات المراد إرجاعها:' : 'Items to Return:'}</span>
                                    <span className="font-semibold text-foreground">
                                        {isRtl ? `${Object.keys(selectedItems).length} منتج` : `${Object.keys(selectedItems).length} item(s)`}
                                    </span>
                                </div>
                                <div className="flex justify-between py-1">
                                    <span className="text-muted-foreground">{isRtl ? 'طريقة التسوية:' : 'Preferred Resolution:'}</span>
                                    <span className="font-bold text-foreground uppercase">
                                        {translateResolution(preferredResolution, isRtl)}
                                    </span>
                                </div>
                                <div className="flex justify-between pt-2 text-sm">
                                    <span className="font-bold text-foreground">{isRtl ? 'المبلغ المسترد التقديري:' : 'Calculated Refund:'}</span>
                                    <span className="font-black text-primary">
                                        {format(calculatedRefund)}
                                    </span>
                                </div>
                            </div>

                            <Button
                                type="submit"
                                disabled={isSubmitting || Object.keys(selectedItems).length === 0}
                                className="w-full h-11 rounded-xl font-bold text-xs gap-2"
                            >
                                <RotateCcw className="size-4" />
                                <span>{isSubmitting ? (isRtl ? 'جاري إنشاء طلب الإرجاع...' : 'Creating Return Request...') : (isRtl ? 'إرسال طلب الإرجاع' : 'Submit Return Request')}</span>
                            </Button>

                            <p className="text-[11px] text-muted-foreground text-center">
                                {isRtl ? 'بمجرد الإنشاء، سيكون طلب الإرجاع مرئياً لكل من متجر التاجر والعميل.' : 'Once created, this return request will be visible to both the merchant store and the customer.'}
                            </p>
                        </div>
                    </div>
                </form>
            </div>
        </PanelLayout>
    );
}
