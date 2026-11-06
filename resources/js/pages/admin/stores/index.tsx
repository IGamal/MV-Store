import { Head, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useTableSort } from '@/hooks/use-table-sort';
import { SortableHeader } from '@/components/ui/sortable-header';
import { Button } from '@/components/ui/button';
import { Store as StoreIcon, CheckCircle2, Ban, ShieldCheck, Mail, Phone } from 'lucide-react';

interface StoreItem {
    id: number;
    name: { en: string; ar: string };
    slug: string;
    description?: { en: string; ar: string };
    status: 'pending' | 'approved' | 'suspended' | 'rejected';
    balance: string;
    commission_rate: string;
    products_count: number;
    user: {
        id: number;
        name: string;
        email: string;
        phone?: string | null;
    };
}

export default function AdminStores({ stores = [] }: { stores: StoreItem[] }) {
    const { t, resolveBilingual } = useLocale();

    const { sortedItems, sortKey, sortDirection, handleSort } = useTableSort<StoreItem>(stores, {
        defaultKey: 'name.en',
        defaultDirection: 'asc',
        selectors: {
            commission_rate: (st) => Number(st.commission_rate),
            products_count: (st) => Number(st.products_count),
        },
    });

    const updateStatus = (id: number, status: string) => {
        router.patch(`/admin/stores/${id}/status`, { status });
    };

    return (
        <PanelLayout variant="admin" title="Stores Management">
            <Head title="Stores - Admin Console" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <StoreIcon className="size-6 text-primary" />
                            <span>{t('panel.stores')}</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            Approve, monitor, or block vendor stores operating on the platform.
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
                                        sortKey="user.name"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        Vendor Owner
                                    </SortableHeader>
                                    <SortableHeader
                                        sortKey="commission_rate"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        Commission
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
                                            No vendor stores registered yet.
                                        </td>
                                    </tr>
                                ) : (
                                    sortedItems.map((st) => (
                                        <tr key={st.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-3.5 px-4 font-semibold text-foreground">
                                                {st.name?.en}
                                            </td>
                                            <td className="py-3.5 px-4 font-arabic font-medium">
                                                {st.name?.ar}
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
                                                            : st.status === 'suspended'
                                                            ? 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
                                                            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                                    }`}
                                                >
                                                    {st.status}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-end">
                                                <div className="flex items-center justify-end gap-2">
                                                    {st.status !== 'approved' && (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => updateStatus(st.id, 'approved')}
                                                            className="h-7 text-xs border-emerald-500/50 text-emerald-600 hover:bg-emerald-500/10"
                                                        >
                                                            <CheckCircle2 className="size-3.5 me-1 text-emerald-600" />
                                                            <span>{t('action.approve')}</span>
                                                        </Button>
                                                    )}

                                                    {st.status !== 'suspended' && (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => updateStatus(st.id, 'suspended')}
                                                            className="h-7 text-xs border-red-500/50 text-red-600 hover:bg-red-500/10"
                                                        >
                                                            <Ban className="size-3.5 me-1 text-red-600" />
                                                            <span>{t('action.block')}</span>
                                                        </Button>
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
