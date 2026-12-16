import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useTableSort } from '@/hooks/use-table-sort';
import { SortableHeader } from '@/components/ui/sortable-header';
import { Button } from '@/components/ui/button';
import { Store as StoreIcon, CheckCircle2, Ban, ShieldCheck, Mail, Phone, RotateCcw, Eye } from 'lucide-react';
import { toast } from 'sonner';

interface StoreItem {
    id: number;
    name: { en: string; ar: string };
    slug: string;
    description?: { en: string; ar: string };
    status: 'pending' | 'approved' | 'suspended' | 'blocked' | 'rejected' | 'deleted';
    balance: string;
    commission_rate: string;
    products_count: number;
    created_at?: string;
    deleted_at?: string | null;
    user: {
        id: number;
        name: string;
        email: string;
        phone?: string | null;
    };
}

export default function AdminStores({ stores = [] }: { stores: StoreItem[] }) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const [busyStoreId, setBusyStoreId] = useState<number | null>(null);

    const { sortedItems, sortKey, sortDirection, handleSort } = useTableSort<StoreItem>(stores, {
        defaultKey: 'created_at',
        defaultDirection: 'desc',
        selectors: {
            created_at: (st) => (st.created_at ? new Date(st.created_at).getTime() : st.id),
            commission_rate: (st) => Number(st.commission_rate),
            products_count: (st) => Number(st.products_count),
        },
    });

    const updateStatus = (id: number, status: string) => {
        if (busyStoreId === id) return;
        setBusyStoreId(id);
        router.patch(`/admin/stores/${id}/status`, { status }, {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    toast.success(
                        status === 'approved'
                            ? (isRtl ? 'تم اعتماد المتجر بنجاح.' : 'Store approved successfully.')
                            : (isRtl ? 'تم تحديث حالة المتجر بنجاح.' : 'Store status updated successfully.')
                    );
                }
            },
            onError: () => toast.error(isRtl ? 'فشل تحديث حالة المتجر.' : 'Failed to update store status.'),
            onFinish: () => setBusyStoreId(null),
        });
    };

    const handleRestore = (id: number) => {
        if (busyStoreId === id) return;
        setBusyStoreId(id);
        router.post(`/admin/stores/${id}/restore`, {}, {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    toast.success(isRtl ? 'تمت استعادة المتجر والمنتجات بنجاح.' : 'Storefront and products restored successfully.');
                }
            },
            onError: () => toast.error(isRtl ? 'فشل استعادة المتجر.' : 'Failed to restore store.'),
            onFinish: () => setBusyStoreId(null),
        });
    };

    return (
        <PanelLayout variant="admin" title={t('panel.stores', isRtl ? 'إدارة المتاجر' : 'Stores Management')}>
            <Head title={`${isRtl ? 'المتاجر' : 'Stores'} - ${t('role.admin')}`} />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <StoreIcon className="size-6 text-primary" />
                            <span>{t('panel.stores', isRtl ? 'المتاجر' : 'Stores')}</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            {isRtl
                                ? 'الموافقة، المراقبة، أو حظر متاجر التجار العاملة على المنصة.'
                                : 'Approve, monitor, or block vendor stores operating on the platform.'}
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
                                        sortKey="user.name"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        {isRtl ? 'مالك المتجر' : 'Vendor Owner'}
                                    </SortableHeader>
                                    <SortableHeader
                                        sortKey="commission_rate"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        {isRtl ? 'نسبة العمولة' : 'Commission'}
                                    </SortableHeader>
                                    <SortableHeader
                                        sortKey="products_count"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        {isRtl ? 'المنتجات' : 'Products'}
                                    </SortableHeader>
                                    <SortableHeader
                                        sortKey="status"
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
                                        <td colSpan={7} className="py-8 text-center text-muted-foreground">
                                            {isRtl ? 'لا توجد متاجر تجار مسجلة حتى الآن.' : 'No vendor stores registered yet.'}
                                        </td>
                                    </tr>
                                ) : (
                                    sortedItems.map((st) => (
                                        <tr key={st.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-3.5 px-4 font-semibold text-foreground">
                                                <Link
                                                    href={`/admin/stores/${st.id}`}
                                                    className="inline-flex items-center gap-1.5 text-foreground hover:text-primary hover:underline group font-bold"
                                                    title={isRtl ? 'عرض تفاصيل المتجر' : 'View Store Details'}
                                                >
                                                    <span>{st.name?.en}</span>
                                                    <Eye className="size-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                                                </Link>
                                            </td>
                                            <td className="py-3.5 px-4 font-arabic font-medium">
                                                <Link
                                                    href={`/admin/stores/${st.id}`}
                                                    className="hover:text-primary hover:underline"
                                                    title={isRtl ? 'عرض تفاصيل المتجر' : 'View Store Details'}
                                                >
                                                    {st.name?.ar}
                                                </Link>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <div>
                                                    <span className="font-semibold text-foreground">{st.user?.name}</span>
                                                    <div className="text-[11px] text-muted-foreground">{st.user?.email}</div>
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4 font-medium">
                                                {st.commission_rate}%
                                            </td>
                                            <td className="py-3.5 px-4 font-medium">
                                                {st.products_count}
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <span
                                                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                                                        st.status === 'approved'
                                                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                                            : st.status === 'deleted'
                                                            ? 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border border-zinc-500/30'
                                                            : st.status === 'suspended' || st.status === 'blocked' || st.status === 'rejected'
                                                            ? 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
                                                            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                                    }`}
                                                >
                                                    {st.status === 'approved'
                                                        ? (isRtl ? 'معتمد' : 'Approved')
                                                        : st.status === 'deleted'
                                                        ? (isRtl ? 'محذوف' : 'Deleted')
                                                        : st.status === 'suspended' || st.status === 'blocked'
                                                        ? (isRtl ? 'موقوف' : 'Suspended')
                                                        : st.status === 'rejected'
                                                        ? (isRtl ? 'مرفوض' : 'Rejected')
                                                        : (isRtl ? 'قيد المراجعة' : 'Pending Review')}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-end">
                                                <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                                    <Button
                                                        asChild
                                                        size="sm"
                                                        variant="ghost"
                                                        className="h-8 px-2 text-xs text-muted-foreground hover:text-primary gap-1 font-medium cursor-pointer"
                                                        title={isRtl ? 'معاينة تفاصيل واجهة المتجر' : 'Inspect Storefront Details'}
                                                    >
                                                        <Link href={`/admin/stores/${st.id}`}>
                                                            <Eye className="size-3.5" />
                                                            <span>{isRtl ? 'التفاصيل' : 'Details'}</span>
                                                        </Link>
                                                    </Button>

                                                    {st.status === 'deleted' ? (
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            disabled={busyStoreId === st.id}
                                                            onClick={() => handleRestore(st.id)}
                                                            className="h-8 text-xs border-primary/50 text-primary hover:bg-primary/10 gap-1 font-semibold cursor-pointer"
                                                        >
                                                            <RotateCcw className="size-3.5" />
                                                            <span>{isRtl ? 'استعادة المتجر' : 'Restore Store'}</span>
                                                        </Button>
                                                    ) : (
                                                        <>
                                                            {st.status !== 'approved' && (
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="outline"
                                                                    disabled={busyStoreId === st.id}
                                                                    onClick={() => updateStatus(st.id, 'approved')}
                                                                    className="h-8 text-xs border-emerald-500/50 text-emerald-600 hover:bg-emerald-500/10 cursor-pointer"
                                                                >
                                                                    <CheckCircle2 className="size-3.5 me-1 text-emerald-600" />
                                                                    <span>{t('action.approve')}</span>
                                                                </Button>
                                                            )}

                                                            {st.status !== 'suspended' && st.status !== 'blocked' && (
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="outline"
                                                                    disabled={busyStoreId === st.id}
                                                                    onClick={() => updateStatus(st.id, 'suspended')}
                                                                    className="h-8 text-xs border-red-500/50 text-red-600 hover:bg-red-500/10 cursor-pointer"
                                                                >
                                                                    <Ban className="size-3.5 me-1 text-red-600" />
                                                                    <span>{t('action.block')}</span>
                                                                </Button>
                                                            )}
                                                        </>
                                                    )}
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
