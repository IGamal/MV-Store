import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { translatePaymentMethod, translateStatus } from '@/lib/labels';
import { useTableSort } from '@/hooks/use-table-sort';
import { SortableHeader } from '@/components/ui/sortable-header';
import { SortControlToolbar } from '@/components/ui/sort-control-toolbar';
import { Button } from '@/components/ui/button';
import { ShoppingCart, User, Store, MapPin, LayoutList, Table as TableIcon, ExternalLink } from 'lucide-react';

interface OrderItem {
    id: number;
    order_number: string;
    status: string;
    currency: string;
    total: string;
    subtotal: string;
    shipping_fee: string;
    payment_method: string;
    payment_status: string;
    created_at: string;
    shipping_address?: {
        city?: string;
        street?: string;
        country?: string;
        full_name?: string;
        phone?: string;
    };
    user?: {
        name: string;
        email: string;
        phone?: string;
    };
    items?: Array<{
        id: number;
        product_name: { en: string; ar: string };
        price: string;
        quantity: number;
        fulfillment_status: string;
        product?: { slug?: string };
        store?: { name: { en: string; ar: string }; slug?: string };
    }>;
}

export default function AdminOrders({ orders = [] }: { orders: OrderItem[] }) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();
    const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

    const { sortedItems, sortKey, sortDirection, handleSort, resetSort, setSortDirection } =
        useTableSort<OrderItem>(orders, {
            defaultKey: 'created_at',
            defaultDirection: 'desc',
            selectors: {
                total: (ord) => Number(ord.total),
                'user.name': (ord) => ord.user?.name ?? '',
                items_count: (ord) => ord.items?.length ?? 0,
            },
        });

    const sortOptions = [
        { key: 'created_at', label: t('sort.date') },
        { key: 'total', label: t('sort.total') },
        { key: 'order_number', label: t('sort.order') },
        { key: 'user.name', label: t('sort.name') },
        { key: 'status', label: t('sort.status') },
    ];

    return (
        <PanelLayout variant="admin" title={isRtl ? 'طلبات العملاء' : 'Customer Orders'}>
            <Head title={isRtl ? 'الطلبات - لوحة الإدارة' : 'Orders - Admin Console'} />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <ShoppingCart className="size-6 text-primary" />
                            <span>{t('panel.orders')}</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            {isRtl
                                ? 'اطلاع شامل على جميع الطلبات المقدمة من العملاء عبر جميع التجار.'
                                : 'Full visibility into all orders placed by customers across all vendors.'}
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <div className="inline-flex items-center bg-muted/60 p-1 rounded-xl border border-border/60">
                            <Button
                                type="button"
                                variant={viewMode === 'table' ? 'default' : 'ghost'}
                                size="sm"
                                onClick={() => setViewMode('table')}
                                className="h-7 px-2.5 text-xs gap-1.5 cursor-pointer"
                            >
                                <TableIcon className="size-3.5" />
                                <span className="hidden sm:inline">{isRtl ? 'جدول' : 'Table'}</span>
                            </Button>
                            <Button
                                type="button"
                                variant={viewMode === 'cards' ? 'default' : 'ghost'}
                                size="sm"
                                onClick={() => setViewMode('cards')}
                                className="h-7 px-2.5 text-xs gap-1.5 cursor-pointer"
                            >
                                <LayoutList className="size-3.5" />
                                <span className="hidden sm:inline">{isRtl ? 'بطاقات' : 'Cards'}</span>
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Sort Control Toolbar */}
                <SortControlToolbar
                    options={sortOptions}
                    sortKey={sortKey}
                    sortDirection={sortDirection}
                    onSort={handleSort}
                    onToggleDirection={() => setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'))}
                    onReset={resetSort}
                    totalCount={orders.length}
                    countLabel={isRtl ? 'طلبات' : 'Orders'}
                />

                {/* View Mode: Table */}
                {viewMode === 'table' ? (
                    <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                        <div className="overflow-x-auto">
                            <table className="w-full text-xs text-start">
                                <thead className="bg-muted/50 border-b border-border/70 text-muted-foreground font-semibold uppercase tracking-wider text-[11px]">
                                    <tr>
                                        <SortableHeader
                                            sortKey="order_number"
                                            currentKey={sortKey}
                                            currentDirection={sortDirection}
                                            onSort={handleSort}
                                        >
                                            {isRtl ? 'رقم الطلب' : 'Order #'}
                                        </SortableHeader>
                                        <SortableHeader
                                            sortKey="user.name"
                                            currentKey={sortKey}
                                            currentDirection={sortDirection}
                                            onSort={handleSort}
                                        >
                                            {isRtl ? 'العميل' : 'Customer'}
                                        </SortableHeader>
                                        <SortableHeader
                                            sortKey="created_at"
                                            currentKey={sortKey}
                                            currentDirection={sortDirection}
                                            onSort={handleSort}
                                        >
                                            {t('sort.date')}
                                        </SortableHeader>
                                        <SortableHeader
                                            sortKey="items_count"
                                            currentKey={sortKey}
                                            currentDirection={sortDirection}
                                            onSort={handleSort}
                                        >
                                            {isRtl ? 'المنتجات' : 'Items'}
                                        </SortableHeader>
                                        <SortableHeader
                                            sortKey="total"
                                            currentKey={sortKey}
                                            currentDirection={sortDirection}
                                            onSort={handleSort}
                                        >
                                            {t('sort.total')}
                                        </SortableHeader>
                                        <SortableHeader
                                            sortKey="payment_status"
                                            currentKey={sortKey}
                                            currentDirection={sortDirection}
                                            onSort={handleSort}
                                        >
                                            {isRtl ? 'الدفع' : 'Payment'}
                                        </SortableHeader>
                                        <SortableHeader
                                            sortKey="status"
                                            currentKey={sortKey}
                                            currentDirection={sortDirection}
                                            onSort={handleSort}
                                        >
                                            {t('action.status')}
                                        </SortableHeader>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border/60">
                                    {sortedItems.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="py-8 text-center text-muted-foreground">
                                                {isRtl ? 'لم يتم العثور على طلبات للعملاء.' : 'No customer orders found.'}
                                            </td>
                                        </tr>
                                    ) : (
                                        sortedItems.map((ord) => (
                                            <tr key={ord.id} className="hover:bg-muted/30 transition-colors">
                                                <td className="py-3 px-4 font-bold text-foreground">
                                                    <Link
                                                        href={`/admin/orders/${ord.order_number}`}
                                                        className="inline-flex items-center gap-1.5 text-primary hover:underline group"
                                                    >
                                                        <span>{ord.order_number}</span>
                                                        <ExternalLink className="size-3 text-muted-foreground group-hover:text-primary transition-colors" />
                                                    </Link>
                                                </td>
                                                <td className="py-3 px-4">
                                                    <div>
                                                        <span className="font-semibold text-foreground">
                                                            {ord.user?.name}
                                                        </span>
                                                        <div className="text-[11px] text-muted-foreground">
                                                            {ord.user?.email}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4 text-muted-foreground whitespace-nowrap">
                                                    {new Date(ord.created_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')}
                                                </td>
                                                <td className="py-3 px-4 font-medium">
                                                    {ord.items?.length || 0} {isRtl ? 'عنصر' : 'item(s)'}
                                                </td>
                                                <td className="py-3 px-4 font-bold text-foreground">
                                                    {format(ord.total)}
                                                </td>
                                                <td className="py-3 px-4">
                                                    <span
                                                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                                                            ord.payment_status === 'paid'
                                                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                                                : ord.payment_status === 'refunded' || ord.payment_status === 'failed' || ord.payment_status === 'partially_refunded'
                                                                ? 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'
                                                                : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                                                        }`}
                                                    >
                                                        {translateStatus(ord.payment_status, isRtl)}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4">
                                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-primary/10 text-primary border border-primary/20">
                                                        {translateStatus(ord.status, isRtl)}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    /* View Mode: Cards */
                    <div className="space-y-4">
                        {sortedItems.length === 0 ? (
                            <div className="rounded-2xl border border-border/70 bg-card p-12 text-center text-xs text-muted-foreground">
                                {isRtl ? 'لم يتم تقديم أي طلبات حتى الآن.' : 'No customer orders placed yet.'}
                            </div>
                        ) : (
                            sortedItems.map((ord) => (
                                <div
                                    key={ord.id}
                                    className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 shadow-xs space-y-4"
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border/60">
                                        <div>
                                            <div className="flex items-center gap-2.5">
                                                <Link
                                                    href={`/admin/orders/${ord.order_number}`}
                                                    className="font-bold text-base text-foreground hover:text-primary inline-flex items-center gap-1.5 group transition-colors"
                                                >
                                                    <span dir="ltr" className="inline-block">{ord.order_number}</span>
                                                    <ExternalLink className="size-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                                                </Link>
                                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 uppercase">
                                                    {translateStatus(ord.status, isRtl)}
                                                </span>
                                            </div>
                                            <div className="text-xs text-muted-foreground mt-0.5">
                                                {isRtl ? 'تاريخ الطلب: ' : 'Placed on '}{new Date(ord.created_at).toLocaleDateString(isRtl ? 'ar-EG' : undefined)}
                                            </div>
                                        </div>

                                        <div className="text-start sm:text-end">
                                            <div className="text-lg font-bold text-foreground">
                                                {format(ord.total)}
                                            </div>
                                            <span
                                                className={`text-xs font-medium ${
                                                    ord.payment_status === 'paid'
                                                        ? 'text-emerald-600 dark:text-emerald-400'
                                                        : ord.payment_status === 'refunded' || ord.payment_status === 'failed' || ord.payment_status === 'partially_refunded'
                                                        ? 'text-red-600 dark:text-red-400'
                                                        : 'text-amber-600 dark:text-amber-400'
                                                }`}
                                            >
                                                {isRtl ? 'الدفع: ' : 'Payment: '}{translateStatus(ord.payment_status, isRtl)} ({translatePaymentMethod(ord.payment_method, isRtl)})
                                            </span>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-muted-foreground">
                                        <div className="flex items-start gap-2 bg-muted/30 p-3 rounded-xl border border-border/50">
                                            <User className="size-4 text-primary shrink-0 mt-0.5" />
                                            <div className="min-w-0">
                                                <span className="font-semibold text-foreground">{isRtl ? 'العميل:' : 'Customer:'}</span>{' '}
                                                {ord.user?.name} ({ord.user?.email})
                                                {ord.user?.phone && (
                                                    <div>
                                                        {isRtl ? 'الهاتف: ' : 'Phone: '}
                                                        <span dir="ltr" className="inline-block">{ord.user.phone}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-2 bg-muted/30 p-3 rounded-xl border border-border/50">
                                            <MapPin className="size-4 text-primary shrink-0 mt-0.5" />
                                            <div>
                                                <span className="font-semibold text-foreground">{isRtl ? 'عنوان الشحن:' : 'Shipping Address:'}</span>{' '}
                                                {[ord.shipping_address?.street, ord.shipping_address?.city].filter(Boolean).join(', ') || (isRtl ? 'غير متوفر' : 'Not specified')}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Items Breakdown */}
                                    <div className="pt-2">
                                        <div className="text-xs font-semibold text-foreground mb-2">
                                            {isRtl ? `منتجات الطلب (${ord.items?.length || 0})` : `Order Items (${ord.items?.length || 0})`}
                                        </div>
                                        <div className="divide-y divide-border/50 rounded-xl border border-border/60 bg-background/50">
                                            {ord.items?.map((item) => (
                                                <div
                                                    key={item.id}
                                                    className="p-3 flex items-center justify-between text-xs"
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div>
                                                            <span className="font-semibold text-foreground">
                                                                {resolveBilingual(item.product_name, isRtl ? 'منتج' : 'Product')}
                                                            </span>
                                                            <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                                                                <Store className="size-3 text-primary" />
                                                                <span>{isRtl ? 'التاجر:' : 'Vendor:'}</span>
                                                                {item.store?.slug ? (
                                                                    <Link href={`/stores/${item.store.slug}`} className="hover:text-primary hover:underline">
                                                                        {resolveBilingual(item.store.name, isRtl ? 'متجر' : 'Store')}
                                                                    </Link>
                                                                ) : (
                                                                    <span>{resolveBilingual(item.store?.name, isRtl ? 'متجر' : 'Store')}</span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="text-end">
                                                        <div className="font-semibold text-foreground">
                                                            {item.quantity} × {format(item.price)}
                                                        </div>
                                                        <span className="text-[10px] text-muted-foreground uppercase">
                                                            {isRtl ? 'الحالة: ' : 'Status: '}{translateStatus(item.fulfillment_status, isRtl)}
                                                        </span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>
        </PanelLayout>
    );
}
