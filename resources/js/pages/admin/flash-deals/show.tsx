import React, { useState, useEffect } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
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
    Flame,
    ArrowLeft,
    ArrowRight,
    Plus,
    Trash2,
    Pencil,
    Search,
    Package,
    Clock,
    Zap,
    Check,
    Store as StoreIcon,
    Layers,
    Calendar,
    Tag,
} from 'lucide-react';
import { toast } from 'sonner';

interface ProductItem {
    id: number;
    name: { en: string; ar: string } | string;
    slug?: string;
    sku?: string | null;
    price: string | number;
    stock_quantity?: number | null;
    thumbnail?: string | null;
    status?: string;
    store?: {
        id: number;
        name: { en: string; ar: string } | string;
        slug: string;
    } | null;
    pivot?: {
        quantity: number;
    };
}

interface FlashDealDetail {
    id: number;
    title: { en: string; ar: string } | string;
    slug: string;
    banner?: string | null;
    discount_percentage: string | number;
    starts_at: string;
    ends_at: string;
    is_active: boolean;
    created_at: string;
    products: ProductItem[];
}

interface AdminFlashDealShowProps {
    flashDeal: FlashDealDetail;
    availableProducts: ProductItem[];
}

const formatForDateTimeLocal = (dateStr?: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

function LiveCountdown({
    startsAt,
    endsAt,
    isActive,
    isRtl,
}: {
    startsAt: string;
    endsAt: string;
    isActive: boolean;
    isRtl: boolean;
}) {
    const [status, setStatus] = useState<'upcoming' | 'live' | 'expired'>('live');
    const [timeLeft, setTimeLeft] = useState<{ hours: number; minutes: number; seconds: number }>({
        hours: 0,
        minutes: 0,
        seconds: 0,
    });

    useEffect(() => {
        const update = () => {
            const now = Date.now();
            const start = new Date(startsAt).getTime();
            const end = new Date(endsAt).getTime();

            if (now < start) {
                setStatus('upcoming');
                const diff = Math.max(0, start - now);
                setTimeLeft({
                    hours: Math.floor(diff / (1000 * 60 * 60)),
                    minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
                    seconds: Math.floor((diff % (1000 * 60)) / 1000),
                });
            } else if (now > end) {
                setStatus('expired');
                setTimeLeft({ hours: 0, minutes: 0, seconds: 0 });
            } else {
                setStatus('live');
                const diff = Math.max(0, end - now);
                setTimeLeft({
                    hours: Math.floor(diff / (1000 * 60 * 60)),
                    minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
                    seconds: Math.floor((diff % (1000 * 60)) / 1000),
                });
            }
        };

        update();
        const interval = setInterval(update, 1000);
        return () => clearInterval(interval);
    }, [startsAt, endsAt]);

    const pad = (n: number) => String(n).padStart(2, '0');

    if (!isActive) {
        return (
            <Badge variant="outline" className="bg-muted text-muted-foreground font-bold px-3 py-1">
                {isRtl ? 'العرض معطل' : 'Sale Disabled'}
            </Badge>
        );
    }

    if (status === 'expired') {
        return (
            <Badge variant="outline" className="bg-red-500/10 text-red-600 border-red-500/20 font-bold px-3 py-1">
                {isRtl ? 'انتهت صلاحية العرض' : 'Sale Expired'}
            </Badge>
        );
    }

    if (status === 'upcoming') {
        return (
            <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-500/15 border border-amber-500/30 px-3 py-1.5 rounded-xl shadow-2xs">
                <Clock className="size-3.5 animate-pulse text-amber-600" />
                <span>
                    {isRtl
                        ? `يبدأ خلال: ${pad(timeLeft.hours)}س : ${pad(timeLeft.minutes)}د : ${pad(timeLeft.seconds)}ث`
                        : `Starts in: ${pad(timeLeft.hours)}h : ${pad(timeLeft.minutes)}m : ${pad(timeLeft.seconds)}s`}
                </span>
            </div>
        );
    }

    return (
        <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-white bg-red-600 px-3 py-1.5 rounded-xl shadow-2xs">
            <Flame className="size-3.5 animate-pulse text-amber-300" />
            <span>
                {isRtl
                    ? `مباشر الآن — ينتهي خلال: ${pad(timeLeft.hours)}س : ${pad(timeLeft.minutes)}د : ${pad(timeLeft.seconds)}ث`
                    : `LIVE NOW — Ends in: ${pad(timeLeft.hours)}h : ${pad(timeLeft.minutes)}m : ${pad(timeLeft.seconds)}s`}
            </span>
        </div>
    );
}

export default function AdminFlashDealShow({ flashDeal, availableProducts = [] }: AdminFlashDealShowProps) {
    const { resolveBilingual, isRtl } = useLocale();
    const { format } = useCurrency();
    const BackIcon = isRtl ? ArrowRight : ArrowLeft;

    const [editModal, setEditModal] = useState(false);
    const [addProductModal, setAddProductModal] = useState(false);
    const [productSearch, setProductSearch] = useState('');
    const [availableSearch, setAvailableSearch] = useState('');

    // Quantities state for products in sale
    const [productQuantities, setProductQuantities] = useState<Record<number, number>>(() => {
        const initial: Record<number, number> = {};
        flashDeal.products.forEach((p) => {
            initial[p.id] = p.pivot?.quantity ?? 10;
        });
        return initial;
    });

    // Track which rows have modified quantities
    const [modifiedRows, setModifiedRows] = useState<Record<number, boolean>>({});
    const [savingProductId, setSavingProductId] = useState<number | null>(null);
    const [isTogglingStatus, setIsTogglingStatus] = useState(false);
    const [confirmDeleteDealOpen, setConfirmDeleteDealOpen] = useState(false);
    const [isDeletingDeal, setIsDeletingDeal] = useState(false);
    const [removeTargetProduct, setRemoveTargetProduct] = useState<ProductItem | null>(null);
    const [isRemovingProduct, setIsRemovingProduct] = useState(false);
    const [isAddingProduct, setIsAddingProduct] = useState(false);

    useEffect(() => {
        const synced: Record<number, number> = {};
        flashDeal.products.forEach((p) => {
            synced[p.id] = p.pivot?.quantity ?? 10;
        });
        setProductQuantities(synced);
        setModifiedRows({});
    }, [flashDeal.id, flashDeal.products]);

    // Add Product Modal form state
    const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
    const [addQuantity, setAddQuantity] = useState<number>(10);

    // Edit Flash Sale form state
    const titleEn = typeof flashDeal.title === 'object' && flashDeal.title ? flashDeal.title.en : String(flashDeal.title || '');
    const titleAr = typeof flashDeal.title === 'object' && flashDeal.title ? flashDeal.title.ar : String(flashDeal.title || '');

    const editForm = useForm({
        title_en: titleEn,
        title_ar: titleAr,
        discount_percentage: String(flashDeal.discount_percentage),
        starts_at: formatForDateTimeLocal(flashDeal.starts_at),
        ends_at: formatForDateTimeLocal(flashDeal.ends_at),
        banner: flashDeal.banner || '',
        is_active: flashDeal.is_active,
    });

    const openEditModal = () => {
        editForm.clearErrors();
        editForm.setData({
            title_en: titleEn,
            title_ar: titleAr,
            discount_percentage: String(flashDeal.discount_percentage),
            starts_at: formatForDateTimeLocal(flashDeal.starts_at),
            ends_at: formatForDateTimeLocal(flashDeal.ends_at),
            banner: flashDeal.banner || '',
            is_active: flashDeal.is_active,
        });
        setEditModal(true);
    };

    const closeAddProductModal = () => {
        if (isAddingProduct) return;
        setAddProductModal(false);
        setSelectedProductId(null);
        setAddQuantity(10);
        setAvailableSearch('');
    };

    const displayTitle = typeof flashDeal.title === 'object' ? resolveBilingual(flashDeal.title) : flashDeal.title;
    const discountRate = Number(flashDeal.discount_percentage);

    const totalAllocatedQty = flashDeal.products.reduce((acc, p) => {
        return acc + (productQuantities[p.id] ?? p.pivot?.quantity ?? 10);
    }, 0);

    const toggleStatus = () => {
        if (isTogglingStatus) return;
        setIsTogglingStatus(true);
        router.patch(`/admin/flash-deals/${flashDeal.id}/toggle-status`, {}, {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    toast.success(isRtl ? 'تم تحديث حالة الفعالية.' : 'Flash deal status updated.');
                }
            },
            onError: () => toast.error(isRtl ? 'فشل تحديث حالة الفعالية.' : 'Failed to update flash deal status.'),
            onFinish: () => setIsTogglingStatus(false),
        });
    };

    const confirmDeleteDeal = () => {
        if (isDeletingDeal) return;
        setIsDeletingDeal(true);
        router.delete(`/admin/flash-deals/${flashDeal.id}`, {
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    toast.success(isRtl ? 'تم حذف العرض بنجاح.' : 'Flash deal deleted.');
                }
                setConfirmDeleteDealOpen(false);
            },
            onError: () => toast.error(isRtl ? 'فشل حذف العرض.' : 'Failed to delete flash deal.'),
            onFinish: () => setIsDeletingDeal(false),
        });
    };

    const handleQuantityChange = (productId: number, rawVal: string) => {
        const originalQty = flashDeal.products.find((p) => p.id === productId)?.pivot?.quantity ?? 10;
        if (rawVal === '') {
            setProductQuantities((prev) => ({ ...prev, [productId]: 0 }));
            setModifiedRows((prev) => ({ ...prev, [productId]: true }));
            return;
        }
        const parsed = parseInt(rawVal, 10);
        const newQty = Number.isNaN(parsed) ? 0 : Math.max(0, parsed);
        setProductQuantities((prev) => ({ ...prev, [productId]: newQty }));
        setModifiedRows((prev) => ({ ...prev, [productId]: newQty !== originalQty }));
    };

    const handleSaveQuantity = (productId: number) => {
        if (savingProductId === productId) return;
        const qty = Math.max(1, productQuantities[productId] || 1);
        setSavingProductId(productId);
        router.patch(
            `/admin/flash-deals/${flashDeal.id}/products/${productId}`,
            { quantity: qty },
            {
                preserveScroll: true,
                onSuccess: (page: any) => {
                    if (!page?.props?.flash?.error) {
                        setModifiedRows((prev) => ({ ...prev, [productId]: false }));
                        toast.success(isRtl ? 'تم تحديث كمية العرض.' : 'Sale quantity updated.');
                    }
                },
                onError: (errs) => {
                    const first = Object.values(errs)[0];
                    if (first) toast.error(String(first));
                },
                onFinish: () => setSavingProductId(null),
            }
        );
    };

    const confirmRemoveProduct = () => {
        if (!removeTargetProduct || isRemovingProduct) return;
        setIsRemovingProduct(true);
        router.delete(`/admin/flash-deals/${flashDeal.id}/products/${removeTargetProduct.id}`, {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    toast.success(isRtl ? 'تمت إزالة المنتج من العرض بنجاح.' : 'Product removed from flash deal.');
                }
                setRemoveTargetProduct(null);
            },
            onError: (errs) => {
                const first = Object.values(errs)[0];
                if (first) toast.error(String(first));
            },
            onFinish: () => setIsRemovingProduct(false),
        });
    };

    const handleAddProduct = (e: React.FormEvent) => {
        e.preventDefault();
        if (isAddingProduct) return;
        if (!selectedProductId) {
            toast.error(isRtl ? 'يرجى اختيار منتج لإضافته.' : 'Please select a product to add.');
            return;
        }

        setIsAddingProduct(true);
        router.post(
            `/admin/flash-deals/${flashDeal.id}/products`,
            {
                product_id: selectedProductId,
                quantity: Math.max(1, addQuantity || 1),
            },
            {
                preserveScroll: true,
                onSuccess: (page: any) => {
                    if (!page?.props?.flash?.error) {
                        setAddProductModal(false);
                        setSelectedProductId(null);
                        setAddQuantity(10);
                        setAvailableSearch('');
                        toast.success(isRtl ? 'تمت إضافة المنتج إلى عرض الفلاش بنجاح.' : 'Product added to flash deal.');
                    }
                },
                onError: (errs) => {
                    const first = Object.values(errs)[0];
                    if (first) toast.error(String(first));
                },
                onFinish: () => setIsAddingProduct(false),
            }
        );
    };

    const handleUpdateSale = (e: React.FormEvent) => {
        e.preventDefault();
        editForm.put(`/admin/flash-deals/${flashDeal.id}`, {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    setEditModal(false);
                    toast.success(isRtl ? 'تم تحديث تفاصيل عرض الفلاش بنجاح.' : 'Flash deal details updated.');
                }
            },
            onError: (errs) => {
                const first = Object.values(errs)[0];
                if (first) toast.error(String(first));
            },
        });
    };

    const filteredDealProducts = flashDeal.products.filter((p) => {
        const name = typeof p.name === 'object' ? resolveBilingual(p.name) : p.name;
        const sku = p.sku || '';
        return (
            name.toLowerCase().includes(productSearch.toLowerCase()) ||
            sku.toLowerCase().includes(productSearch.toLowerCase())
        );
    });

    const filteredAvailableProducts = availableProducts.filter((p) => {
        const name = typeof p.name === 'object' ? resolveBilingual(p.name) : p.name;
        const sku = p.sku || '';
        return (
            name.toLowerCase().includes(availableSearch.toLowerCase()) ||
            sku.toLowerCase().includes(availableSearch.toLowerCase())
        );
    });

    const selectedProductDetail = availableProducts.find((p) => p.id === selectedProductId);

    return (
        <PanelLayout variant="admin" title={`${isRtl ? 'عرض الفلاش: ' : 'Flash Deal - '} ${displayTitle}`}>
            <Head title={`${isRtl ? 'عرض الفلاش: ' : 'Flash Deal: '} ${displayTitle} - ${isRtl ? 'لوحة الإدارة' : 'Admin Console'}`} />

            <div className="space-y-6 max-w-6xl mx-auto pb-12">
                {/* Top Nav / Breadcrumbs */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <Link
                        href="/admin/flash-deals"
                        className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
                    >
                        <BackIcon className="size-4" />
                        <span>{isRtl ? 'العودة إلى عروض الفلاش' : 'Back to Flash Deals'}</span>
                    </Link>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={openEditModal}
                            className="gap-1.5 text-xs font-bold"
                        >
                            <Pencil className="size-3.5" />
                            <span>{isRtl ? 'تعديل الفعالية' : 'Edit Sale'}</span>
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isTogglingStatus}
                            onClick={toggleStatus}
                            className="gap-1.5 text-xs font-bold"
                        >
                            <span>
                                {flashDeal.is_active
                                    ? (isRtl ? 'تعطيل الفعالية' : 'Deactivate Sale')
                                    : (isRtl ? 'تفعيل الفعالية' : 'Activate Sale')}
                            </span>
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setConfirmDeleteDealOpen(true)}
                            className="h-8 w-8 p-0 text-red-500 hover:text-red-700"
                            title={isRtl ? 'حذف العرض' : 'Delete flash deal'}
                            aria-label={isRtl ? 'حذف العرض' : 'Delete flash deal'}
                        >
                            <Trash2 className="size-4" />
                        </Button>
                    </div>
                </div>

                {/* Main Hero Header Card */}
                <div className="rounded-3xl border border-border/70 bg-card p-6 shadow-xs space-y-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex items-start gap-4">
                            <div className="p-3.5 rounded-2xl bg-red-500/10 text-red-600 dark:text-red-400">
                                <Flame className="size-8" />
                            </div>
                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h1 className="text-2xl font-black tracking-tight text-foreground">
                                        {displayTitle}
                                    </h1>
                                    <Badge variant="outline" className="bg-red-500/10 text-red-600 border-red-500/20 font-black text-xs">
                                        {discountRate}% {isRtl ? 'خصم' : 'OFF'}
                                    </Badge>
                                    {flashDeal.is_active ? (
                                        <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-bold text-xs">
                                            {isRtl ? 'نشط' : 'Active'}
                                        </Badge>
                                    ) : (
                                        <Badge variant="outline" className="bg-muted text-muted-foreground font-bold text-xs">
                                            {isRtl ? 'غير نشط' : 'Inactive'}
                                        </Badge>
                                    )}
                                </div>
                                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                    <span className="font-mono">{isRtl ? 'المعرّف: ' : 'Slug: '}/{flashDeal.slug}</span>
                                    <span>•</span>
                                    <span className="inline-flex items-center gap-1">
                                        <Calendar className="size-3.5" />
                                        {new Date(flashDeal.starts_at).toLocaleString(isRtl ? 'ar-SA' : 'en-US')} – {new Date(flashDeal.ends_at).toLocaleString(isRtl ? 'ar-SA' : 'en-US')}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <LiveCountdown
                                startsAt={flashDeal.starts_at}
                                endsAt={flashDeal.ends_at}
                                isActive={flashDeal.is_active}
                                isRtl={isRtl}
                            />
                        </div>
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-border/60">
                        <div className="rounded-2xl bg-muted/20 border border-border/40 p-4 space-y-1">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                <Package className="size-3.5" />
                                {isRtl ? 'المنتجات في العرض' : 'Products in Sale'}
                            </span>
                            <div className="text-2xl font-black text-foreground">
                                {flashDeal.products.length}
                            </div>
                        </div>

                        <div className="rounded-2xl bg-muted/20 border border-border/40 p-4 space-y-1">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                <Layers className="size-3.5" />
                                {isRtl ? 'إجمالي الكميات المخصصة' : 'Total Units Allocated'}
                            </span>
                            <div className="text-2xl font-black text-foreground font-mono">
                                {totalAllocatedQty}
                            </div>
                        </div>

                        <div className="rounded-2xl bg-muted/20 border border-border/40 p-4 space-y-1">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                <Tag className="size-3.5" />
                                {isRtl ? 'نسبة الخصم' : 'Discount Rate'}
                            </span>
                            <div className="text-2xl font-black text-red-600 dark:text-red-400">
                                {discountRate}%
                            </div>
                        </div>

                        <div className="rounded-2xl bg-muted/20 border border-border/40 p-4 space-y-1">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                <Zap className="size-3.5" />
                                {isRtl ? 'متاحة للإضافة' : 'Available to Add'}
                            </span>
                            <div className="text-2xl font-black text-muted-foreground">
                                {availableProducts.length}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Products Table Section */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs space-y-4 p-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <Package className="size-5 text-primary" />
                                <span>{isRtl ? `منتجات فعالية الفلاش (${flashDeal.products.length})` : `Flash Sale Catalog Items (${flashDeal.products.length})`}</span>
                            </h2>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                {isRtl
                                    ? 'إدارة المنتجات المضمنة في هذا العرض الموقوت، وضبط الكميات المخصصة، أو إزالة المنتجات.'
                                    : 'Manage products included in this timed sale, configure individual deal quantities, or remove items.'}
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <div className="relative w-56">
                                <Search className="size-3.5 absolute start-2.5 top-2.5 text-muted-foreground" />
                                <Input
                                    type="text"
                                    placeholder={isRtl ? 'بحث في منتجات العرض...' : 'Search in sale...'}
                                    value={productSearch}
                                    onChange={(e) => setProductSearch(e.target.value)}
                                    className="h-8 text-xs ps-8"
                                />
                            </div>

                            <Button
                                onClick={() => setAddProductModal(true)}
                                size="sm"
                                className="gap-1.5 font-bold shadow-xs shrink-0"
                            >
                                <Plus className="size-4" />
                                <span>{isRtl ? 'إضافة منتج' : 'Add Product'}</span>
                            </Button>
                        </div>
                    </div>

                    <div className="overflow-x-auto border border-border/60 rounded-xl">
                        <table className="w-full text-xs text-start">
                            <thead className="bg-muted/40 border-b border-border/60 text-muted-foreground font-semibold uppercase text-[11px]">
                                <tr>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'المنتج' : 'Product Item'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'البائع / المتجر' : 'Vendor / Store'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'السعر الأصلي' : 'Original Price'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'سعر العرض' : 'Sale Price'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'مخزون المتجر' : 'Store Stock'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'كمية العرض المخصصة' : 'Flash Deal Qty'}</th>
                                    <th className="py-3 px-4 text-end">{isRtl ? 'إجراءات' : 'Actions'}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {filteredDealProducts.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-12 text-center text-muted-foreground">
                                            {productSearch
                                                ? (isRtl ? 'لا توجد منتجات في هذا العرض تطابق بحثك.' : 'No products in this sale match your search.')
                                                : (isRtl ? 'لم تتم إضافة منتجات إلى هذا العرض بعد. انقر على إضافة منتج للبدء.' : 'No products added to this flash deal yet. Click Add Product to include items.')}
                                        </td>
                                    </tr>
                                ) : (
                                    filteredDealProducts.map((p) => {
                                        const pName = typeof p.name === 'object' ? resolveBilingual(p.name) : p.name;
                                        const originalPrice = Number(p.price);
                                        const salePrice = originalPrice * (1 - discountRate / 100);
                                        const currentQty = productQuantities[p.id] ?? p.pivot?.quantity ?? 10;
                                        const isModified = !!modifiedRows[p.id];
                                        const storeName = p.store
                                            ? typeof p.store.name === 'object'
                                                ? resolveBilingual(p.store.name)
                                                : p.store.name
                                            : (isRtl ? 'المتجر الافتراضي' : 'Default Store');

                                        return (
                                            <tr key={p.id} className="hover:bg-muted/20 transition-colors">
                                                <td className="py-3 px-4 text-start">
                                                    <div className="flex items-center gap-3">
                                                        <div className="size-10 rounded-lg bg-muted border border-border/60 overflow-hidden shrink-0 flex items-center justify-center">
                                                            {p.thumbnail ? (
                                                                <img src={p.thumbnail} alt="" className="size-full object-cover" />
                                                            ) : (
                                                                <Package className="size-5 text-muted-foreground/40" />
                                                            )}
                                                        </div>
                                                        <div className="space-y-0.5 max-w-xs">
                                                            <div className="font-bold text-foreground truncate">
                                                                {pName}
                                                            </div>
                                                            <div className="font-mono text-[10px] text-muted-foreground">
                                                                SKU: {p.sku || 'N/A'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="py-3 px-4 text-muted-foreground text-start">
                                                    <div className="flex items-center gap-1.5 text-xs">
                                                        <StoreIcon className="size-3 text-muted-foreground/70" />
                                                        <span className="truncate max-w-[140px]">{storeName}</span>
                                                    </div>
                                                </td>

                                                <td className="py-3 px-4 text-center font-mono text-muted-foreground">
                                                    {format(originalPrice)}
                                                </td>

                                                <td className="py-3 px-4 text-center">
                                                    <span className="font-extrabold text-red-600 dark:text-red-400 font-mono">
                                                        {format(salePrice)}
                                                    </span>
                                                    <span className="text-[10px] text-red-600/80 block font-bold">
                                                        -{discountRate}%
                                                    </span>
                                                </td>

                                                <td className="py-3 px-4 text-center font-mono text-muted-foreground">
                                                    {p.stock_quantity ?? 'N/A'} {isRtl ? 'وحدة' : 'units'}
                                                </td>

                                                <td className="py-3 px-4 text-center">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <Input
                                                            type="number"
                                                            min="1"
                                                            max={p.stock_quantity && p.stock_quantity > 0 ? p.stock_quantity : undefined}
                                                            value={currentQty === 0 ? '' : currentQty}
                                                            onChange={(e) => handleQuantityChange(p.id, e.target.value)}
                                                            onBlur={() => {
                                                                if (!productQuantities[p.id] || productQuantities[p.id] < 1) {
                                                                    handleQuantityChange(p.id, String(p.pivot?.quantity ?? 1));
                                                                }
                                                            }}
                                                            className="w-20 h-7 text-xs text-center font-bold font-mono"
                                                        />
                                                        {isModified && (
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="outline"
                                                                disabled={savingProductId === p.id}
                                                                onClick={() => handleSaveQuantity(p.id)}
                                                                className="h-7 px-2 text-[10px] bg-emerald-500/10 text-emerald-600 border-emerald-500/30 hover:bg-emerald-500/20 font-bold"
                                                                title={isRtl ? 'حفظ الكمية الجديدة' : 'Save new quantity'}
                                                            >
                                                                <Check className="size-3 me-0.5" />
                                                                {isRtl ? 'حفظ' : 'Save'}
                                                            </Button>
                                                        )}
                                                    </div>
                                                </td>

                                                <td className="py-3 px-4 text-end">
                                                    <div className="flex items-center justify-end gap-1">
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="ghost"
                                                            onClick={() => setRemoveTargetProduct(p)}
                                                            className="h-8 w-8 p-0 text-red-500 hover:text-red-700"
                                                            title={isRtl ? 'إزالة المنتج من العرض' : 'Delete product from this sale'}
                                                            aria-label={isRtl ? 'إزالة المنتج من العرض' : 'Delete product from this sale'}
                                                        >
                                                            <Trash2 className="size-3.5" />
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Add Product Modal */}
            {addProductModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
                    <div className="bg-card w-full max-w-xl rounded-2xl border border-border shadow-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-border/60 pb-3">
                            <div className="flex items-center gap-2">
                                <Plus className="size-5 text-primary" />
                                <h2 className="text-base font-bold text-foreground">
                                    {isRtl ? 'إضافة منتج إلى عرض الفلاش' : 'Add Product to Flash Deal'}
                                </h2>
                            </div>
                            <span className="text-xs text-muted-foreground">
                                {availableProducts.length} {isRtl ? 'منتج متاح' : 'published products available'}
                            </span>
                        </div>

                        <form onSubmit={handleAddProduct} className="space-y-4">
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label className="text-xs">{isRtl ? 'اختر منتجاً من الكتالوج' : 'Select Catalog Product'}</Label>
                                    <div className="relative w-48">
                                        <Search className="size-3.5 absolute start-2 top-2.5 text-muted-foreground" />
                                        <Input
                                            type="text"
                                            placeholder={isRtl ? 'بحث في المنتجات...' : 'Search available...'}
                                            value={availableSearch}
                                            onChange={(e) => setAvailableSearch(e.target.value)}
                                            className="h-8 text-xs ps-7"
                                        />
                                    </div>
                                </div>

                                <div className="max-h-56 overflow-y-auto border border-border/60 rounded-xl p-2 divide-y divide-border/40 text-xs bg-muted/10">
                                    {filteredAvailableProducts.length === 0 ? (
                                        <div className="py-6 text-center text-muted-foreground">
                                            {isRtl ? 'لا توجد منتجات منشورة متاحة.' : 'No available published products found.'}
                                        </div>
                                    ) : (
                                        filteredAvailableProducts.map((p) => {
                                            const isSelected = selectedProductId === p.id;
                                            const pName = typeof p.name === 'object' ? resolveBilingual(p.name) : p.name;

                                            return (
                                                <div
                                                    key={p.id}
                                                    onClick={() => setSelectedProductId(p.id)}
                                                    className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${
                                                        isSelected
                                                            ? 'bg-primary/10 border border-primary/30 font-bold'
                                                            : 'hover:bg-muted/40'
                                                    }`}
                                                >
                                                    <input
                                                        type="radio"
                                                        name="selected_product"
                                                        checked={isSelected}
                                                        onChange={() => setSelectedProductId(p.id)}
                                                        className="rounded-full border-input text-primary focus:ring-primary size-4"
                                                    />

                                                    <div className="size-8 rounded-md bg-muted border border-border/60 overflow-hidden shrink-0 flex items-center justify-center">
                                                        {p.thumbnail ? (
                                                            <img src={p.thumbnail} alt="" className="size-full object-cover" />
                                                        ) : (
                                                            <Package className="size-4 text-muted-foreground/50" />
                                                        )}
                                                    </div>

                                                    <div className="flex-1 truncate">
                                                        <div className="text-foreground truncate">{pName}</div>
                                                        <div className="text-[10px] text-muted-foreground font-normal">
                                                            {isRtl ? 'المخزون: ' : 'Stock: '}{p.stock_quantity ?? 'N/A'} {isRtl ? 'وحدة' : 'units'} • SKU: {p.sku || 'N/A'}
                                                        </div>
                                                    </div>

                                                    <div className="text-end font-mono">
                                                        <span className="text-xs text-foreground font-bold">
                                                            {format(p.price)}
                                                        </span>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>

                            {selectedProductDetail && (
                                <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 space-y-2">
                                    <div className="text-[11px] font-bold text-primary uppercase tracking-wide">
                                        {isRtl ? 'معاينة التسعير' : 'Pricing Preview'}
                                    </div>
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="text-muted-foreground">{isRtl ? 'السعر الأصلي:' : 'Original Price:'}</span>
                                        <span className="font-mono">{format(selectedProductDetail.price)}</span>
                                    </div>
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="text-muted-foreground">{isRtl ? `خصم الفلاش (${discountRate}%):` : `Flash Discount (${discountRate}%):`}</span>
                                        <span className="font-mono text-red-600 font-bold">
                                            {format(Number(selectedProductDetail.price) * (1 - discountRate / 100))}
                                        </span>
                                    </div>
                                </div>
                            )}

                            <div className="space-y-1">
                                <Label className="text-xs">{isRtl ? 'الكمية في عرض الفلاش (الوحدات المخصصة)' : 'Quantity in Flash Sale (Units Allocated)'}</Label>
                                <Input
                                    type="number"
                                    min="1"
                                    max={selectedProductDetail?.stock_quantity && selectedProductDetail.stock_quantity > 0 ? selectedProductDetail.stock_quantity : undefined}
                                    value={addQuantity === 0 ? '' : addQuantity}
                                    onChange={(e) => {
                                        const parsed = e.target.value === '' ? 0 : parseInt(e.target.value, 10);
                                        setAddQuantity(Number.isNaN(parsed) ? 0 : parsed);
                                    }}
                                    onBlur={() => {
                                        if (!addQuantity || addQuantity < 1) setAddQuantity(1);
                                    }}
                                    required
                                    className="text-xs"
                                    placeholder="e.g. 10"
                                />
                                <p className="text-[10px] text-muted-foreground">
                                    {isRtl
                                        ? 'عدد الوحدات التي يمكن للعملاء شراؤها بهذا السعر المخفض.'
                                        : 'Number of units customers can purchase at this discounted flash sale price.'}
                                </p>
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={isAddingProduct}
                                    onClick={closeAddProductModal}
                                >
                                    {isRtl ? 'إلغاء' : 'Cancel'}
                                </Button>
                                <Button
                                    type="submit"
                                    size="sm"
                                    disabled={!selectedProductId || isAddingProduct}
                                    className="font-bold"
                                >
                                    {isAddingProduct ? (isRtl ? 'جاري الإضافة...' : 'Adding...') : (isRtl ? 'إضافة إلى عرض الفلاش' : 'Add to Flash Deal')}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit Flash Sale Modal */}
            <Dialog open={editModal} onOpenChange={(open) => { if (!open && !editForm.processing) setEditModal(false); }}>
                <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader className="border-b border-border/60 pb-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 pe-6">
                            <DialogTitle className="flex items-center gap-2 text-base font-bold text-foreground">
                                <Pencil className="size-5 text-primary" />
                                <span>{isRtl ? 'تعديل تفاصيل عرض الفلاش' : 'Edit Flash Deal Details'}</span>
                            </DialogTitle>
                            <Badge variant="outline" className="font-mono text-xs">
                                ID #{flashDeal.id}
                            </Badge>
                        </div>
                    </DialogHeader>

                        <form onSubmit={handleUpdateSale} className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <Label className="text-xs">{isRtl ? 'العنوان (بالإنجليزية)' : 'Title (English)'}</Label>
                                    <Input
                                        value={editForm.data.title_en}
                                        onChange={(e) => editForm.setData('title_en', e.target.value)}
                                        required
                                        className="text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">{isRtl ? 'العنوان (بالعربية)' : 'Title (Arabic)'}</Label>
                                    <Input
                                        value={editForm.data.title_ar}
                                        onChange={(e) => editForm.setData('title_ar', e.target.value)}
                                        required
                                        className="text-xs text-start"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div className="space-y-1">
                                    <Label className="text-xs">{isRtl ? 'نسبة الخصم %' : 'Discount %'}</Label>
                                    <Input
                                        type="number"
                                        min="1"
                                        max="90"
                                        value={editForm.data.discount_percentage}
                                        onChange={(e) => editForm.setData('discount_percentage', e.target.value)}
                                        required
                                        className="text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">{isRtl ? 'تاريخ ووقت البدء' : 'Starts At'}</Label>
                                    <Input
                                        type="datetime-local"
                                        value={editForm.data.starts_at}
                                        onChange={(e) => editForm.setData('starts_at', e.target.value)}
                                        required
                                        className="text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">{isRtl ? 'تاريخ ووقت الانتهاء' : 'Ends At'}</Label>
                                    <Input
                                        type="datetime-local"
                                        value={editForm.data.ends_at}
                                        onChange={(e) => editForm.setData('ends_at', e.target.value)}
                                        required
                                        className="text-xs"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <Label className="text-xs">{isRtl ? 'رابط صورة البانر (اختياري)' : 'Banner Image URL (Optional)'}</Label>
                                <Input
                                    value={editForm.data.banner}
                                    onChange={(e) => editForm.setData('banner', e.target.value)}
                                    placeholder="https://images.unsplash.com/..."
                                    className="text-xs"
                                />
                            </div>

                            <DialogFooter className="gap-2 pt-2">
                                <Button type="button" variant="outline" size="sm" onClick={() => setEditModal(false)} disabled={editForm.processing}>
                                    {isRtl ? 'إلغاء' : 'Cancel'}
                                </Button>
                                <Button type="submit" size="sm" disabled={editForm.processing} className="font-bold">
                                    {editForm.processing ? (isRtl ? 'جاري الحفظ...' : 'Saving...') : (isRtl ? 'حفظ التعديلات' : 'Save Changes')}
                                </Button>
                            </DialogFooter>
                        </form>
                </DialogContent>
            </Dialog>

            {/* Delete Flash Deal Confirmation */}
            <Dialog open={confirmDeleteDealOpen} onOpenChange={(open) => { if (!open && !isDeletingDeal) setConfirmDeleteDealOpen(false); }}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{isRtl ? 'حذف عرض الفلاش' : 'Delete Flash Deal'}</DialogTitle>
                        <DialogDescription>
                            {isRtl ? 'هل أنت متأكد من حذف هذا العرض نهائياً؟' : 'Are you sure you want to permanently delete this flash deal?'}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button type="button" variant="outline" onClick={() => setConfirmDeleteDealOpen(false)} disabled={isDeletingDeal}>
                            {isRtl ? 'إلغاء' : 'Cancel'}
                        </Button>
                        <Button type="button" variant="destructive" onClick={confirmDeleteDeal} disabled={isDeletingDeal}>
                            {isDeletingDeal ? (isRtl ? 'جاري الحذف...' : 'Deleting...') : (isRtl ? 'تأكيد الحذف' : 'Delete')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Remove Product from Flash Deal Confirmation */}
            <Dialog open={removeTargetProduct !== null} onOpenChange={(open) => { if (!open && !isRemovingProduct) setRemoveTargetProduct(null); }}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{isRtl ? 'إزالة المنتج من العرض' : 'Remove Product from Flash Deal'}</DialogTitle>
                        <DialogDescription>
                            {removeTargetProduct && (
                                isRtl
                                    ? `هل أنت متأكد من إزالة "${typeof removeTargetProduct.name === 'object' ? resolveBilingual(removeTargetProduct.name) : removeTargetProduct.name}" من هذا العرض؟`
                                    : `Are you sure you want to remove "${typeof removeTargetProduct.name === 'object' ? resolveBilingual(removeTargetProduct.name) : removeTargetProduct.name}" from this flash deal?`
                            )}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button type="button" variant="outline" onClick={() => setRemoveTargetProduct(null)} disabled={isRemovingProduct}>
                            {isRtl ? 'إلغاء' : 'Cancel'}
                        </Button>
                        <Button type="button" variant="destructive" onClick={confirmRemoveProduct} disabled={isRemovingProduct}>
                            {isRemovingProduct ? (isRtl ? 'جاري الإزالة...' : 'Removing...') : (isRtl ? 'تأكيد الإزالة' : 'Remove')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </PanelLayout>
    );
}
