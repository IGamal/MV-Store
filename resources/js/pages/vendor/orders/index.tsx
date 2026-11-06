import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useTableSort } from '@/hooks/use-table-sort';
import { SortableHeader } from '@/components/ui/sortable-header';
import { SortControlToolbar } from '@/components/ui/sort-control-toolbar';
import { Button } from '@/components/ui/button';
import {
    ShoppingCart,
    CheckCircle2,
    XCircle,
    Truck,
    PackageCheck,
    User,
    MapPin,
    LayoutList,
    Table as TableIcon,
} from 'lucide-react';

interface OrderItemData {
    id: number;
    price: string;
    quantity: number;
    vendor_earning: string;
    fulfillment_status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
    created_at: string;
    product_name: { en: string; ar: string };
    product?: { sku: string };
    order: {
        order_number: string;
        created_at: string;
        shipping_address?: {
            city?: string;
            street?: string;
            country?: string;
        };
        user?: {
            name: string;
            email: string;
            phone?: string;
        };
    };
}

export default function VendorOrders({ orderItems = [] }: { orderItems: OrderItemData[] }) {
    const { t, resolveBilingual } = useLocale();
    const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

    const { sortedItems, sortKey, sortDirection, handleSort, resetSort, setSortDirection } =
        useTableSort<OrderItemData>(orderItems, {
            defaultKey: 'created_at',
            defaultDirection: 'desc',
            selectors: {
                vendor_earning: (item) => Number(item.vendor_earning),
                price: (item) => Number(item.price),
                quantity: (item) => Number(item.quantity),
                'order.order_number': (item) => item.order?.order_number ?? '',
                'product_name': (item) => resolveBilingual(item.product_name),
            },
        });

    const sortOptions = [
        { key: 'created_at', label: t('sort.date') },
        { key: 'vendor_earning', label: t('sort.total') },
        { key: 'order.order_number', label: t('sort.order') },
        { key: 'product_name', label: t('sort.name') },
        { key: 'fulfillment_status', label: t('sort.status') },
    ];

    const updateStatus = (id: number, status: string) => {
        router.patch(`/vendor/orders/${id}/status`, { status });
    };

    return (
        <PanelLayout variant="vendor" title="Customer Orders">
            <Head title="Orders - Vendor Portal" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <ShoppingCart className="size-6 text-primary" />
                            <span>{t('panel.orders')}</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            Customer orders containing items from your store. Accept orders to begin packaging and shipment.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <div className="inline-flex items-center bg-muted/60 p-1 rounded-xl border border-border/60">
                            <Button
                                type="button"
                                variant={viewMode === 'table' ? 'default' : 'ghost'}
                                size="sm"
                                onClick={() => setViewMode('table')}
                                className="h-7 px-2.5 text-xs gap-1.5"
                            >
                                <TableIcon className="size-3.5" />
                                <span className="hidden sm:inline">Table</span>
                            </Button>
                            <Button
                                type="button"
                                variant={viewMode === 'cards' ? 'default' : 'ghost'}
                                size="sm"
                                onClick={() => setViewMode('cards')}
                                className="h-7 px-2.5 text-xs gap-1.5"
                            >
                                <LayoutList className="size-3.5" />
                                <span className="hidden sm:inline">Cards</span>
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
                    totalCount={orderItems.length}
                    countLabel="Orders"
                />

                {/* View Mode: Table */}
                {viewMode === 'table' ? (
                    <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                        <div className="overflow-x-auto">
                            <table className="w-full text-xs text-left">
                                <thead className="bg-muted/50 border-b border-border/70 text-muted-foreground font-semibold uppercase tracking-wider">
                                    <tr>
                                        <SortableHeader
                                            sortKey="order.order_number"
                                            currentKey={sortKey}
                                            currentDirection={sortDirection}
                                            onSort={handleSort}
                                        >
                                            Order #
                                        </SortableHeader>
                                        <SortableHeader
                                            sortKey="product_name"
                                            currentKey={sortKey}
                                            currentDirection={sortDirection}
                                            onSort={handleSort}
                                        >
                                            Product
                                        </SortableHeader>
                                        <SortableHeader
                                            sortKey="quantity"
                                            currentKey={sortKey}
                                            currentDirection={sortDirection}
                                            onSort={handleSort}
                                        >
                                            Qty
                                        </SortableHeader>
                                        <SortableHeader
                                            sortKey="vendor_earning"
                                            currentKey={sortKey}
                                            currentDirection={sortDirection}
                                            onSort={handleSort}
                                        >
                                            Net Earning
                                        </SortableHeader>
                                        <SortableHeader
                                            sortKey="created_at"
                                            currentKey={sortKey}
                                            currentDirection={sortDirection}
                                            onSort={handleSort}
                                        >
                                            Date
                                        </SortableHeader>
                                        <SortableHeader
                                            sortKey="fulfillment_status"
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
                                                No orders placed for your store products yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        sortedItems.map((item) => (
                                            <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                                                <td className="py-3 px-4 font-bold text-foreground">
                                                    #{item.order?.order_number}
                                                </td>
                                                <td className="py-3 px-4">
                                                    <div className="font-semibold text-foreground">
                                                        {resolveBilingual(item.product_name, 'Product')}
                                                    </div>
                                                    <div className="text-[11px] text-muted-foreground">
                                                        Customer: {item.order?.user?.name}
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4 font-medium">
                                                    {item.quantity}
                                                </td>
                                                <td className="py-3 px-4 font-bold text-emerald-600 dark:text-emerald-400">
                                                    ${Number(item.vendor_earning).toFixed(2)}
                                                </td>
                                                <td className="py-3 px-4 text-muted-foreground whitespace-nowrap">
                                                    {new Date(item.created_at).toLocaleDateString()}
                                                </td>
                                                <td className="py-3 px-4">
                                                    <span
                                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                                            item.fulfillment_status === 'pending'
                                                                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                                                : item.fulfillment_status === 'processing'
                                                                ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                                                                : item.fulfillment_status === 'shipped'
                                                                ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20'
                                                                : item.fulfillment_status === 'delivered'
                                                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                                                : 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
                                                        }`}
                                                    >
                                                        {item.fulfillment_status}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4 text-end">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        {item.fulfillment_status === 'pending' && (
                                                            <>
                                                                <Button
                                                                    size="sm"
                                                                    onClick={() => updateStatus(item.id, 'processing')}
                                                                    className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                                                                >
                                                                    <CheckCircle2 className="size-3" />
                                                                    <span>Accept</span>
                                                                </Button>
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={() => updateStatus(item.id, 'cancelled')}
                                                                    className="h-7 text-xs gap-1 text-destructive border-destructive/30 hover:bg-destructive/10"
                                                                >
                                                                    <XCircle className="size-3" />
                                                                    <span>Decline</span>
                                                                </Button>
                                                            </>
                                                        )}

                                                        {item.fulfillment_status === 'processing' && (
                                                            <Button
                                                                size="sm"
                                                                onClick={() => updateStatus(item.id, 'shipped')}
                                                                className="h-7 text-xs gap-1"
                                                            >
                                                                <Truck className="size-3" />
                                                                <span>Ship</span>
                                                            </Button>
                                                        )}

                                                        {item.fulfillment_status === 'shipped' && (
                                                            <Button
                                                                size="sm"
                                                                onClick={() => updateStatus(item.id, 'delivered')}
                                                                className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                                                            >
                                                                <PackageCheck className="size-3" />
                                                                <span>Deliver</span>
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
                ) : (
                    /* View Mode: Cards */
                    <div className="space-y-4">
                        {sortedItems.length === 0 ? (
                            <div className="rounded-2xl border border-border/70 bg-card p-12 text-center text-xs text-muted-foreground">
                                No orders placed for your store products yet.
                            </div>
                        ) : (
                            sortedItems.map((item) => (
                                <div
                                    key={item.id}
                                    className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 shadow-xs space-y-4"
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border/60">
                                        <div>
                                            <div className="flex items-center gap-2.5">
                                                <span className="font-bold text-base text-foreground">
                                                    Order #{item.order?.order_number}
                                                </span>
                                                <span
                                                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                                                        item.fulfillment_status === 'pending'
                                                            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                                            : item.fulfillment_status === 'processing'
                                                            ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                                                            : item.fulfillment_status === 'shipped'
                                                            ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20'
                                                            : item.fulfillment_status === 'delivered'
                                                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                                            : 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
                                                    }`}
                                                >
                                                    {item.fulfillment_status}
                                                </span>
                                            </div>
                                            <div className="text-xs text-muted-foreground mt-0.5">
                                                Received on {new Date(item.created_at).toLocaleDateString()}
                                            </div>
                                        </div>

                                        <div className="text-start sm:text-end">
                                            <div className="text-sm font-semibold text-muted-foreground">
                                                Your Net Earning:
                                            </div>
                                            <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                                                ${Number(item.vendor_earning).toFixed(2)}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Product details */}
                                    <div className="p-3.5 rounded-xl bg-muted/40 border border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                                        <div>
                                            <div className="font-bold text-sm text-foreground">
                                                {resolveBilingual(item.product_name, 'Product')}
                                            </div>
                                            <div className="text-muted-foreground mt-0.5">
                                                Qty: <span className="font-semibold text-foreground">{item.quantity}</span> • Unit Price: ${Number(item.price).toFixed(2)}
                                            </div>
                                        </div>

                                        {/* Action Buttons to Accept or Decline */}
                                        <div className="flex flex-wrap items-center gap-2 pt-2 sm:pt-0">
                                            {item.fulfillment_status === 'pending' && (
                                                <>
                                                    <Button
                                                        size="sm"
                                                        onClick={() => updateStatus(item.id, 'processing')}
                                                        className="h-8 gap-1.5 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                                                    >
                                                        <CheckCircle2 className="size-3.5" />
                                                        <span>Accept Order</span>
                                                    </Button>

                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() => updateStatus(item.id, 'cancelled')}
                                                        className="h-8 gap-1.5 font-semibold text-destructive border-destructive/30 hover:bg-destructive/10"
                                                    >
                                                        <XCircle className="size-3.5" />
                                                        <span>Decline</span>
                                                    </Button>
                                                </>
                                            )}

                                            {item.fulfillment_status === 'processing' && (
                                                <Button
                                                    size="sm"
                                                    onClick={() => updateStatus(item.id, 'shipped')}
                                                    className="h-8 gap-1.5 font-semibold"
                                                >
                                                    <Truck className="size-3.5" />
                                                    <span>Mark as Shipped</span>
                                                </Button>
                                            )}

                                            {item.fulfillment_status === 'shipped' && (
                                                <Button
                                                    size="sm"
                                                    onClick={() => updateStatus(item.id, 'delivered')}
                                                    className="h-8 gap-1.5 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                                                >
                                                    <PackageCheck className="size-3.5" />
                                                    <span>Mark as Delivered</span>
                                                </Button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Customer & Shipping Info */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-muted-foreground">
                                        <div className="flex items-center gap-2">
                                            <User className="size-3.5 text-primary" />
                                            <span>
                                                Customer: <span className="font-semibold text-foreground">{item.order?.user?.name}</span> ({item.order?.user?.email})
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <MapPin className="size-3.5 text-primary" />
                                            <span>
                                                Ship to: {item.order?.shipping_address?.street}, {item.order?.shipping_address?.city}
                                            </span>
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
