import { Head, router, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useTableSort } from '@/hooks/use-table-sort';
import { SortableHeader } from '@/components/ui/sortable-header';
import { Button } from '@/components/ui/button';
import { Package, CheckCircle2, Archive, Trash2, Store, ExternalLink } from 'lucide-react';

interface ProductItem {
    id: number;
    name: { en: string; ar: string };
    slug: string;
    price: string;
    stock_quantity: number;
    sku: string;
    status: string;
    created_at?: string;
    store: { id: number; name: { en: string; ar: string } };
    category?: { id: number; name: { en: string; ar: string } };
    brand?: { id: number; name: { en: string; ar: string } };
}

export default function AdminProducts({ products = [] }: { products: ProductItem[] }) {
    const { t, resolveBilingual } = useLocale();

    const { sortedItems, sortKey, sortDirection, handleSort } = useTableSort<ProductItem>(products, {
        defaultKey: 'created_at',
        defaultDirection: 'desc',
        selectors: {
            created_at: (p) => (p.created_at ? new Date(p.created_at).getTime() : p.id),
            price: (p) => Number(p.price),
            stock_quantity: (p) => Number(p.stock_quantity),
            'store.name': (p) => (p.store ? resolveBilingual(p.store.name) : ''),
        },
    });

    const acceptProduct = (id: number) => {
        router.patch(`/admin/products/${id}/accept`);
    };

    const declineProduct = (id: number) => {
        router.patch(`/admin/products/${id}/decline`);
    };

    const deleteProduct = (id: number) => {
        if (confirm('Permanently delete this product?')) {
            router.delete(`/admin/products/${id}`);
        }
    };

    return (
        <PanelLayout variant="admin" title="Products Moderation">
            <Head title="Products - Admin Console" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <Package className="size-6 text-primary" />
                            <span>{t('panel.products')}</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            Moderate vendor product submissions. Accept products to publish them or decline/archive.
                        </p>
                    </div>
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
                                        sortKey="store.name"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        Vendor Store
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
                                            No products submitted yet.
                                        </td>
                                    </tr>
                                ) : (
                                    sortedItems.map((p) => (
                                        <tr key={p.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-3.5 px-4 font-semibold text-foreground">
                                                <div>
                                                    <Link
                                                        href={`/admin/products/${p.id}`}
                                                        className="inline-flex items-center gap-1.5 hover:text-primary transition-colors group"
                                                        title="View product details"
                                                    >
                                                        <span>{p.name?.en}</span>
                                                        <ExternalLink className="size-3 text-muted-foreground group-hover:text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                                                    </Link>
                                                </div>
                                                <div className="text-[10px] text-muted-foreground">SKU: {p.sku}</div>
                                            </td>
                                            <td className="py-3.5 px-4 font-arabic font-medium">
                                                {p.name?.ar}
                                            </td>
                                            <td className="py-3.5 px-4 font-medium">
                                                <span className="inline-flex items-center gap-1 text-primary">
                                                    <Store className="size-3" />
                                                    <span>{resolveBilingual(p.store?.name, 'Store')}</span>
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 font-bold text-foreground">
                                                ${Number(p.price).toFixed(2)}
                                            </td>
                                            <td className="py-3.5 px-4 font-medium">
                                                {p.stock_quantity}
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <span
                                                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                                        p.status === 'published' || p.status === 'active'
                                                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                                            : p.status === 'draft'
                                                            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                                            : 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
                                                    }`}
                                                >
                                                    {p.status === 'published' || p.status === 'active'
                                                        ? 'Published'
                                                        : p.status === 'draft'
                                                        ? 'Draft (Pending Approval)'
                                                        : p.status}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-muted-foreground whitespace-nowrap text-[11px]">
                                                {p.created_at ? new Date(p.created_at).toLocaleDateString() : '—'}
                                            </td>
                                            <td className="py-3.5 px-4 text-end">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    {p.status !== 'published' && p.status !== 'active' && (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => acceptProduct(p.id)}
                                                            className="h-7 text-xs border-emerald-500/50 text-emerald-600 hover:bg-emerald-500/10 cursor-pointer"
                                                        >
                                                            <CheckCircle2 className="size-3.5 me-1 text-emerald-600" />
                                                            <span>Approve & Publish</span>
                                                        </Button>
                                                    )}

                                                    {(p.status === 'published' || p.status === 'active') && (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => declineProduct(p.id)}
                                                            className="h-7 text-xs border-amber-500/50 text-amber-600 hover:bg-amber-500/10 cursor-pointer"
                                                        >
                                                            <Archive className="size-3.5 me-1 text-amber-600" />
                                                            <span>{t('action.decline')}</span>
                                                        </Button>
                                                    )}

                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => deleteProduct(p.id)}
                                                        className="h-7 w-7 p-0 text-destructive hover:bg-destructive/10"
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
        </PanelLayout>
    );
}
