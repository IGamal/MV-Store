import React, { useState } from 'react';
import { Head, useForm, router, Link } from '@inertiajs/react';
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
    Plus,
    Trash2,
    Clock,
    Eye,
    Pencil,
    Search,
    Package,
    ArrowUpRight,
} from 'lucide-react';
import { toast } from 'sonner';

interface ProductItem {
    id: number;
    name: { en: string; ar: string } | string;
    price: string | number;
    thumbnail?: string | null;
    stock_quantity?: number;
    pivot?: {
        quantity: number;
    };
}

interface FlashDealItem {
    id: number;
    title: { en: string; ar: string } | string;
    slug: string;
    discount_percentage: string | number;
    starts_at: string;
    ends_at: string;
    is_active: boolean;
    products_count: number;
    total_quantity?: number | string | null;
    products?: ProductItem[];
}

interface AdminFlashDealsProps {
    flashDeals: FlashDealItem[];
    products: ProductItem[];
}

const formatForDateTimeLocal = (dateStr?: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function AdminFlashDeals({ flashDeals = [], products = [] }: AdminFlashDealsProps) {
    const { resolveBilingual, isRtl } = useLocale();
    const { format } = useCurrency();
    const [createModal, setCreateModal] = useState(false);
    const [editingDeal, setEditingDeal] = useState<FlashDealItem | null>(null);
    const [isCreating, setIsCreating] = useState(false);
    const [isUpdating, setIsUpdating] = useState(false);
    const [togglingId, setTogglingId] = useState<number | null>(null);
    const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    // Create Form state
    const [createSearch, setCreateSearch] = useState('');
    const [createQuantities, setCreateQuantities] = useState<Record<number, number>>({});
    const createForm = useForm({
        title_en: '',
        title_ar: '',
        discount_percentage: '20',
        starts_at: formatForDateTimeLocal(new Date().toISOString()),
        ends_at: formatForDateTimeLocal(new Date(Date.now() + 86400000 * 2).toISOString()),
        product_ids: [] as number[],
    });

    // Edit Form state
    const [editSearch, setEditSearch] = useState('');
    const [editQuantities, setEditQuantities] = useState<Record<number, number>>({});
    const [editProductIds, setEditProductIds] = useState<number[]>([]);
    const editForm = useForm({
        title_en: '',
        title_ar: '',
        discount_percentage: '20',
        starts_at: '',
        ends_at: '',
        is_active: true,
    });

    const openEditModal = (deal: FlashDealItem) => {
        setEditingDeal(deal);
        const titleEn = typeof deal.title === 'object' && deal.title ? deal.title.en : String(deal.title || '');
        const titleAr = typeof deal.title === 'object' && deal.title ? deal.title.ar : String(deal.title || '');

        editForm.setData({
            title_en: titleEn,
            title_ar: titleAr,
            discount_percentage: String(deal.discount_percentage),
            starts_at: formatForDateTimeLocal(deal.starts_at),
            ends_at: formatForDateTimeLocal(deal.ends_at),
            is_active: deal.is_active,
        });

        const initialIds: number[] = [];
        const initialQtys: Record<number, number> = {};

        if (deal.products && deal.products.length > 0) {
            deal.products.forEach((p) => {
                initialIds.push(p.id);
                initialQtys[p.id] = p.pivot?.quantity ?? 10;
            });
        }

        setEditProductIds(initialIds);
        setEditQuantities(initialQtys);
        setEditSearch('');
    };

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        if (isCreating) return;
        if (createForm.data.product_ids.length === 0) {
            toast.error(isRtl ? 'اختر منتجاً واحداً على الأقل لعرض الفلاش.' : 'Select at least one product for this flash deal.');
            return;
        }

        const sanitizedQuantities: Record<number, number> = {};
        const payloadProducts = createForm.data.product_ids.map((id) => {
            const qty = Math.max(1, Number(createQuantities[id]) || 10);
            sanitizedQuantities[id] = qty;
            return { id, quantity: qty };
        });

        setIsCreating(true);
        router.post(
            '/admin/flash-deals',
            {
                title_en: createForm.data.title_en,
                title_ar: createForm.data.title_ar,
                discount_percentage: createForm.data.discount_percentage,
                starts_at: createForm.data.starts_at,
                ends_at: createForm.data.ends_at,
                products: payloadProducts,
                product_ids: createForm.data.product_ids,
                product_quantities: sanitizedQuantities,
            },
            {
                preserveScroll: true,
                onSuccess: (page: any) => {
                    if (!page?.props?.flash?.error) {
                        setCreateModal(false);
                        createForm.reset();
                        setCreateQuantities({});
                        setCreateSearch('');
                        toast.success(isRtl ? 'تم إنشاء عرض الفلاش بنجاح.' : 'Flash deal created successfully.');
                    }
                },
                onError: (errs) => {
                    const first = Object.values(errs)[0];
                    if (first) toast.error(String(first));
                },
                onFinish: () => setIsCreating(false),
            }
        );
    };

    const handleUpdate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingDeal || isUpdating) return;

        if (editProductIds.length === 0) {
            toast.error(isRtl ? 'اختر منتجاً واحداً على الأقل لعرض الفلاش.' : 'Select at least one product for this flash deal.');
            return;
        }

        const sanitizedQuantities: Record<number, number> = {};
        const payloadProducts = editProductIds.map((id) => {
            const qty = Math.max(1, Number(editQuantities[id]) || 10);
            sanitizedQuantities[id] = qty;
            return { id, quantity: qty };
        });

        setIsUpdating(true);
        router.put(
            `/admin/flash-deals/${editingDeal.id}`,
            {
                title_en: editForm.data.title_en,
                title_ar: editForm.data.title_ar,
                discount_percentage: editForm.data.discount_percentage,
                starts_at: editForm.data.starts_at,
                ends_at: editForm.data.ends_at,
                is_active: editForm.data.is_active,
                products: payloadProducts,
                product_ids: editProductIds,
                product_quantities: sanitizedQuantities,
            },
            {
                preserveScroll: true,
                onSuccess: (page: any) => {
                    if (!page?.props?.flash?.error) {
                        setEditingDeal(null);
                        toast.success(isRtl ? 'تم تحديث عرض الفلاش بنجاح.' : 'Flash deal updated successfully.');
                    }
                },
                onError: (errs) => {
                    const first = Object.values(errs)[0];
                    if (first) toast.error(String(first));
                },
                onFinish: () => setIsUpdating(false),
            }
        );
    };

    const toggleStatus = (id: number) => {
        if (togglingId === id) return;
        setTogglingId(id);
        router.patch(`/admin/flash-deals/${id}/toggle-status`, {}, {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    toast.success(isRtl ? 'تم تحديث حالة العرض.' : 'Flash deal status updated.');
                }
            },
            onError: () => toast.error(isRtl ? 'فشل تحديث حالة العرض.' : 'Failed to update flash deal status.'),
            onFinish: () => setTogglingId(null),
        });
    };

    const confirmDelete = () => {
        if (!deleteTargetId || isDeleting) return;
        setIsDeleting(true);
        router.delete(`/admin/flash-deals/${deleteTargetId}`, {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    toast.success(isRtl ? 'تم حذف العرض بنجاح.' : 'Flash deal deleted successfully.');
                }
                setDeleteTargetId(null);
            },
            onError: () => toast.error(isRtl ? 'فشل حذف العرض.' : 'Failed to delete flash deal.'),
            onFinish: () => setIsDeleting(false),
        });
    };

    const handleDelete = (id: number) => {
        setDeleteTargetId(id);
    };

    const toggleCreateProductSelection = (id: number) => {
        const current = [...createForm.data.product_ids];
        const idx = current.indexOf(id);
        if (idx > -1) {
            current.splice(idx, 1);
            const copy = { ...createQuantities };
            delete copy[id];
            setCreateQuantities(copy);
        } else {
            current.push(id);
            setCreateQuantities({
                ...createQuantities,
                [id]: 10,
            });
        }
        createForm.setData('product_ids', current);
    };

    const toggleEditProductSelection = (id: number) => {
        const current = [...editProductIds];
        const idx = current.indexOf(id);
        if (idx > -1) {
            current.splice(idx, 1);
            const copy = { ...editQuantities };
            delete copy[id];
            setEditQuantities(copy);
        } else {
            current.push(id);
            setEditQuantities({
                ...editQuantities,
                [id]: 10,
            });
        }
        setEditProductIds(current);
    };

    const filteredCreateProducts = products.filter((p) => {
        const name = typeof p.name === 'object' ? resolveBilingual(p.name) : p.name;
        return name.toLowerCase().includes(createSearch.toLowerCase());
    });

    const filteredEditProducts = products.filter((p) => {
        const name = typeof p.name === 'object' ? resolveBilingual(p.name) : p.name;
        return name.toLowerCase().includes(editSearch.toLowerCase());
    });

    return (
        <PanelLayout variant="admin" title={isRtl ? 'عروض الفلاش والتخفيضات الموقوتة' : 'Flash Deals'}>
            <Head title={isRtl ? 'عروض الفلاش - لوحة الإدارة' : 'Flash Deals - Admin Console'} />

            <div className="space-y-6 max-w-6xl mx-auto pb-12">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <Flame className="size-6 text-red-500" />
                            <span>{isRtl ? 'عروض الفلاش والتخفيضات الموقوتة' : 'Flash Deals & Timed Promotions'}</span>
                        </h1>
                        <p className="text-xs text-muted-foreground mt-1">
                            {isRtl
                                ? 'إدارة عروض الخصم الموقوتة لمنتجات المتاجر مع عدادات تنازلية مباشرة. انقر على عنوان العرض لإدارة المنتجات والكميات المخصصة.'
                                : 'Configure limited-time flash discount events across multiple vendors with live countdown clocks. Click an event title to manage products and sale quantities.'}
                        </p>
                    </div>

                    <Button onClick={() => setCreateModal(true)} size="sm" className="gap-1.5 font-bold shadow-xs">
                        <Plus className="size-4" />
                        <span>{isRtl ? 'إنشاء عرض فلاش جديد' : 'Create Flash Deal'}</span>
                    </Button>
                </div>

                <div className="rounded-2xl border border-border/70 bg-card overflow-x-auto shadow-xs">
                    <table className="w-full text-xs text-start">
                        <thead className="bg-muted/40 border-b border-border/60 text-muted-foreground font-semibold uppercase text-[11px]">
                            <tr>
                                <th className="py-3 px-4 text-start">{isRtl ? 'عنوان الفعالية' : 'Event Title'}</th>
                                <th className="py-3 px-4 text-center">{isRtl ? 'نسبة الخصم' : 'Discount'}</th>
                                <th className="py-3 px-4 text-center">{isRtl ? 'المنتجات والكميات' : 'Catalog Items'}</th>
                                <th className="py-3 px-4 text-center">{isRtl ? 'فترة الصلاحية' : 'Active Window'}</th>
                                <th className="py-3 px-4 text-center">{isRtl ? 'الحالة' : 'Status'}</th>
                                <th className="py-3 px-4 text-end">{isRtl ? 'إجراءات' : 'Actions'}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {flashDeals.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="py-12 text-center text-muted-foreground">
                                        {isRtl
                                            ? 'لا توجد عروض فلاش مضافة حالياً. انقر على إنشاء عرض فلاش جديد للإطلاق.'
                                            : 'No flash deals configured yet. Click Create Flash Deal to launch one.'}
                                    </td>
                                </tr>
                            ) : (
                                flashDeals.map((deal) => {
                                    const title = typeof deal.title === 'object' ? resolveBilingual(deal.title) : deal.title;
                                    const totalQty = deal.total_quantity !== undefined && deal.total_quantity !== null
                                        ? Number(deal.total_quantity)
                                        : null;

                                    return (
                                        <tr key={deal.id} className="hover:bg-muted/20 transition-colors">
                                            <td className="py-3.5 px-4 font-bold text-foreground text-start">
                                                <Link
                                                    href={`/admin/flash-deals/${deal.id}`}
                                                    className="group inline-flex items-center gap-1.5 hover:text-primary transition-colors"
                                                    title={isRtl ? 'عرض تفاصيل الفعالية' : 'View flash sale details'}
                                                >
                                                    <span className="group-hover:underline underline-offset-2">{title}</span>
                                                    <ArrowUpRight className="size-3 text-muted-foreground group-hover:text-primary transition-colors opacity-70 group-hover:opacity-100" />
                                                </Link>
                                                <div className="text-[10px] text-muted-foreground font-mono font-normal">
                                                    /{deal.slug}
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4 text-center font-extrabold text-red-600">
                                                {Number(deal.discount_percentage)}% {isRtl ? 'خصم' : 'OFF'}
                                            </td>
                                            <td className="py-3.5 px-4 text-center">
                                                <span className="font-bold">{deal.products_count} {isRtl ? 'منتج' : 'items'}</span>
                                                {totalQty !== null && (
                                                    <span className="text-[11px] text-muted-foreground block font-mono">
                                                        ({totalQty} {isRtl ? 'كمية مخصصة' : 'allocated qty'})
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3.5 px-4 text-center text-muted-foreground text-[11px]">
                                                {new Date(deal.starts_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')} – {new Date(deal.ends_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')}
                                            </td>
                                            <td className="py-3.5 px-4 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() => toggleStatus(deal.id)}
                                                    className="cursor-pointer"
                                                >
                                                    {deal.is_active ? (
                                                        <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-bold">
                                                            {isRtl ? 'نشط' : 'Active'}
                                                        </Badge>
                                                    ) : (
                                                        <Badge variant="outline" className="bg-muted text-muted-foreground">
                                                            {isRtl ? 'غير نشط' : 'Inactive'}
                                                        </Badge>
                                                    )}
                                                </button>
                                            </td>
                                            <td className="py-3.5 px-4 text-end">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Button
                                                        asChild
                                                        size="sm"
                                                        variant="ghost"
                                                        className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                                                        title={isRtl ? 'عرض التفاصيل والمنتجات' : 'View details & products'}
                                                    >
                                                        <Link href={`/admin/flash-deals/${deal.id}`} aria-label={isRtl ? 'عرض التفاصيل والمنتجات' : 'View details & products'}>
                                                            <Eye className="size-3.5" />
                                                        </Link>
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                                                        title={isRtl ? 'تعديل عرض الفلاش' : 'Edit flash sale'}
                                                        onClick={() => openEditModal(deal)}
                                                    >
                                                        <Pencil className="size-3.5" />
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="h-7 w-7 p-0 text-red-500 hover:text-red-700"
                                                        title={isRtl ? 'حذف عرض الفلاش' : 'Delete flash deal'}
                                                        onClick={() => handleDelete(deal.id)}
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

            {/* Create Flash Deal Modal */}
            <Dialog open={createModal} onOpenChange={(open) => { if (!open && !isCreating) setCreateModal(false); }}>
                <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Flame className="size-5 text-red-500" />
                            <span>{isRtl ? 'إطلاق عرض فلاش جديد' : 'Launch New Flash Deal'}</span>
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            {isRtl ? 'حدد عنوان العرض والفترة والمنتجات والكميات المخصصة.' : 'Set event details, active window, and participating catalog items.'}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleCreate} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <Label className="text-xs">{isRtl ? 'العنوان (بالإنجليزية)' : 'Title (English)'}</Label>
                                    <Input
                                        value={createForm.data.title_en}
                                        onChange={(e) => createForm.setData('title_en', e.target.value)}
                                        placeholder="e.g. Mega Weekend Flash Sale"
                                        required
                                        className="text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">{isRtl ? 'العنوان (بالعربية)' : 'Title (Arabic)'}</Label>
                                    <Input
                                        value={createForm.data.title_ar}
                                        onChange={(e) => createForm.setData('title_ar', e.target.value)}
                                        placeholder="مثال: تخفيضات عطلة نهاية الأسبوع"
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
                                        value={createForm.data.discount_percentage}
                                        onChange={(e) => createForm.setData('discount_percentage', e.target.value)}
                                        required
                                        className="text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">{isRtl ? 'تاريخ ووقت البدء' : 'Starts At'}</Label>
                                    <Input
                                        type="datetime-local"
                                        value={createForm.data.starts_at}
                                        onChange={(e) => createForm.setData('starts_at', e.target.value)}
                                        required
                                        className="text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">{isRtl ? 'تاريخ ووقت الانتهاء' : 'Ends At'}</Label>
                                    <Input
                                        type="datetime-local"
                                        value={createForm.data.ends_at}
                                        onChange={(e) => createForm.setData('ends_at', e.target.value)}
                                        required
                                        className="text-xs"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label className="text-xs">
                                        {isRtl
                                            ? `تحديد المنتجات وتعيين الكميات (${createForm.data.product_ids.length} محدد)`
                                            : `Select Products & Set Quantity (${createForm.data.product_ids.length} selected)`}
                                    </Label>
                                    <div className="relative w-48">
                                        <Search className="size-3.5 absolute start-2 top-2.5 text-muted-foreground" />
                                        <Input
                                            type="text"
                                            placeholder={isRtl ? 'تصفية المنتجات...' : 'Filter products...'}
                                            value={createSearch}
                                            onChange={(e) => setCreateSearch(e.target.value)}
                                            className="h-8 text-xs ps-7"
                                        />
                                    </div>
                                </div>

                                <div className="max-h-60 overflow-y-auto border border-border/60 rounded-xl p-2 divide-y divide-border/40 text-xs bg-muted/10">
                                    {filteredCreateProducts.length === 0 ? (
                                        <div className="py-6 text-center text-muted-foreground">
                                            {isRtl ? 'لا توجد منتجات منشورة تطابق البحث.' : 'No published products found matching query.'}
                                        </div>
                                    ) : (
                                        filteredCreateProducts.map((p) => {
                                            const isChecked = createForm.data.product_ids.includes(p.id);
                                            const pName = typeof p.name === 'object' ? resolveBilingual(p.name) : p.name;
                                            const qty = createQuantities[p.id] ?? 10;

                                            return (
                                                <div
                                                    key={p.id}
                                                    className={`flex items-center gap-3 p-2 rounded-lg transition-colors ${
                                                        isChecked ? 'bg-primary/5 border border-primary/20' : 'hover:bg-muted/40'
                                                    }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        id={`create-p-${p.id}`}
                                                        checked={isChecked}
                                                        onChange={() => toggleCreateProductSelection(p.id)}
                                                        className="rounded border-input text-primary focus:ring-primary size-4 cursor-pointer"
                                                    />

                                                    <div className="size-8 rounded-md bg-muted border border-border/60 overflow-hidden shrink-0 flex items-center justify-center">
                                                        {p.thumbnail ? (
                                                            <img src={p.thumbnail} alt="" className="size-full object-cover" />
                                                        ) : (
                                                            <Package className="size-4 text-muted-foreground/50" />
                                                        )}
                                                    </div>

                                                    <label
                                                        htmlFor={`create-p-${p.id}`}
                                                        className="font-semibold text-foreground flex-1 truncate cursor-pointer"
                                                    >
                                                        {pName}
                                                        <span className="block text-[10px] text-muted-foreground font-normal">
                                                            {isRtl ? 'المخزون المتاح: ' : 'Stock: '}{p.stock_quantity ?? 'N/A'} {isRtl ? 'وحدة' : 'units'}
                                                        </span>
                                                    </label>

                                                    <span className="font-mono text-muted-foreground text-xs shrink-0">
                                                        {format(p.price)}
                                                    </span>

                                                    {isChecked && (
                                                        <div className="flex items-center gap-1.5 shrink-0 bg-background border border-border rounded-lg px-2 py-1">
                                                            <span className="text-[10px] text-muted-foreground uppercase font-bold">
                                                                {isRtl ? 'الكمية:' : 'Qty:'}
                                                            </span>
                                                            <Input
                                                                type="number"
                                                                min="1"
                                                                max={p.stock_quantity && p.stock_quantity > 0 ? p.stock_quantity : undefined}
                                                                value={qty === 0 ? '' : qty}
                                                                onChange={(e) => {
                                                                    const parsed = e.target.value === '' ? 0 : parseInt(e.target.value, 10);
                                                                    setCreateQuantities({
                                                                        ...createQuantities,
                                                                        [p.id]: Number.isNaN(parsed) ? 0 : parsed,
                                                                    });
                                                                }}
                                                                onBlur={() => {
                                                                    if (!createQuantities[p.id] || createQuantities[p.id] < 1) {
                                                                        setCreateQuantities({ ...createQuantities, [p.id]: 1 });
                                                                    }
                                                                }}
                                                                className="w-16 h-6 text-xs text-center font-bold px-1"
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>

                            <DialogFooter className="gap-2 pt-2">
                                <Button type="button" variant="outline" size="sm" onClick={() => setCreateModal(false)} disabled={isCreating}>
                                    {isRtl ? 'إلغاء' : 'Cancel'}
                                </Button>
                                <Button type="submit" size="sm" disabled={isCreating} className="font-bold">
                                    {isCreating ? (isRtl ? 'جاري الإطلاق...' : 'Launching...') : (isRtl ? 'إطلاق عرض الفلاش' : 'Launch Flash Deal')}
                                </Button>
                            </DialogFooter>
                        </form>
                </DialogContent>
            </Dialog>

            {/* Edit Flash Deal Modal */}
            <Dialog open={editingDeal !== null} onOpenChange={(open) => { if (!open && !isUpdating) setEditingDeal(null); }}>
                <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                    {editingDeal && (
                        <>
                        <DialogHeader className="border-b border-border/60 pb-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 pe-6">
                                <DialogTitle className="flex items-center gap-2 text-base font-bold text-foreground">
                                    <Pencil className="size-5 text-primary" />
                                    <span>{isRtl ? 'تعديل عرض الفلاش' : 'Edit Flash Deal'}</span>
                                </DialogTitle>
                                <Badge variant="outline" className="font-mono text-xs">
                                    ID #{editingDeal.id}
                                </Badge>
                            </div>
                        </DialogHeader>

                        <form onSubmit={handleUpdate} className="space-y-4">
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

                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label className="text-xs">
                                        {isRtl
                                            ? `المنتجات والكميات المخصصة (${editProductIds.length} محدد)`
                                            : `Included Products & Sale Quantities (${editProductIds.length} selected)`}
                                    </Label>
                                    <div className="relative w-48">
                                        <Search className="size-3.5 absolute start-2 top-2.5 text-muted-foreground" />
                                        <Input
                                            type="text"
                                            placeholder={isRtl ? 'تصفية المنتجات...' : 'Filter products...'}
                                            value={editSearch}
                                            onChange={(e) => setEditSearch(e.target.value)}
                                            className="h-8 text-xs ps-7"
                                        />
                                    </div>
                                </div>

                                <div className="max-h-60 overflow-y-auto border border-border/60 rounded-xl p-2 divide-y divide-border/40 text-xs bg-muted/10">
                                    {filteredEditProducts.length === 0 ? (
                                        <div className="py-6 text-center text-muted-foreground">
                                            {isRtl ? 'لا توجد منتجات مطابقة للبحث.' : 'No products found matching query.'}
                                        </div>
                                    ) : (
                                        filteredEditProducts.map((p) => {
                                            const isChecked = editProductIds.includes(p.id);
                                            const pName = typeof p.name === 'object' ? resolveBilingual(p.name) : p.name;
                                            const qty = editQuantities[p.id] ?? 10;

                                            return (
                                                <div
                                                    key={p.id}
                                                    className={`flex items-center gap-3 p-2 rounded-lg transition-colors ${
                                                        isChecked ? 'bg-primary/5 border border-primary/20' : 'hover:bg-muted/40'
                                                    }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        id={`edit-p-${p.id}`}
                                                        checked={isChecked}
                                                        onChange={() => toggleEditProductSelection(p.id)}
                                                        className="rounded border-input text-primary focus:ring-primary size-4 cursor-pointer"
                                                    />

                                                    <div className="size-8 rounded-md bg-muted border border-border/60 overflow-hidden shrink-0 flex items-center justify-center">
                                                        {p.thumbnail ? (
                                                            <img src={p.thumbnail} alt="" className="size-full object-cover" />
                                                        ) : (
                                                            <Package className="size-4 text-muted-foreground/50" />
                                                        )}
                                                    </div>

                                                    <label
                                                        htmlFor={`edit-p-${p.id}`}
                                                        className="font-semibold text-foreground flex-1 truncate cursor-pointer"
                                                    >
                                                        {pName}
                                                        <span className="block text-[10px] text-muted-foreground font-normal">
                                                            {isRtl ? 'المخزون المتاح: ' : 'Stock: '}{p.stock_quantity ?? 'N/A'} {isRtl ? 'وحدة' : 'units'}
                                                        </span>
                                                    </label>

                                                    <span className="font-mono text-muted-foreground text-xs shrink-0">
                                                        {format(p.price)}
                                                    </span>

                                                    {isChecked && (
                                                        <div className="flex items-center gap-1.5 shrink-0 bg-background border border-border rounded-lg px-2 py-1">
                                                            <span className="text-[10px] text-muted-foreground uppercase font-bold">
                                                                {isRtl ? 'الكمية:' : 'Qty:'}
                                                            </span>
                                                            <Input
                                                                type="number"
                                                                min="1"
                                                                max={p.stock_quantity && p.stock_quantity > 0 ? p.stock_quantity : undefined}
                                                                value={qty === 0 ? '' : qty}
                                                                onChange={(e) => {
                                                                    const parsed = e.target.value === '' ? 0 : parseInt(e.target.value, 10);
                                                                    setEditQuantities({
                                                                        ...editQuantities,
                                                                        [p.id]: Number.isNaN(parsed) ? 0 : parsed,
                                                                    });
                                                                }}
                                                                onBlur={() => {
                                                                    if (!editQuantities[p.id] || editQuantities[p.id] < 1) {
                                                                        setEditQuantities({ ...editQuantities, [p.id]: 1 });
                                                                    }
                                                                }}
                                                                className="w-16 h-6 text-xs text-center font-bold px-1"
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>

                            <DialogFooter className="gap-2 pt-2">
                                <Button type="button" variant="outline" size="sm" onClick={() => setEditingDeal(null)} disabled={isUpdating}>
                                    {isRtl ? 'إلغاء' : 'Cancel'}
                                </Button>
                                <Button type="submit" size="sm" disabled={isUpdating} className="font-bold">
                                    {isUpdating ? (isRtl ? 'جاري الحفظ...' : 'Saving...') : (isRtl ? 'حفظ التغييرات' : 'Save Changes')}
                                </Button>
                            </DialogFooter>
                        </form>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            {/* Delete Flash Deal Confirmation */}
            <Dialog open={deleteTargetId !== null} onOpenChange={(open) => { if (!open && !isDeleting) setDeleteTargetId(null); }}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{isRtl ? 'حذف عرض الفلاش' : 'Delete Flash Deal'}</DialogTitle>
                        <DialogDescription>
                            {isRtl ? 'هل أنت متأكد من حذف هذا العرض نهائياً؟' : 'Are you sure you want to permanently delete this flash deal?'}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button type="button" variant="outline" onClick={() => setDeleteTargetId(null)} disabled={isDeleting}>
                            {isRtl ? 'إلغاء' : 'Cancel'}
                        </Button>
                        <Button type="button" variant="destructive" onClick={confirmDelete} disabled={isDeleting}>
                            {isDeleting ? (isRtl ? 'جاري الحذف...' : 'Deleting...') : (isRtl ? 'تأكيد الحذف' : 'Delete')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </PanelLayout>
    );
}
