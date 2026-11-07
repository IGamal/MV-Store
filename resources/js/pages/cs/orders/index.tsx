import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    ShoppingCart,
    Search,
    Package,
    Clock,
    Truck,
    CheckCircle2,
    XCircle,
    User,
    Store as StoreIcon,
    ExternalLink,
    MessageSquare,
    DollarSign,
    CreditCard,
    ArrowRight,
    ArrowLeft,
} from 'lucide-react';

interface OrderItemRow {
    id: number;
    product_name: string;
    price: string | number;
    quantity: number;
    vendor?: { id: number; name: string } | null;
}

interface SupportChatSnippet {
    id: number;
    status: string;
    subject: string;
    priority: string;
}

interface OrderRow {
    id: number;
    order_number: string;
    status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'declined' | 'cancelled';
    currency: string;
    total: string | number;
    payment_method: string;
    payment_status: string;
    created_at: string;
    user?: { id: number; name: string; email: string; phone?: string } | null;
    items: OrderItemRow[];
    support_chats: SupportChatSnippet[];
}

interface CSOrdersIndexProps {
    orders: {
        data: OrderRow[];
        current_page: number;
        last_page: number;
        total: number;
        links: { url?: string | null; label: string; active: boolean }[];
    };
    filters: {
        q?: string;
        status?: string;
    };
}

