import { useState } from 'react';
import { Head, useForm, router, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { useTableSort } from '@/hooks/use-table-sort';
import { SortableHeader } from '@/components/ui/sortable-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    ProductVariantsManager,
    type ProductVariantsState,
    type GalleryImageItem,
} from '@/components/product-variants-manager';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Plus, Edit2, Trash2, CheckCircle2, XCircle, Package, ExternalLink, Clock, Store, Palette, HardDrive, Ruler, Image as ImageIcon, Download, Upload, FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';

interface ProductItem {
    id: number;
    name: { en: string; ar: string };
    slug: string;
    description: { en: string; ar: string };
    short_description?: { en: string; ar: string };
    sku: string;
    price: string;
    compare_at_price?: string | null;
    stock_quantity: number;
    status: 'draft' | 'published' | 'declined' | 'active';
    created_at?: string;
    store_id?: number;
    store?: { id: number; name: { en: string; ar: string }; slug: string };
    category_id: number;
    brand_id?: number | null;
    category?: { id: number; name: { en: string; ar: string } };
    brand?: { id: number; name: { en: string; ar: string } };
    images?: Array<{ id: number; image_path: string; variant_color?: string | null; is_primary: boolean; order?: number }>;
    variants?: {
        colors?: Array<{ name: { en: string; ar: string }; value: string; hex?: string; image?: string }>;
        sizes?: Array<{ name: { en: string; ar: string }; value: string; price_diff?: number }>;
        configurations?: Array<{ name: { en: string; ar: string }; value: string; price_diff?: number }>;
    } | null;
}

interface VendorProductsProps {
    products: ProductItem[];
    categories: Array<{ id: number; name: { en: string; ar: string } }>;
    brands: Array<{ id: number; name: { en: string; ar: string } }>;
    stores?: Array<{ id: number; name: { en: string; ar: string }; slug: string; status: string; products_count?: number }>;
    store?: { id: number; name: { en: string; ar: string }; slug?: string };
    selectedStoreId?: number | null;
}

