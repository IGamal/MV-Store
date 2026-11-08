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
import { Plus, Edit2, Trash2, CheckCircle2, XCircle, Tag, Globe } from 'lucide-react';

interface BrandItem {
    id: number;
    name: { en: string; ar: string };
    slug: string;
    website?: string | null;
    is_featured: boolean;
    is_active: boolean;
    products_count: number;
    created_at?: string;
}

export default function AdminBrands({ brands = [] }: { brands: BrandItem[] }) {
    const { t } = useLocale();
    const [modalOpen, setModalOpen] = useState(false);
    const [editingBrand, setEditingBrand] = useState<BrandItem | null>(null);

    const { sortedItems, sortKey, sortDirection, handleSort } = useTableSort<BrandItem>(brands, {
        defaultKey: 'created_at',
        defaultDirection: 'desc',
        selectors: {
            created_at: (b) => (b.created_at ? new Date(b.created_at).getTime() : b.id),
            is_active: (b) => (b.is_active ? 1 : 0),
        },
    });

    const form = useForm({
        name_en: '',
        name_ar: '',
        slug: '',
        website: '',
        is_featured: false,
        is_active: true,
    });

    const openCreate = () => {
        setEditingBrand(null);
        form.reset();
        form.setData({
            name_en: '',
            name_ar: '',
            slug: '',
            website: '',
            is_featured: false,
            is_active: true,
        });
        setModalOpen(true);
    };

    const openEdit = (brand: BrandItem) => {
        setEditingBrand(brand);
        form.setData({
            name_en: brand.name?.en || '',
            name_ar: brand.name?.ar || '',
            slug: brand.slug || '',
            website: brand.website || '',
            is_featured: brand.is_featured,
            is_active: brand.is_active,
        });
        setModalOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingBrand) {
            form.put(`/admin/brands/${editingBrand.id}`, {
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post('/admin/brands', {
                onSuccess: () => {
                    setModalOpen(false);
                    form.reset();
                },
            });
        }
    };

    const toggleStatus = (id: number) => {
        router.patch(`/admin/brands/${id}/toggle-status`);
    };

    const handleDelete = (id: number) => {
        if (confirm('Are you sure you want to delete this brand?')) {
            router.delete(`/admin/brands/${id}`);
        }
    };

    return (
        <PanelLayout variant="admin" title="Brands Management">
            <Head title="Brands - Admin Console" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <Tag className="size-6 text-primary" />
                            <span>{t('panel.brands')}</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            Create, edit, delete brands, or toggle between draft and published.
                        </p>
                    </div>

                    <Button onClick={openCreate} className="gap-1.5 font-semibold shadow-xs">
                        <Plus className="size-4" />
                        <span>{t('action.add_brand')}</span>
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
                                        sortKey="website"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        Website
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
                                            No brands found. Click Add Brand to create one.
                                        </td>
                                    </tr>
                                ) : (
                                    sortedItems.map((b) => (
                                        <tr key={b.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-3 px-4 font-semibold text-foreground">
                                                <Link
                                                    href={`/admin/brands/${b.id}`}
                                                    className="hover:text-primary hover:underline transition-colors font-semibold inline-flex items-center gap-1"
                                                >
                                                    {b.name?.en}
                                                </Link>
                                            </td>
                                            <td className="py-3 px-4 font-arabic font-medium">
                                                {b.name?.ar}
                                            </td>
                                            <td className="py-3 px-4 text-muted-foreground">
                                                {b.website ? (
                                                    <a href={b.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline text-primary">
                                                        <Globe className="size-3" />
                                                        <span className="truncate max-w-[150px]">{b.website.replace('https://', '')}</span>
                                                    </a>
                                                ) : '—'}
                                            </td>
                                            <td className="py-3 px-4 font-medium">
                                                {b.products_count}
                                            </td>
                                            <td className="py-3 px-4">
                                                <button
                                                    type="button"
                                                    onClick={() => toggleStatus(b.id)}
                                                    className={`cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                                                        b.is_active
                                                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20'
                                                            : 'bg-muted text-muted-foreground border border-border hover:bg-muted/80'
                                                    }`}
                                                >
                                                    {b.is_active ? (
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
                                                        onClick={() => openEdit(b)}
                                                        className="h-8 w-8 p-0"
                                                    >
                                                        <Edit2 className="size-3.5 text-foreground" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleDelete(b.id)}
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
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {editingBrand ? t('action.edit') : t('action.add_brand')}
                        </DialogTitle>
                        <DialogDescription>
                            Each brand requires bilingual titles (English and Arabic).
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                        {/* 2 Title Fields */}
                        <div className="space-y-1.5">
                            <Label htmlFor="b_name_en">{t('field.title_en')}</Label>
                            <Input
                                id="b_name_en"
                                value={form.data.name_en}
                                onChange={(e) => form.setData('name_en', e.target.value)}
                                placeholder="e.g. Sony"
                                required
                            />
                            {form.errors.name_en && (
                                <p className="text-[11px] text-destructive">{form.errors.name_en}</p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="b_name_ar">{t('field.title_ar')}</Label>
                            <Input
                                id="b_name_ar"
                                dir="rtl"
                                value={form.data.name_ar}
                                onChange={(e) => form.setData('name_ar', e.target.value)}
                                placeholder="مثال: سوني"
                                required
                            />
                            {form.errors.name_ar && (
                                <p className="text-[11px] text-destructive">{form.errors.name_ar}</p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="b_website">Website URL (Optional)</Label>
                            <Input
                                id="b_website"
                                type="url"
                                value={form.data.website}
                                onChange={(e) => form.setData('website', e.target.value)}
                                placeholder="https://example.com"
                            />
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