export default function CSOrdersIndex({ orders, filters }: CSOrdersIndexProps) {
    const { t, isRtl } = useLocale();
    const [searchQuery, setSearchQuery] = useState(filters.q || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/cs/orders',
            { q: searchQuery, status: statusFilter },
            { preserveState: true }
        );
    };

    const handleStatusTab = (st: string) => {
        setStatusFilter(st);
        router.get(
            '/cs/orders',
            { q: searchQuery, status: st },
            { preserveState: true }
        );
    };

    const getOrderStatusBadge = (status: string) => {
        switch (status) {
            case 'pending':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        <Clock className="size-3" />
                        <span>Pending</span>
                    </span>
                );
            case 'processing':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                        <Package className="size-3" />
                        <span>Processing</span>
                    </span>
                );
            case 'shipped':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                        <Truck className="size-3" />
                        <span>Shipped</span>
                    </span>
                );
            case 'delivered':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 className="size-3" />
                        <span>Delivered</span>
                    </span>
                );
            case 'declined':
            case 'cancelled':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-destructive/10 text-destructive border border-destructive/20">
                        <XCircle className="size-3" />
                        <span>{status.charAt(0).toUpperCase() + status.slice(1)}</span>
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-muted text-muted-foreground border border-border">
                        <span>{status}</span>
                    </span>
                );
        }
    };

    return (
        <PanelLayout variant="cs">
            <Head title={t('cs.orders_title')} />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-black tracking-tight text-foreground">
                            {t('cs.orders_title')}
                        </h1>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            {t('cs.orders_subtitle')}
                        </p>
                    </div>

                    <Button variant="outline" asChild className="rounded-xl font-bold text-xs gap-2">
                        <Link href="/cs/dashboard">
                            <MessageSquare className="size-3.5" />
                            <span>Return to Live Chats</span>
                        </Link>
                    </Button>
                </div>

                {/* Search Bar & Status Filters */}
                <div className="bg-card border border-border/80 rounded-2xl p-4 shadow-2xs space-y-3.5">
                    {/* Status Tabs */}
                    <div className="flex flex-wrap items-center gap-1.5">
                        {[
                            { key: 'all', label: 'All Orders' },
                            { key: 'pending', label: 'Pending' },
                            { key: 'processing', label: 'Processing' },
                            { key: 'shipped', label: 'Shipped' },
                            { key: 'delivered', label: 'Delivered' },
                            { key: 'declined', label: 'Declined' },
                            { key: 'cancelled', label: 'Cancelled' },
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => handleStatusTab(tab.key)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                    statusFilter === tab.key
                                        ? 'bg-primary text-primary-foreground shadow-xs'
                                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Search Input */}
                    <form onSubmit={handleSearch} className="flex items-center gap-2">
                        <div className="relative flex-1">
                            <Search className="size-4 absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={t('cs.search_order_placeholder')}
                                className="ps-10 h-11 rounded-xl text-xs bg-muted/20"
                            />
                        </div>
                        <Button type="submit" className="h-11 px-5 rounded-xl font-bold text-xs">
                            <span>{t('cs.search_button')}</span>
                        </Button>
                    </form>
                </div>

                {/* Orders List / Table */}
                <div className="bg-card border border-border/80 rounded-3xl shadow-xs overflow-hidden">
                    {orders.data.length === 0 ? (
                        <div className="text-center py-16 p-6">
                            <div className="size-14 rounded-2xl bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto mb-3">
                                <ShoppingCart className="size-6" />
                            </div>
                            <h3 className="font-bold text-base text-foreground mb-1">
                                {t('cs.order_not_found')}
                            </h3>
                            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                                Check the order number or search terms and try again.
                            </p>
                        </div>
                    ) : (
                        <div className="divide-y divide-border/60">
                            {orders.data.map((order) => (
                                <div
                                    key={order.id}
                                    className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-muted/20 transition-all"
                                >
                                    <div className="space-y-2 flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-2.5">
                                            <span className="font-mono font-black text-sm sm:text-base text-primary">
                                                {order.order_number}
                                            </span>
                                            {getOrderStatusBadge(order.status)}
                                            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-muted text-muted-foreground border border-border">
                                                {order.payment_method} ({order.payment_status})
                                            </span>
                                            {order.support_chats.length > 0 && (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                                    <MessageSquare className="size-3" />
                                                    <span>{order.support_chats.length} Support Ticket(s)</span>
                                                </span>
                                            )}
                                        </div>

                                        {/* Customer and products snippet */}
                                        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                                            <div className="flex items-center gap-1.5 text-foreground font-semibold">
                                                <User className="size-3.5 text-muted-foreground" />
                                                <span>{order.user?.name || 'Customer'}</span>
                                                <span className="text-muted-foreground font-normal font-mono">
                                                    ({order.user?.email})
                                                </span>
                                            </div>
                                            <span>•</span>
                                            <span>{order.items.length} Product(s)</span>
                                            <span>•</span>
                                            <span>
                                                Placed on{' '}
                                                {new Date(order.created_at).toLocaleDateString([], {
                                                    year: 'numeric',
                                                    month: 'short',
                                                    day: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                })}
                                            </span>
                                        </div>

                                        {/* Vendors involved */}
                                        <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-muted-foreground">
                                            <StoreIcon className="size-3 text-primary" />
                                            <span>Vendors:</span>
                                            {Array.from(new Set(order.items.map((i) => i.vendor?.name).filter(Boolean))).map((vName, idx) => (
                                                <span key={idx} className="font-semibold text-foreground">
                                                    {vName}{idx < order.items.length - 1 ? ',' : ''}
                                                </span>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Right Side: Total Price & Inspect Button */}
                                    <div className="flex items-center justify-between lg:justify-end gap-4 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-border/50">
                                        <div className="text-start lg:text-end">
                                            <span className="text-[11px] text-muted-foreground block">Grand Total:</span>
                                            <span className="text-lg font-black text-foreground">
                                                ${Number(order.total).toFixed(2)}
                                            </span>
                                        </div>

                                        <Button asChild size="sm" className="rounded-xl font-bold text-xs gap-1.5 h-9">
                                            <Link href={`/cs/orders/${order.order_number}`}>
                                                <ExternalLink className="size-3.5" />
                                                <span>Inspect Details</span>
                                            </Link>
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Pagination */}
                    {orders.last_page > 1 && (
                        <div className="p-4 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
                            <span>
                                Showing page {orders.current_page} of {orders.last_page} ({orders.total} orders)
                            </span>
                            <div className="flex items-center gap-1">
                                {orders.links.map((link, idx) => (
                                    <Link
                                        key={idx}
                                        href={link.url || '#'}
                                        preserveState
                                        className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                                            link.active
                                                ? 'bg-primary text-primary-foreground'
                                                : link.url
                                                ? 'hover:bg-muted text-foreground'
                                                : 'text-muted-foreground/40 cursor-not-allowed'
                                        }`}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </PanelLayout>
    );
}
