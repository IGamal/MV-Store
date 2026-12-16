import { useState } from 'react';
import { Head, router, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { useTableSort } from '@/hooks/use-table-sort';
import { SortableHeader } from '@/components/ui/sortable-header';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Package, CheckCircle2, Archive, Trash2, Store, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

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
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();
    const [busyId, setBusyId] = useState<number | null>(null);
    const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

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
        if (busyId === id) return;
        setBusyId(id);
        router.patch(`/admin/products/${id}/accept`, {}, {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    toast.success(isRtl ? 'تمت الموافقة على المنتج ونشره.' : 'Product approved and published.');
                }
            },
            onError: () => toast.error(isRtl ? 'فشل اعتماد المنتج.' : 'Failed to approve product.'),
            onFinish: () => setBusyId(null),
        });
    };

    const declineProduct = (id: number) => {
        if (busyId === id) return;
        setBusyId(id);
        router.patch(`/admin/products/${id}/decline`, {}, {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    toast.success(isRtl ? 'تم رفض المنتج.' : 'Product declined.');
                }
            },
            onError: () => toast.error(isRtl ? 'فشل رفض المنتج.' : 'Failed to decline product.'),
            onFinish: () => setBusyId(null),
        });
    };

    const confirmDelete = () => {
        if (!deleteTargetId || isDeleting) return;
        setIsDeleting(true);
        router.delete(`/admin/products/${deleteTargetId}`, {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    toast.success(isRtl ? 'تم حذف المنتج بنجاح.' : 'Product deleted.');
                }
                setDeleteTargetId(null);
            },
            onError: () => toast.error(isRtl ? 'فشل حذف المنتج.' : 'Failed to delete product.'),
            onFinish: () => setIsDeleting(false),
        });
    };

    return (
        <PanelLayout variant="admin" title={t('panel.products', isRtl ? 'إدارة واعتماد المنتجات' : 'Products Moderation')}>
            <Head title={`${isRtl ? 'المنتجات' : 'Products'} - ${t('role.admin')}`} />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <Package className="size-6 text-primary" />
                            <span>{t('panel.products', isRtl ? 'المنتجات' : 'Products')}</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            {isRtl
                                ? 'مراجعة واعتماد منتجات التجار. الموافقة على المنتجات لنشرها أو رفضها وأرشفتها.'
                                : 'Moderate vendor product submissions. Accept products to publish them or decline/archive.'}
                        </p>
                    </div>
                </div>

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
                                    <SortableHeader
                                        sortKey="store.name"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        {isRtl ? 'متجر التاجر' : 'Vendor Store'}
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
                                        <td colSpan={8} className="py-8 text-center text-muted-foreground">
                                            {isRtl ? 'لم يتم تقديم أي منتجات حتى الآن.' : 'No products submitted yet.'}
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
                                                        title={isRtl ? 'معاينة تفاصيل المنتج' : 'View product details'}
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
                                                    <span>{resolveBilingual(p.store?.name, isRtl ? 'متجر' : 'Store')}</span>
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 font-bold text-foreground">
                                                {format(p.price)}
                                            </td>
                                            <td className="py-3.5 px-4 font-medium">
                                                {p.stock_quantity}
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <span
                                                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                                        p.status === 'published' || p.status === 'active'
                                                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                                            : p.status === 'pending' || p.status === 'draft'
                                                            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                                            : 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
                                                    }`}
                                                >
                                                    {p.status === 'published' || p.status === 'active'
                                                        ? (isRtl ? 'معروض للبيع' : 'Published')
                                                        : p.status === 'pending'
                                                        ? (isRtl ? 'قيد المراجعة' : 'Pending')
                                                        : p.status === 'draft'
                                                        ? (isRtl ? 'مسودة (في انتظار الموافقة)' : 'Draft (Pending Approval)')
                                                        : p.status === 'declined'
                                                        ? (isRtl ? 'مرفوض' : 'Declined')
                                                        : p.status}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-muted-foreground whitespace-nowrap text-[11px]">
                                                {p.created_at ? new Date(p.created_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US') : '—'}
                                            </td>
                                            <td className="py-3.5 px-4 text-end">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    {p.status !== 'published' && p.status !== 'active' && (
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            disabled={busyId === p.id}
                                                            onClick={() => acceptProduct(p.id)}
                                                            className="h-8 text-xs border-emerald-500/50 text-emerald-600 hover:bg-emerald-500/10 cursor-pointer"
                                                        >
                                                            <CheckCircle2 className="size-3.5 me-1 text-emerald-600" />
                                                            <span>{isRtl ? 'موافقة ونشر' : 'Approve & Publish'}</span>
                                                        </Button>
                                                    )}

                                                    {p.status !== 'declined' && (
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            disabled={busyId === p.id}
                                                            onClick={() => declineProduct(p.id)}
                                                            className="h-8 text-xs border-amber-500/50 text-amber-600 hover:bg-amber-500/10 cursor-pointer"
                                                        >
                                                            <Archive className="size-3.5 me-1 text-amber-600" />
                                                            <span>{t('action.decline')}</span>
                                                        </Button>
                                                    )}

                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => setDeleteTargetId(p.id)}
                                                        className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
                                                        aria-label={isRtl ? 'حذف المنتج' : 'Delete product'}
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

            <Dialog open={deleteTargetId !== null} onOpenChange={(open) => { if (!open && !isDeleting) setDeleteTargetId(null); }}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{isRtl ? 'حذف المنتج نهائياً' : 'Delete Product'}</DialogTitle>
                        <DialogDescription>
                            {isRtl ? 'هل أنت متأكد من الحذف النهائي لهذا المنتج؟' : 'Permanently delete this product?'}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button type="button" variant="outline" onClick={() => setDeleteTargetId(null)} disabled={isDeleting}>
                            {t('action.cancel')}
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
