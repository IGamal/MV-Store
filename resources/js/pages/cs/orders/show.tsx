import React from 'react';
import { Head, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import {
    ShoppingCart,
    Package,
    Clock,
    Truck,
    CheckCircle2,
    XCircle,
    User,
    Store as StoreIcon,
    ArrowRight,
    ArrowLeft,
    MapPin,
    CreditCard,
    DollarSign,
    MessageSquare,
    ExternalLink,
    Tag,
} from 'lucide-react';

interface OrderItemDetail {
    id: number;
    product_name: string;
    price: string | number;
    quantity: number;
    subtotal: string | number;
    product?: { id: number; name: any; slug: string; sku?: string } | null;
    vendor?: { id: number; name: string; email: string } | null;
}

interface SupportChatDetail {
    id: number;
    status: string;
    subject: string;
    priority: string;
    category: string;
    created_at: string;
    messages?: { message: string; created_at: string }[];
}

interface CSOrderDetailProps {
    order: {
        id: number;
        order_number: string;
        status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'declined' | 'cancelled';
        currency: string;
        subtotal: string | number;
        tax: string | number;
        shipping_fee: string | number;
        discount: string | number;
        total: string | number;
        payment_method: string;
        payment_status: string;
        shipping_address?: any;
        notes?: string | null;
        created_at: string;
        user?: { id: number; name: string; email: string; phone?: string; created_at: string } | null;
        items: OrderItemDetail[];
        support_chats: SupportChatDetail[];
    };
}

export default function CSOrderDetail({ order }: CSOrderDetailProps) {
    const { t, isRtl } = useLocale();

    const getOrderStatusBadge = (status: string) => {
        switch (status) {
            case 'pending':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        <Clock className="size-3.5" />
                        <span>Pending Approval</span>
                    </span>
                );
            case 'processing':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                        <Package className="size-3.5" />
                        <span>Processing & Packing</span>
                    </span>
                );
            case 'shipped':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                        <Truck className="size-3.5" />
                        <span>Shipped / Out for Delivery</span>
                    </span>
                );
            case 'delivered':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 className="size-3.5" />
                        <span>Delivered</span>
                    </span>
                );
            case 'declined':
            case 'cancelled':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-destructive/10 text-destructive border border-destructive/20">
                        <XCircle className="size-3.5" />
                        <span>{status.toUpperCase()}</span>
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-muted text-muted-foreground border border-border">
                        <span>{status}</span>
                    </span>
                );
        }
    };

    const shipping = order.shipping_address || {};

    return (
        <PanelLayout variant="cs">
            <Head title={`Order ${order.order_number} - Inspection`} />

            <div className="space-y-6">
                {/* Back Nav */}
                <div className="flex items-center justify-between gap-4">
                    <Button variant="ghost" size="sm" asChild className="rounded-xl text-xs gap-1.5 font-bold">
                        <Link href="/cs/orders">
                            {isRtl ? <ArrowRight className="size-3.5" /> : <ArrowLeft className="size-3.5" />}
                            <span>Back to Order Lookup</span>
                        </Link>
                    </Button>

                    <div className="flex items-center gap-2">
                        {order.support_chats.length > 0 && (
                            <Button asChild size="sm" variant="outline" className="rounded-xl text-xs font-bold gap-1.5 border-amber-500/30 text-amber-600 dark:text-amber-400">
                                <Link href={`/cs/chats/${order.support_chats[0].id}`}>
                                    <MessageSquare className="size-3.5" />
                                    <span>Open Related Chat (#{order.support_chats[0].id})</span>
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>

                {/* Top Order Overview Banner */}
                <div className="p-6 bg-card border border-border/80 rounded-3xl shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <span className="text-xs uppercase font-bold text-muted-foreground">Order Number:</span>
                            <span className="font-mono font-black text-xl text-primary">{order.order_number}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Placed on {new Date(order.created_at).toLocaleDateString([], {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                            })}
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        {getOrderStatusBadge(order.status)}
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left: Products & Linked Tickets */}
                    <div className="lg:col-span-8 space-y-6">
                        {/* Order Items Table */}
                        <div className="bg-card border border-border/80 rounded-3xl p-6 shadow-xs space-y-4">
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <Package className="size-4 text-primary" />
                                <span>{t('cs.order_items')} ({order.items.length})</span>
                            </h2>

                            <div className="divide-y divide-border/60">
                                {order.items.map((item) => (
                                    <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                                        <div className="space-y-1 flex-1 min-w-0">
                                            <h4 className="font-bold text-sm text-foreground truncate">
                                                {item.product_name}
                                            </h4>
                                            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                                <div className="flex items-center gap-1">
                                                    <StoreIcon className="size-3 text-primary" />
                                                    <span className="font-semibold text-foreground">
                                                        {item.vendor?.name || 'Store'}
                                                    </span>
                                                </div>
                                                <span>•</span>
                                                <span>Qty: {item.quantity}</span>
                                                <span>•</span>
                                                <span>Unit: ${Number(item.price).toFixed(2)}</span>
                                            </div>
                                        </div>

                                        <div className="text-end shrink-0">
                                            <span className="font-black text-sm text-foreground">
                                                ${(Number(item.price) * item.quantity).toFixed(2)}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Linked Support Chats Section */}
                        <div className="bg-card border border-border/80 rounded-3xl p-6 shadow-xs space-y-4">
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <MessageSquare className="size-4 text-primary" />
                                <span>Support Tickets Linked to this Order ({order.support_chats.length})</span>
                            </h2>

                            {order.support_chats.length === 0 ? (
                                <p className="text-xs text-muted-foreground py-2">
                                    No customer support tickets have been opened for this order yet.
                                </p>
                            ) : (
                                <div className="space-y-2.5">
                                    {order.support_chats.map((chat) => (
                                        <Link
                                            key={chat.id}
                                            href={`/cs/chats/${chat.id}`}
                                            className="p-3.5 rounded-2xl bg-muted/30 border border-border/70 hover:bg-muted/60 transition-colors flex items-center justify-between gap-3 block group"
                                        >
                                            <div>
                                                <div className="flex items-center gap-2 mb-0.5">
                                                    <span className="text-xs font-bold text-primary group-hover:underline">
                                                        Ticket #{chat.id}: {chat.subject}
                                                    </span>
                                                    <span className="text-[10px] font-semibold uppercase px-2 py-0.2 rounded-full bg-card border border-border">
                                                        {chat.status}
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-muted-foreground">
                                                    Opened {new Date(chat.created_at).toLocaleDateString()}
                                                </p>
                                            </div>

                                            <ExternalLink className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right: Customer & Financial Context */}
                    <div className="lg:col-span-4 space-y-6">
                        {/* Financial Breakdown */}
                        <div className="bg-card border border-border/80 rounded-3xl p-5 shadow-xs space-y-3">
                            <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                                <DollarSign className="size-4 text-primary" />
                                <span>{t('cs.order_summary')}</span>
                            </h3>

                            <div className="space-y-2 text-xs divide-y divide-border/40">
                                <div className="flex justify-between py-1">
                                    <span className="text-muted-foreground">Subtotal:</span>
                                    <span className="font-semibold text-foreground">${Number(order.subtotal).toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between py-1">
                                    <span className="text-muted-foreground">Shipping Fee:</span>
                                    <span className="font-semibold text-foreground">${Number(order.shipping_fee).toFixed(2)}</span>
                                </div>
                                {Number(order.discount) > 0 && (
                                    <div className="flex justify-between py-1 text-emerald-600">
                                        <span>Discount:</span>
                                        <span className="font-semibold">-${Number(order.discount).toFixed(2)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between py-1">
                                    <span className="text-muted-foreground">Tax:</span>
                                    <span className="font-semibold text-foreground">${Number(order.tax).toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between pt-2 text-sm">
                                    <span className="font-bold text-foreground">Grand Total:</span>
                                    <span className="font-black text-primary">${Number(order.total).toFixed(2)}</span>
                                </div>
                            </div>

                            <div className="pt-2 text-xs border-t border-border/50">
                                <div className="flex items-center justify-between text-muted-foreground">
                                    <span>Payment Method:</span>
                                    <span className="font-bold text-foreground uppercase">{order.payment_method}</span>
                                </div>
                                <div className="flex items-center justify-between text-muted-foreground mt-1">
                                    <span>Payment Status:</span>
                                    <span className="font-bold text-foreground uppercase">{order.payment_status}</span>
                                </div>
                            </div>
                        </div>

                        {/* Customer Information */}
                        <div className="bg-card border border-border/80 rounded-3xl p-5 shadow-xs space-y-3">
                            <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                                <User className="size-4 text-primary" />
                                <span>{t('cs.order_customer')}</span>
                            </h3>

                            <div className="space-y-1.5 text-xs">
                                <div>
                                    <span className="text-muted-foreground block text-[11px]">Customer Name:</span>
                                    <span className="font-bold text-foreground">{order.user?.name || 'Guest Checkout'}</span>
                                </div>
                                <div>
                                    <span className="text-muted-foreground block text-[11px]">Email:</span>
                                    <span className="font-mono text-foreground">{order.user?.email || '—'}</span>
                                </div>
                                {order.user?.phone && (
                                    <div>
                                        <span className="text-muted-foreground block text-[11px]">Phone:</span>
                                        <span className="font-mono text-foreground">{order.user.phone}</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Shipping Destination */}
                        <div className="bg-card border border-border/80 rounded-3xl p-5 shadow-xs space-y-3">
                            <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                                <MapPin className="size-4 text-primary" />
                                <span>Shipping Address</span>
                            </h3>

                            <div className="text-xs space-y-1 text-muted-foreground">
                                <p className="font-bold text-foreground">{shipping.full_name || shipping.name}</p>
                                <p>{shipping.street || shipping.address_line_1}</p>
                                <p>
                                    {[shipping.city, shipping.district, shipping.postal_code, shipping.country]
                                        .filter(Boolean)
                                        .join(', ')}
                                </p>
                                {shipping.phone && <p className="font-mono pt-1 text-foreground">Phone: {shipping.phone}</p>}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </PanelLayout>
    );
}
