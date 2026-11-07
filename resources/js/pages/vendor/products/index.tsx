import { useState } from 'react';
import { Head, useForm, router, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useTableSort } from '@/hooks/use-table-sort';
import { SortableHeader } from '@/components/ui/sortable-header';
import { Button } from '@/components/ui/button';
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
import { Plus, Edit2, Trash2, CheckCircle2, XCircle, Package, ExternalLink, Clock } from 'lucide-react';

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
    category_id: number;
    brand_id?: number | null;
    category?: { id: number; name: { en: string; ar: string } };
    brand?: { id: number; name: { en: string; ar: string } };
}

interface VendorProductsProps {
    products: ProductItem[];
    categories: Array<{ id: number; name: { en: string; ar: string } }>;
    brands: Array<{ id: number; name: { en: string; ar: string } }>;
    store: { id: number; name: { en: string; ar: string } };
}

export default function VendorProducts({ products = [], categories = [], brands = [], store }: VendorProductsProps) {
    const { t, resolveBilingual } = useLocale();
    const [modalOpen, setModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);

    const { sortedItems, sortKey, sortDirection, handleSort } = useTableSort<ProductItem>(products, {
        defaultKey: 'created_at',
        defaultDirection: 'asc',
        selectors: {
            created_at: (p) => (p.created_at ? new Date(p.created_at).getTime() : p.id),
            price: (p) => Number(p.price),
            stock_quantity: (p) => Number(p.stock_quantity),
            'category.name': (p) => (p.category ? resolveBilingual(p.category.name) : ''),
        },
    });

    const form = useForm({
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
    });

    const openCreate = () => {
        setEditingProduct(null);
        form.reset();
        form.setData({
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
        });
        setModalOpen(true);
    };

    const openEdit = (product: ProductItem) => {
        setEditingProduct(product);
        form.setData({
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
        });
        setModalOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingProduct) {
            form.put(`/vendor/products/${editingProduct.id}`, {
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post('/vendor/products', {
                onSuccess: () => {
                    setModalOpen(false);
                    form.reset();
                },
            });
        }
    };

    const toggleStatus = (id: number) => {
        router.patch(`/vendor/products/${id}/toggle-status`);
    };

    const handleDelete = (id: number) => {
        if (confirm('Are you sure you want to delete this product?')) {
            router.delete(`/vendor/products/${id}`);
        }
    };

    return (
        <PanelLayout variant="vendor" title="My Products">
            <Head title="Products - Vendor Portal" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <Package className="size-6 text-primary" />
                            <span>{t('panel.products')}</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            Create, update, and manage products for {resolveBilingual(store?.name, 'your store')}.
                        </p>
                    </div>

                    <Button onClick={openCreate} className="gap-1.5 font-semibold shadow-xs">
                        <Plus className="size-4" />
                        <span>{t('action.add_product')}</span>
                    </Button>
                </div>

                {/* Table */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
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
                                        Date Added
                                    </SortableHeader>
                                    <th className="py-3.5 px-4 text-end">{t('action.actions')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {sortedItems.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="py-8 text-center text-muted-foreground">
                                            No products in your store yet. Click Add Product to create your first item!
                                        </td>
                                    </tr>
                                ) : (
                                    sortedItems.map((p) => (
                                        <tr key={p.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-3.5 px-4 font-semibold text-foreground">
                                                <div>
                                                    <Link
                                                        href={`/products/${p.slug}`}
                                                        className="inline-flex items-center gap-1.5 hover:text-primary transition-colors group"
                                                        title="View product storefront"
                                                    >
                                                        <span>{p.name?.en}</span>
                                                        <ExternalLink className="size-3 text-muted-foreground group-hover:text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                                                    </Link>
                                                </div>
                                                <div className="text-[10px] text-muted-foreground font-normal">
                                                    SKU: {p.sku}
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4 font-arabic font-medium">
                                                {p.name?.ar}
                                            </td>
                                            <td className="py-3.5 px-4 text-muted-foreground font-medium">
                                                {p.category ? resolveBilingual(p.category.name) : '—'}
                                            </td>
                                            <td className="py-3.5 px-4 font-bold text-foreground">
                                                ${Number(p.price).toFixed(2)}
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
                                                            <span>Published</span>
                                                        </>
                                                    ) : p.status === 'declined' ? (
                                                        <>
                                                            <XCircle className="size-3" />
                                                            <span>Declined</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Clock className="size-3" />
                                                            <span>Draft (Under Review)</span>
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
                                                    >
                                                        <Edit2 className="size-3.5 text-foreground" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleDelete(p.id)}
                                                        className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
                                                    >
                                                        <Trash2 className="size-3.5" />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Bilingual Product Dialog */}
            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>
                            {editingProduct ? t('action.edit') : t('action.add_product')}
                        </DialogTitle>
                        <DialogDescription>
                            Provide both English and Arabic titles and descriptions for full marketplace bilingual coverage.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4 pt-2">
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
                                    <option value="">Select Category</option>
                                    {categories.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {resolveBilingual(c.name)}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="p_brand">{t('field.brand')} (Optional)</Label>
                                <select
                                    id="p_brand"
                                    className="w-full rounded-md border border-input bg-background p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                                    value={form.data.brand_id}
                                    onChange={(e) => form.setData('brand_id', e.target.value)}
                                >
                                    <option value="">None / Generic</option>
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
                                    value={form.data.price}
                                    onChange={(e) => form.setData('price', e.target.value)}
                                    placeholder="99.99"
                                    required
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="p_stock">{t('field.stock')}</Label>
                                <Input
                                    id="p_stock"
                                    type="number"
                                    value={form.data.stock_quantity}
                                    onChange={(e) => form.setData('stock_quantity', Number(e.target.value))}
                                    required
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="p_sku">{t('field.sku')}</Label>
                                <Input
                                    id="p_sku"
                                    value={form.data.sku}
                                    onChange={(e) => form.setData('sku', e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        {/* Notice for vendor submission */}
                        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-700 dark:text-amber-300 flex items-center gap-2">
                            <Clock className="size-4 shrink-0" />
                            <span>Submitted products are set to draft and will be published to the storefront once approved by an administrator.</span>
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
        </PanelLayout>
    );
}