export default function VendorProducts({
    products = [],
    categories = [],
    brands = [],
    stores = [],
    store,
    selectedStoreId = null,
}: VendorProductsProps) {
    const { t, resolveBilingual, isRtl } = useLocale();
    const { format } = useCurrency();
    const [modalOpen, setModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
    const [importModalOpen, setImportModalOpen] = useState(false);
    const [importFile, setImportFile] = useState<File | null>(null);
    const [isImporting, setIsImporting] = useState(false);
    const [deleteId, setDeleteId] = useState<number | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isSubmittingStatusId, setIsSubmittingStatusId] = useState<number | null>(null);

    const availableStores: Array<{ id: number; name: { en: string; ar: string }; slug?: string; status?: string; products_count?: number }> =
        stores && stores.length > 0 ? stores : (store ? [store] : []);

    const { sortedItems, sortKey, sortDirection, handleSort } = useTableSort<ProductItem>(products, {
        defaultKey: 'created_at',
        defaultDirection: 'desc',
        selectors: {
            created_at: (p) => (p.created_at ? new Date(p.created_at).getTime() : p.id),
            price: (p) => Number(p.price),
            stock_quantity: (p) => Number(p.stock_quantity),
            'category.name': (p) => (p.category ? resolveBilingual(p.category.name) : ''),
        },
    });

    const form = useForm({
        store_id: selectedStoreId ? String(selectedStoreId) : (availableStores.length > 0 ? String(availableStores[0].id) : ''),
        name_en: '',
        name_ar: '',
        description_en: '',
        description_ar: '',
        short_description_en: '',
        short_description_ar: '',
        category_id: '',
        brand_id: '',
        sku: '',
        price: '',
        compare_at_price: '',
        stock_quantity: 10,
        status: 'draft',
        gallery_images: [] as GalleryImageItem[],
        variants: {
            colors: [],
            sizes: [],
            configurations: [],
        } as ProductVariantsState,
    });

    const openCreate = () => {
        setEditingProduct(null);
        form.clearErrors();
        form.setData({
            store_id: selectedStoreId ? String(selectedStoreId) : (availableStores.length > 0 ? String(availableStores[0].id) : ''),
            name_en: '',
            name_ar: '',
            description_en: '',
            description_ar: '',
            short_description_en: '',
            short_description_ar: '',
            category_id: categories.length > 0 ? String(categories[0].id) : '',
            brand_id: '',
            sku: `SKU-${Date.now().toString().slice(-6)}`,
            price: '',
            compare_at_price: '',
            stock_quantity: 10,
            status: 'draft',
            gallery_images: [],
            variants: {
                colors: [],
                sizes: [],
                configurations: [],
            },
        });
        setModalOpen(true);
    };

    const openEdit = (product: ProductItem) => {
        setEditingProduct(product);
        form.clearErrors();
        const rawImages: GalleryImageItem[] = (product.images || []).map((img) => ({
            id: img.id,
            image_path: img.image_path,
            variant_color: img.variant_color || '',
            is_primary: !!img.is_primary,
        }));

        const rawColors = (product.variants?.colors || []).map((c) => ({
            name_en: c.name?.en || c.value,
            name_ar: c.name?.ar || c.name?.en || c.value,
            value: c.value,
            hex: c.hex || '#111827',
            image: c.image || '',
        }));

        const rawSizes = (product.variants?.sizes || []).map((s) => ({
            name_en: s.name?.en || s.value,
            name_ar: s.name?.ar || s.name?.en || s.value,
            value: s.value,
            price_diff: s.price_diff ?? 0,
        }));

        const rawConfigs = (product.variants?.configurations || []).map((cfg) => ({
            name_en: cfg.name?.en || cfg.value,
            name_ar: cfg.name?.ar || cfg.name?.en || cfg.value,
            value: cfg.value,
            price_diff: cfg.price_diff ?? 0,
        }));

        form.setData({
            store_id: product.store_id ? String(product.store_id) : (product.store?.id ? String(product.store.id) : (availableStores[0] ? String(availableStores[0].id) : '')),
            name_en: product.name?.en || '',
            name_ar: product.name?.ar || '',
            description_en: product.description?.en || '',
            description_ar: product.description?.ar || '',
            short_description_en: product.short_description?.en || '',
            short_description_ar: product.short_description?.ar || '',
            category_id: String(product.category_id),
            brand_id: product.brand_id ? String(product.brand_id) : '',
            sku: product.sku,
            price: String(product.price),
            compare_at_price: product.compare_at_price ? String(product.compare_at_price) : '',
            stock_quantity: product.stock_quantity,
            status: product.status,
            gallery_images: rawImages,
            variants: {
                colors: rawColors,
                sizes: rawSizes,
                configurations: rawConfigs,
            },
        });
        setModalOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingProduct) {
            form.put(`/vendor/products/${editingProduct.id}`, {
                onSuccess: (p: any) => {
                    if (!p?.props?.flash?.error) setModalOpen(false);
                },
                onError: () => toast.error(isRtl ? 'يرجى التحقق من بيانات المنتج.' : 'Please verify the product details.'),
            });
        } else {
            form.post('/vendor/products', {
                onSuccess: (p: any) => {
                    if (!p?.props?.flash?.error) {
                        setModalOpen(false);
                        form.reset();
                    }
                },
                onError: () => toast.error(isRtl ? 'يرجى التحقق من بيانات المنتج.' : 'Please verify the product details.'),
            });
        }
    };

    const handleDelete = (id: number) => {
        setDeleteId(id);
    };

    const confirmDelete = () => {
        if (!deleteId || isDeleting) return;
        setIsDeleting(true);
        router.delete(`/vendor/products/${deleteId}`, {
            preserveScroll: true,
            onSuccess: () => setDeleteId(null),
            onError: () => toast.error(isRtl ? 'تعذّر حذف المنتج.' : 'Failed to delete product.'),
            onFinish: () => setIsDeleting(false),
        });
    };

    return (
        <PanelLayout variant="vendor" title={isRtl ? 'منتجاتي' : 'My Products'}>
            <Head title={isRtl ? 'المنتجات - بوابة التاجر' : 'Products - Vendor Portal'} />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <Package className="size-6 text-primary" />
                            <span>{t('panel.products')}</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            {isRtl
                                ? 'إنشاء وتحديث وإدارة المنتجات عبر متاجرك. تعيين المنتجات لأي من متاجرك المستقلة.'
                                : 'Create, update, and manage products across your storefronts. Assign products to any of your stores.'}
                        </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                        <a
                            href="/vendor/products-export-csv"
                            className="inline-flex items-center justify-center h-9 px-3 text-xs font-semibold rounded-md border border-input bg-card hover:bg-accent hover:text-accent-foreground gap-1.5 transition-colors shadow-xs"
                            title={isRtl ? 'تصدير الكتالوج إلى CSV' : 'Export Catalog to CSV'}
                        >
                            <Download className="size-4 text-emerald-600 dark:text-emerald-400" />
                            <span>{isRtl ? 'تصدير CSV' : 'Export CSV'}</span>
                        </a>

                        <Button
                            variant="outline"
                            size="sm"
                            className="h-9 gap-1.5 font-semibold text-xs"
                            onClick={() => setImportModalOpen(true)}
                        >
                            <Upload className="size-4 text-primary" />
                            <span>{isRtl ? 'استيراد CSV' : 'Import CSV'}</span>
                        </Button>

                        <Button variant="outline" size="sm" asChild className="h-9 gap-1.5 font-semibold">
                            <Link href="/vendor/stores">
                                <Store className="size-4" />
                                <span>{t('panel.my_stores', isRtl ? 'متاجري' : 'My Stores')}</span>
                            </Link>
                        </Button>

                        <Button onClick={openCreate} className="h-9 gap-1.5 font-semibold shadow-xs">
                            <Plus className="size-4" />
                            <span>{t('action.add_product')}</span>
                        </Button>
                    </div>
                </div>

                {/* Multi-Storefront Filter Pills */}
                {availableStores.length > 1 && (
                    <div className="flex items-center gap-2 flex-wrap bg-card border border-border/70 p-3 rounded-2xl shadow-xs">
                        <span className="text-xs font-semibold text-muted-foreground px-2">
                            {isRtl ? 'تصفية حسب المتجر:' : 'Filter by Storefront:'}
                        </span>
                        <Button
                            size="sm"
                            variant={!selectedStoreId ? 'default' : 'outline'}
                            asChild
                            className="h-8 text-xs rounded-xl"
                        >
                            <Link href="/vendor/products">
                                <span>{isRtl ? 'جميع المتاجر' : 'All Stores'}</span>
                                <span className="ms-1.5 text-[10px] opacity-80">({products.length})</span>
                            </Link>
                        </Button>
                        {availableStores.map((s) => {
                            const isSelected = selectedStoreId === s.id;
                            const title = resolveBilingual(s.name);
                            return (
                                <Button
                                    key={s.id}
                                    size="sm"
                                    variant={isSelected ? 'default' : 'outline'}
                                    asChild
                                    className="h-8 text-xs rounded-xl gap-1.5"
                                >
                                    <Link href={`/vendor/products?store_id=${s.id}`}>
                                        <Store className="size-3" />
                                        <span>{title}</span>
                                        {s.products_count !== undefined && (
                                            <span className="ms-1 text-[10px] opacity-80">({s.products_count})</span>
                                        )}
                                    </Link>
                                </Button>
                            );
                        })}
                    </div>
                )}

                {/* Table */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-start">
                            <thead className="bg-muted/50 border-b border-border/70 text-muted-foreground font-semibold uppercase tracking-wider">
                                <tr>
                                    <SortableHeader
                                        sortKey="name.en"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        {t('field.title_en')}
                                    </SortableHeader>
                                    <SortableHeader
                                        sortKey="name.ar"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        {t('field.title_ar')}
                                    </SortableHeader>
                                    <th className="py-3.5 px-4 text-start font-semibold text-muted-foreground uppercase tracking-wider">
                                        {isRtl ? 'المتجر' : 'Storefront'}
                                    </th>
                                    <SortableHeader
                                        sortKey="category.name"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        {t('field.category')}
                                    </SortableHeader>
                                    <SortableHeader
                                        sortKey="price"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        {t('field.price')}
                                    </SortableHeader>
                                    <SortableHeader
                                        sortKey="stock_quantity"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        {t('field.stock')}
                                    </SortableHeader>
                                    <SortableHeader
                                        sortKey="status"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        {t('action.status')}
                                    </SortableHeader>
                                    <SortableHeader
                                        sortKey="created_at"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        {isRtl ? 'تاريخ الإضافة' : 'Date Added'}
                                    </SortableHeader>
                                    <th className="py-3.5 px-4 text-end">{t('action.actions')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {sortedItems.length === 0 ? (
                                    <tr>
                                        <td colSpan={9} className="py-8 text-center text-muted-foreground">
                                            {isRtl ? 'لا توجد منتجات في متجرك بعد. انقر على إضافة منتج لإنشاء أول عنصر!' : 'No products in your store yet. Click Add Product to create your first item!'}
                                        </td>
                                    </tr>
                                ) : (
                                    sortedItems.map((p) => {
                                        const thumb = p.images?.find((img) => img.is_primary)?.image_path || p.images?.[0]?.image_path;
                                        return (
                                        <tr key={p.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-3.5 px-4 font-semibold text-foreground">
                                                <div className="flex items-center gap-3">
                                                    {thumb ? (
                                                        <img
                                                            src={thumb}
                                                            alt={p.name?.en}
                                                            className="size-10 rounded-xl object-cover border border-border/60 shrink-0 shadow-xs"
                                                            onError={(e) => {
                                                                (e.target as HTMLImageElement).style.display = 'none';
                                                            }}
                                                        />
                                                    ) : (
                                                        <div className="size-10 rounded-xl bg-muted/60 border border-border/60 flex items-center justify-center shrink-0 text-muted-foreground/50">
                                                            <Package className="size-5" />
                                                        </div>
                                                    )}
                                                    <div className="min-w-0">
                                                        {p.status === 'published' ? (
                                                            <Link
                                                                href={`/products/${p.slug}`}
                                                                className="inline-flex items-center gap-1.5 hover:text-primary transition-colors group truncate max-w-xs"
                                                                title={isRtl ? 'عرض صفحة المنتج العامة' : 'View product storefront'}
                                                            >
                                                                <span className="truncate">{p.name?.en}</span>
                                                                <ExternalLink className="size-3 text-muted-foreground group-hover:text-primary opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 transition-opacity shrink-0" />
                                                            </Link>
                                                        ) : (
                                                            <span className="truncate block max-w-xs text-foreground" title={isRtl ? 'المنتج غير منشور للعامة بعد' : 'Unpublished (only visible after admin approval)'}>
                                                                {p.name?.en}
                                                            </span>
                                                        )}
                                                        <div className="text-[10px] text-muted-foreground font-normal">
                                                            SKU: {p.sku}
                                                        </div>
                                                        <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                                                            {p.variants?.colors && p.variants.colors.length > 0 && (
                                                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400">
                                                                    {p.variants.colors.length} {isRtl ? 'ألوان' : 'colors'}
                                                                </span>
                                                            )}
                                                            {p.variants?.configurations && p.variants.configurations.length > 0 && (
                                                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400">
                                                                    {p.variants.configurations.length} {isRtl ? 'مواصفات' : 'specs'}
                                                                </span>
                                                            )}
                                                            {p.variants?.sizes && p.variants.sizes.length > 0 && (
                                                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                                                    {p.variants.sizes.length} {isRtl ? 'مقاسات' : 'sizes'}
                                                                </span>
                                                            )}
                                                            {p.images && p.images.length > 1 && (
                                                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-muted text-muted-foreground">
                                                                    {p.images.length} {isRtl ? 'صور' : 'photos'}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4 font-arabic font-medium">
                                                {p.name?.ar}
                                            </td>
                                            <td className="py-3.5 px-4 font-medium text-foreground">
                                                {p.store ? (
                                                    <Link
                                                        href={`/stores/${p.store.slug}`}
                                                        className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline font-semibold"
                                                        title={isRtl ? 'عرض واجهة المتجر' : 'View storefront'}
                                                    >
                                                        <Store className="size-3 text-muted-foreground" />
                                                        <span>{resolveBilingual(p.store.name)}</span>
                                                    </Link>
                                                ) : (
                                                    <span className="text-muted-foreground">—</span>
                                                )}
                                            </td>
                                            <td className="py-3.5 px-4 text-muted-foreground font-medium">
                                                {p.category ? resolveBilingual(p.category.name) : '—'}
                                            </td>
                                            <td className="py-3.5 px-4 font-bold text-foreground">
                                                {format(p.price)}
                                            </td>
                                            <td className="py-3.5 px-4 font-medium">
                                                {p.stock_quantity}
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <span
                                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                                        p.status === 'published' || p.status === 'active'
                                                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                                            : p.status === 'declined'
                                                            ? 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
                                                            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                                    }`}
                                                >
                                                    {p.status === 'published' || p.status === 'active' ? (
                                                        <>
                                                            <CheckCircle2 className="size-3" />
                                                            <span>{isRtl ? 'منشور' : 'Published'}</span>
                                                        </>
                                                    ) : p.status === 'declined' ? (
                                                        <>
                                                            <XCircle className="size-3" />
                                                            <span>{isRtl ? 'مرفوض' : 'Declined'}</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Clock className="size-3" />
                                                            <span>{isRtl ? 'مسودة (قيد المراجعة)' : 'Draft (Under Review)'}</span>
                                                        </>
                                                    )}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-muted-foreground whitespace-nowrap text-[11px]">
                                                {p.created_at ? new Date(p.created_at).toLocaleDateString() : '—'}
                                            </td>
                                            <td className="py-3.5 px-4 text-end">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => openEdit(p)}
                                                        className="h-8 w-8 p-0"
                                                        title={t('action.edit')}
                                                        aria-label={t('action.edit')}
                                                    >
                                                        <Edit2 className="size-3.5 text-foreground" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleDelete(p.id)}
                                                        className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
                                                        title={t('action.delete')}
                                                        aria-label={t('action.delete')}
                                                    >
                                                        <Trash2 className="size-3.5" />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ); })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Bilingual Product Dialog */}
            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="sm:max-w-4xl max-h-[92vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>
                            {editingProduct ? t('action.edit') : t('action.add_product')}
                        </DialogTitle>
                        <DialogDescription>
                            {isRtl
                                ? 'أدخل العنوان والوصف باللغتين العربية والإنجليزية، المواصفات الفنية، صور المعرض، وخيارات المواصفات والمقاسات.'
                                : 'Provide both English and Arabic titles, specifications, multiple gallery photos, and interactive variant options.'}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                        {/* Storefront Selector & Multi-Store Assignment */}
                        {availableStores.length > 0 && (
                            <div className="space-y-2 p-3.5 rounded-xl border border-primary/20 bg-primary/5">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="p_store" className="font-bold flex items-center gap-1.5 text-foreground text-xs">
                                        <Store className="size-3.5 text-primary" />
                                        <span>{isRtl ? 'المتجر المنشور فيه المنتج *' : 'Target Storefront *'}</span>
                                    </Label>
                                    <a
                                        href="/vendor/stores?action=create"
                                        className="text-[11px] text-primary hover:underline font-semibold flex items-center gap-1"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <Plus className="size-3" />
                                        <span>{isRtl ? 'إنشاء متجر جديد' : 'Create New Storefront'}</span>
                                    </a>
                                </div>
                                <select
                                    id="p_store"
                                    className="w-full rounded-md border border-input bg-background p-2.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring font-medium"
                                    value={form.data.store_id}
                                    onChange={(e) => form.setData('store_id', e.target.value)}
                                    required
                                >
                                    {availableStores.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {resolveBilingual(s.name)} ({s.slug})
                                        </option>
                                    ))}
                                </select>
                                <p className="text-[10px] text-muted-foreground">
                                    {isRtl
                                        ? 'اختر واجهة المتجر التي ستعرض هذا المنتج وتبيعه للعملاء.'
                                        : 'Select which storefront catalog will display and sell this product.'}
                                </p>
                                {form.errors.store_id && (
                                    <p className="text-[11px] text-destructive">{form.errors.store_id}</p>
                                )}
                            </div>
                        )}

                        {/* Multiple Photos Gallery & Variant Options Manager */}
                        <ProductVariantsManager
                            variants={form.data.variants}
                            galleryImages={form.data.gallery_images}
                            onChangeVariants={(v) => form.setData('variants', v)}
                            onChangeGalleryImages={(imgs) => form.setData('gallery_images', imgs)}
                        />

                        {/* 2 Title Fields: English & Arabic */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="p_name_en">{t('field.title_en')}</Label>
                                <Input
                                    id="p_name_en"
                                    value={form.data.name_en}
                                    onChange={(e) => form.setData('name_en', e.target.value)}
                                    placeholder="e.g. Wireless Noise Cancelling Headphones"
                                    required
                                />
                                {form.errors.name_en && (
                                    <p className="text-[11px] text-destructive">{form.errors.name_en}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="p_name_ar">{t('field.title_ar')}</Label>
                                <Input
                                    id="p_name_ar"
                                    dir="rtl"
                                    value={form.data.name_ar}
                                    onChange={(e) => form.setData('name_ar', e.target.value)}
                                    placeholder="مثال: سماعات رأس لاسلكية عازلة للضوضاء"
                                    required
                                />
                                {form.errors.name_ar && (
                                    <p className="text-[11px] text-destructive">{form.errors.name_ar}</p>
                                )}
                            </div>
                        </div>

                        {/* 2 Description Fields: English & Arabic */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="p_desc_en">{t('field.desc_en')}</Label>
                                <textarea
                                    id="p_desc_en"
                                    rows={3}
                                    className="w-full rounded-md border border-input bg-background p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                                    value={form.data.description_en}
                                    onChange={(e) => form.setData('description_en', e.target.value)}
                                    placeholder="Detailed product specifications..."
                                    required
                                />
                                {form.errors.description_en && (
                                    <p className="text-[11px] text-destructive">{form.errors.description_en}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="p_desc_ar">{t('field.desc_ar')}</Label>
                                <textarea
                                    id="p_desc_ar"
                                    dir="rtl"
                                    rows={3}
                                    className="w-full rounded-md border border-input bg-background p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                                    value={form.data.description_ar}
                                    onChange={(e) => form.setData('description_ar', e.target.value)}
                                    placeholder="المواصفات والتفاصيل باللغة العربية..."
                                    required
                                />
                                {form.errors.description_ar && (
                                    <p className="text-[11px] text-destructive">{form.errors.description_ar}</p>
                                )}
                            </div>
                        </div>

                        {/* Category & Brand */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="p_category">{t('field.category')}</Label>
                                <select
                                    id="p_category"
                                    className="w-full rounded-md border border-input bg-background p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                                    value={form.data.category_id}
                                    onChange={(e) => form.setData('category_id', e.target.value)}
                                    required
                                >
                                    <option value="">{isRtl ? 'اختر القسم' : 'Select Category'}</option>
                                    {categories.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {resolveBilingual(c.name)}
                                        </option>
                                    ))}
                                </select>
                                {form.errors.category_id && (
                                    <p className="text-[11px] text-destructive">{form.errors.category_id}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="p_brand">{t('field.brand')} ({isRtl ? 'اختياري' : 'Optional'})</Label>
                                <select
                                    id="p_brand"
                                    className="w-full rounded-md border border-input bg-background p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                                    value={form.data.brand_id}
                                    onChange={(e) => form.setData('brand_id', e.target.value)}
                                >
                                    <option value="">{isRtl ? 'بدون علامة تجارية / عام' : 'None / Generic'}</option>
                                    {brands.map((b) => (
                                        <option key={b.id} value={b.id}>
                                            {resolveBilingual(b.name)}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Price, Stock & SKU */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="p_price">{t('field.price')}</Label>
                                <Input
                                    id="p_price"
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    value={form.data.price}
                                    onChange={(e) => form.setData('price', e.target.value)}
                                    placeholder="99.99"
                                    required
                                />
                                {form.errors.price && (
                                    <p className="text-[11px] text-destructive">{form.errors.price}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="p_stock">{t('field.stock')}</Label>
                                <Input
                                    id="p_stock"
                                    type="number"
                                    min="0"
                                    value={form.data.stock_quantity}
                                    onChange={(e) => form.setData('stock_quantity', Number(e.target.value))}
                                    required
                                />
                                {form.errors.stock_quantity && (
                                    <p className="text-[11px] text-destructive">{form.errors.stock_quantity}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="p_sku">{t('field.sku')}</Label>
                                <Input
                                    id="p_sku"
                                    value={form.data.sku}
                                    onChange={(e) => form.setData('sku', e.target.value)}
                                    required
                                />
                                {form.errors.sku && (
                                    <p className="text-[11px] text-destructive">{form.errors.sku}</p>
                                )}
                            </div>
                        </div>

                        {/* Notice for vendor submission */}
                        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-700 dark:text-amber-300 flex items-center gap-2">
                            <Clock className="size-4 shrink-0" />
                            <span>{isRtl ? 'تكون المنتجات الجديدة قيد المراجعة وتُنشر في المتجر فور موافقة إدارة الموقع عليها.' : 'Submitted products are set to draft and will be published to the storefront once approved by an administrator.'}</span>
                        </div>

                        <DialogFooter className="pt-2">
                            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                                {t('action.cancel')}
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {t('action.save')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
            {/* Import CSV Modal */}
            <Dialog
                open={importModalOpen}
                onOpenChange={(open) => {
                    setImportModalOpen(open);
                    if (!open) setImportFile(null);
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <FileSpreadsheet className="size-5 text-primary" />
                            <span>{isRtl ? 'استيراد المنتجات بالجملة (CSV)' : 'Bulk Product Import (CSV)'}</span>
                        </DialogTitle>
                        <DialogDescription>
                            {isRtl
                                ? 'ارفع ملف CSV بترميز UTF-8 (متوافق مع ملف التصدير). الأعمدة: ID (اختياري), Name EN, Name AR, SKU, Price, Stock.'
                                : 'Upload a UTF-8 CSV file (matches Export CSV). Expected columns: ID (optional), Name (EN), Name (AR), SKU, Price, Stock.'}
                        </DialogDescription>
                    </DialogHeader>
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (!importFile) {
                                toast.error(isRtl ? 'يرجى اختيار ملف CSV للرفع.' : 'Please select a CSV file to upload.');
                                return;
                            }
                            setIsImporting(true);
                            const formData = new FormData();
                            formData.append('csv_file', importFile);
                            if (selectedStoreId) {
                                formData.append('store_id', String(selectedStoreId));
                            }
                            router.post('/vendor/products-import-csv', formData, {
                                preserveScroll: true,
                                onSuccess: (p: any) => {
                                    if (!p?.props?.flash?.error) {
                                        setImportModalOpen(false);
                                        setImportFile(null);
                                    }
                                },
                                onError: () => {
                                    toast.error(isRtl ? 'فشل استيراد ملف CSV. تأكد من صحة تنسيق الملف والأعمدة.' : 'Failed to import CSV. Please ensure valid file format.');
                                },
                                onFinish: () => setIsImporting(false),
                            });
                        }}
                        className="space-y-4 pt-2"
                    >
                        <div className="space-y-2">
                            <Label htmlFor="csv_file">{isRtl ? 'ملف جدول البيانات (.csv)' : 'CSV Spreadsheet (.csv)'}</Label>
                            <Input
                                id="csv_file"
                                type="file"
                                accept=".csv,text/csv"
                                onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                                required
                            />
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={isImporting}
                                onClick={() => {
                                    setImportFile(null);
                                    setImportModalOpen(false);
                                }}
                            >
                                {t('action.cancel')}
                            </Button>
                            <Button type="submit" disabled={!importFile || isImporting}>
                                {isImporting ? (isRtl ? 'جاري الاستيراد...' : 'Importing...') : (isRtl ? 'رفع واستيراد المنتجات' : 'Upload & Import')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete Product Confirmation Modal */}
            <Dialog open={deleteId !== null} onOpenChange={(open) => !open && !isDeleting && setDeleteId(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{t('action.delete')}</DialogTitle>
                        <DialogDescription className="text-xs">
                            {isRtl ? 'هل أنت متأكد من رغبتك في حذف هذا المنتج؟' : 'Are you sure you want to delete this product?'}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button type="button" variant="outline" disabled={isDeleting} onClick={() => setDeleteId(null)}>
                            {t('action.cancel')}
                        </Button>
                        <Button type="button" variant="destructive" disabled={isDeleting} onClick={confirmDelete}>
                            {isDeleting ? (isRtl ? 'جاري الحذف...' : 'Deleting...') : t('action.delete')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </PanelLayout>
    );
}
