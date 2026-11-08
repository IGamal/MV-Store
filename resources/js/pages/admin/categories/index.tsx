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
import { Plus, Edit2, Trash2, CheckCircle2, XCircle, FolderTree } from 'lucide-react';

interface CategoryItem {
    id: number;
    parent_id?: number | null;
    name: { en: string; ar: string };
    slug: string;
    description?: { en: string; ar: string };
    icon?: string;
    order: number;
    is_active: boolean;
    commission_rate?: string | number | null;
    products_count: number;
    created_at?: string;
    parent?: { id: number; name: { en: string; ar: string } };
}

interface CategoriesProps {
    categories: CategoryItem[];
    parentCategories: Array<{ id: number; name: { en: string; ar: string } }>;
}

export default function AdminCategories({ categories = [], parentCategories = [] }: CategoriesProps) {
    const { t, resolveBilingual } = useLocale();
    const [modalOpen, setModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);

    const { sortedItems, sortKey, sortDirection, handleSort } = useTableSort<CategoryItem>(categories, {
        defaultKey: 'created_at',
        defaultDirection: 'desc',
        selectors: {
            created_at: (cat) => (cat.created_at ? new Date(cat.created_at).getTime() : cat.id),
            'parent.name': (cat) => cat.parent ? resolveBilingual(cat.parent.name) : '',
            'is_active': (cat) => (cat.is_active ? 1 : 0),
        },
    });

    const form = useForm({
        name_en: '',
        name_ar: '',
        description_en: '',
        description_ar: '',
        slug: '',
        parent_id: '',
        icon: 'Folder',
        order: 0,
        commission_rate: '',
        is_active: true,
    });

    const openCreate = () => {
        setEditingCategory(null);
        form.reset();
        form.setData({
            name_en: '',
            name_ar: '',
            description_en: '',
            description_ar: '',
            slug: '',
            parent_id: '',
            icon: 'Folder',
            order: 0,
            commission_rate: '',
            is_active: true,
        });
        setModalOpen(true);
    };

    const openEdit = (category: CategoryItem) => {
        setEditingCategory(category);
        form.setData({
            name_en: category.name?.en || '',
            name_ar: category.name?.ar || '',
            description_en: category.description?.en || '',
            description_ar: category.description?.ar || '',
            slug: category.slug || '',
            parent_id: category.parent_id ? String(category.parent_id) : '',
            icon: category.icon || 'Folder',
            order: category.order || 0,
            commission_rate: category.commission_rate !== null && category.commission_rate !== undefined ? String(category.commission_rate) : '',
            is_active: category.is_active,
        });
        setModalOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingCategory) {
            form.put(`/admin/categories/${editingCategory.id}`, {
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post('/admin/categories', {
                onSuccess: () => {
                    setModalOpen(false);
                    form.reset();
                },
            });
        }
    };

    const toggleStatus = (id: number) => {
        router.patch(`/admin/categories/${id}/toggle-status`);
    };

    const handleDelete = (id: number) => {
        if (confirm('Are you sure you want to delete this category?')) {
            router.delete(`/admin/categories/${id}`);
        }
    };

    return (
        <PanelLayout variant="admin" title="Categories Management">
            <Head title="Categories - Admin Console" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <FolderTree className="size-6 text-primary" />
                            <span>{t('panel.categories')}</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            Create, edit, delete categories, or switch them between draft and published.
                        </p>
                    </div>

                    <Button onClick={openCreate} className="gap-1.5 font-semibold shadow-xs">
                        <Plus className="size-4" />
                        <span>{t('action.add_category')}</span>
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
                                        sortKey="parent.name"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        Parent Category
                                    </SortableHeader>
                                    <SortableHeader
                                        sortKey="products_count"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        Products
                                    </SortableHeader>
                                    <SortableHeader
                                        sortKey="is_active"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        {t('action.status')}
                                    </SortableHeader>
                                    <th className="py-3.5 px-4 text-end">{t('action.actions')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {sortedItems.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-8 text-center text-muted-foreground">
                                            No categories found. Click Add Category to create one.
                                        </td>
                                    </tr>
                                ) : (
                                    sortedItems.map((cat) => (
                                        <tr key={cat.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-3 px-4 font-semibold text-foreground">
                                                <Link
                                                    href={`/admin/categories/${cat.id}`}
                                                    className="hover:text-primary hover:underline transition-colors font-semibold inline-flex items-center gap-1"
                                                >
                                                    {cat.name?.en}
                                                </Link>
                                            </td>
                                            <td className="py-3 px-4 font-arabic font-medium">
                                                {cat.name?.ar}
                                            </td>
                                            <td className="py-3 px-4 text-muted-foreground">
                                                {cat.parent ? resolveBilingual(cat.parent.name) : '—'}
                                            </td>
                                            <td className="py-3 px-4 font-medium">
                                                {cat.products_count}
                                            </td>
                                            <td className="py-3 px-4">
                                                <button
                                                    type="button"
                                                    onClick={() => toggleStatus(cat.id)}
                                                    className={`cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                                                        cat.is_active
                                                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20'
                                                            : 'bg-muted text-muted-foreground border border-border hover:bg-muted/80'
                                                    }`}
                                                >
                                                    {cat.is_active ? (
                                                        <>
                                                            <CheckCircle2 className="size-3" />
                                                            <span>{t('action.publish')}</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <XCircle className="size-3" />
                                                            <span>{t('action.draft')}</span>
                                                        </>
                                                    )}
                                                </button>
                                            </td>
                                            <td className="py-3 px-4 text-end">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => openEdit(cat)}
                                                        className="h-8 w-8 p-0"
                                                    >
                                                        <Edit2 className="size-3.5 text-foreground" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleDelete(cat.id)}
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

            {/* Bilingual Create / Edit Dialog */}
            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>
                            {editingCategory ? t('action.edit') : t('action.add_category')}
                        </DialogTitle>
                        <DialogDescription>
                            Each category must provide both English and Arabic translations for full bilingual support.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                        {/* 2 Title Fields: English & Arabic */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="name_en">{t('field.title_en')}</Label>
                                <Input
                                    id="name_en"
                                    value={form.data.name_en}
                                    onChange={(e) => form.setData('name_en', e.target.value)}
                                    placeholder="e.g. Smartphones"
                                    required
                                />
                                {form.errors.name_en && (
                                    <p className="text-[11px] text-destructive">{form.errors.name_en}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="name_ar">{t('field.title_ar')}</Label>
                                <Input
                                    id="name_ar"
                                    dir="rtl"
                                    value={form.data.name_ar}
                                    onChange={(e) => form.setData('name_ar', e.target.value)}
                                    placeholder="مثال: الهواتف الذكية"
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
                                <Label htmlFor="description_en">{t('field.desc_en')}</Label>
                                <textarea
                                    id="description_en"
                                    rows={2}
                                    className="w-full rounded-md border border-input bg-background p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                                    value={form.data.description_en}
                                    onChange={(e) => form.setData('description_en', e.target.value)}
                                    placeholder="English details..."
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="description_ar">{t('field.desc_ar')}</Label>
                                <textarea
                                    id="description_ar"
                                    dir="rtl"
                                    rows={2}
                                    className="w-full rounded-md border border-input bg-background p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                                    value={form.data.description_ar}
                                    onChange={(e) => form.setData('description_ar', e.target.value)}
                                    placeholder="التفاصيل باللغة العربية..."
                                />
                            </div>
                        </div>

                        {/* Optional Parent & Order */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="parent_id">Parent Category (Optional)</Label>
                                <select
                                    id="parent_id"
                                    className="w-full rounded-md border border-input bg-background p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                                    value={form.data.parent_id}
                                    onChange={(e) => form.setData('parent_id', e.target.value)}
                                >
                                    <option value="">None (Top Level)</option>
                                    {parentCategories
                                        .filter((p) => !editingCategory || p.id !== editingCategory.id)
                                        .map((p) => (
                                            <option key={p.id} value={p.id}>
                                                {resolveBilingual(p.name)}
                                            </option>
                                        ))}
                                </select>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="order">Display Order</Label>
                                <Input
                                    id="order"
                                    type="number"
                                    value={form.data.order}
                                    onChange={(e) => form.setData('order', Number(e.target.value))}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="commission_rate">Category Commission Override (%)</Label>
                                <Input
                                    id="commission_rate"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    max="100"
                                    placeholder="Leave empty for default"
                                    value={form.data.commission_rate}
                                    onChange={(e) => form.setData('commission_rate', e.target.value)}
                                />
                                <p className="text-[10px] text-muted-foreground">Overrides platform and store rates for this category.</p>
                            </div>

                            <div className="space-y-1.5 flex items-end pb-2">
                                <label className="flex items-center gap-2 cursor-pointer text-xs">
                                    <input
                                        type="checkbox"
                                        checked={form.data.is_active}
                                        onChange={(e) => form.setData('is_active', e.target.checked)}
                                        className="rounded border-input text-primary focus:ring-primary size-4"
                                    />
                                    <span className="font-medium text-foreground">Active Category</span>
                                </label>
                            </div>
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
