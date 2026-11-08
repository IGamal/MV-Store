import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    RotateCcw,
    ArrowLeft,
    ArrowRight,
    User,
    Store as StoreIcon,
    ShoppingCart,
    MapPin,
    Package,
    Clock,
    CheckCircle2,
    XCircle,
    Truck,
    PackageCheck,
    DollarSign,
    ExternalLink,
    AlertCircle,
    FileText,
    Loader2,
} from 'lucide-react';

interface VendorReturnShowProps {
    returnRequest: {
        id: number;
        return_number: string;
        status: 'pending' | 'approved' | 'rejected' | 'in_transit' | 'received' | 'completed' | 'cancelled';
        reason: string;
        preferred_resolution: string;
        refund_amount: string | number;
        shipping_carrier?: string | null;
        tracking_number?: string | null;
        customer_notes?: string | null;
        vendor_notes?: string | null;
        admin_notes?: string | null;
        requested_at?: string | null;
        created_at: string;
        user?: {
            id: number;
            name: string;
            email: string;
            phone?: string | null;
        } | null;
        store?: {
            id: number;
            name: { en: string; ar: string } | string;
            slug: string;
            email?: string | null;
            phone?: string | null;
        } | null;
        order?: {
            id: number;
            order_number: string;
            status: string;
            currency: string;
            subtotal: string | number;
            shipping_fee: string | number;
            discount?: string | number;
            discount_amount?: string | number;
            total: string | number;
            created_at: string;
            shipping_address?: {
                full_name?: string;
                phone?: string;
                street?: string;
                city?: string;
                state?: string;
                country?: string;
            } | null;
        } | null;
        items: Array<{
            id: number;
            quantity: number;
            price: string | number;
            subtotal: string | number;
            condition: string;
            order_item?: {
                id: number;
                product?: {
                    id: number;
                    name: { en: string; ar: string } | string;
                    slug: string;
                    thumbnail?: string | null;
                    sku?: string;
                    price?: string | number;
                } | null;
            } | null;
        }>;
    };
}

export default function VendorReturnShow({ returnRequest }: VendorReturnShowProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const [actionModal, setActionModal] = useState<'approve' | 'reject' | 'complete' | null>(null);
    const [vendorNotes, setVendorNotes] = useState(returnRequest.vendor_notes || '');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleApprove = () => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        router.patch(`/vendor/returns/${returnRequest.id}/approve`, {
            vendor_notes: vendorNotes || 'Return request approved by vendor.',
        }, {
            onSuccess: () => setActionModal(null),
            onFinish: () => setIsSubmitting(false),
        });
    };

    const handleReject = () => {
        if (!vendorNotes.trim()) {
            alert('Please provide a reason for rejecting the return.');
            return;
        }
        if (isSubmitting) return;
        setIsSubmitting(true);
        router.patch(`/vendor/returns/${returnRequest.id}/reject`, {
            vendor_notes: vendorNotes,
        }, {
            onSuccess: () => setActionModal(null),
            onFinish: () => setIsSubmitting(false),
        });
    };

    const handleReceive = () => {
        if (confirm('Confirm return shipment has been received at your store facility?')) {
            router.patch(`/vendor/returns/${returnRequest.id}/receive`);
        }
    };

    const handleComplete = () => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        router.patch(`/vendor/returns/${returnRequest.id}/complete`, {
            vendor_notes: vendorNotes || 'Return accepted and refund approved.',
        }, {
            onSuccess: () => setActionModal(null),
            onFinish: () => setIsSubmitting(false),
        });
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'pending':
                return (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 gap-1.5 py-1 px-3">
                        <Clock className="size-3.5" />
                        <span className="font-bold">Pending Review</span>
                    </Badge>
                );
            case 'approved':
                return (
                    <Badge variant="outline" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 gap-1.5 py-1 px-3">
                        <CheckCircle2 className="size-3.5" />
                        <span className="font-bold">Approved</span>
                    </Badge>
                );
            case 'in_transit':
                return (
                    <Badge variant="outline" className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20 gap-1.5 py-1 px-3">
                        <Truck className="size-3.5" />
                        <span className="font-bold">In Transit</span>
                    </Badge>
                );
            case 'received':
                return (
                    <Badge variant="outline" className="bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20 gap-1.5 py-1 px-3">
                        <PackageCheck className="size-3.5" />
                        <span className="font-bold">Received at Facility</span>
                    </Badge>
                );
            case 'completed':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 gap-1.5 py-1 px-3">
                        <DollarSign className="size-3.5" />
                        <span className="font-bold">Completed & Refunded</span>
                    </Badge>
                );
            case 'rejected':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20 gap-1.5 py-1 px-3">
                        <XCircle className="size-3.5" />
                        <span className="font-bold">Rejected</span>
                    </Badge>
                );
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    return (
        <PanelLayout variant="vendor" title={`Return #${returnRequest.return_number}`}>
            <Head title={`Return #${returnRequest.return_number} - Vendor Portal`} />

            <div className="space-y-6 max-w-6xl mx-auto pb-12">
                {/* Header & Quick Action Buttons */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <Link
                                href="/vendor/returns"
                                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-medium transition-colors"
                            >
                                {isRtl ? <ArrowRight className="size-3.5" /> : <ArrowLeft className="size-3.5" />}
                                <span>Back to Returns</span>
                            </Link>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                                <RotateCcw className="size-6 text-primary" />
                                <span>Return #{returnRequest.return_number}</span>
                            </h1>
                            {getStatusBadge(returnRequest.status)}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Requested by customer on {new Date(returnRequest.requested_at || returnRequest.created_at).toLocaleString()}
                        </p>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-2">
                        {returnRequest.status === 'pending' && (
                            <>
                                <Button
                                    onClick={() => setActionModal('approve')}
                                    className="gap-1.5 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                                >
                                    <CheckCircle2 className="size-4" />
                                    <span>Approve Request</span>
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => setActionModal('reject')}
                                    className="gap-1.5 font-semibold text-destructive border-destructive/30 hover:bg-destructive/10"
                                >
                                    <XCircle className="size-4" />
                                    <span>Reject</span>
                                </Button>
                            </>
                        )}

                        {(returnRequest.status === 'approved' || returnRequest.status === 'in_transit') && (
                            <Button
                                onClick={handleReceive}
                                className="gap-1.5 font-semibold bg-cyan-600 hover:bg-cyan-700 text-white"
                            >
                                <PackageCheck className="size-4" />
                                <span>Mark Package Received</span>
                            </Button>
                        )}

                        {returnRequest.status === 'received' && (
                            <Button
                                onClick={() => setActionModal('complete')}
                                className="gap-1.5 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                            >
                                <DollarSign className="size-4" />
                                <span>Complete & Authorize Refund</span>
                            </Button>
                        )}
                    </div>
                </div>

                {/* 3-Column Info Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Customer Info */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-3">
                        <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                            <User className="size-4 text-primary" />
                            <span>Customer Information</span>
                        </div>
                        <div className="text-xs space-y-1.5 text-muted-foreground">
                            <div>
                                <span className="font-semibold text-foreground">Name:</span> {returnRequest.user?.name || 'Customer'}
                            </div>
                            <div>
                                <span className="font-semibold text-foreground">Email:</span> {returnRequest.user?.email || '—'}
                            </div>
                            {returnRequest.user?.phone && (
                                <div>
                                    <span className="font-semibold text-foreground">Phone:</span> {returnRequest.user.phone}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Storefront Info */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-3">
                        <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                            <StoreIcon className="size-4 text-primary" />
                            <span>Target Storefront</span>
                        </div>
                        <div className="text-xs space-y-1.5 text-muted-foreground">
                            {returnRequest.store ? (
                                <>
                                    <div className="font-semibold text-foreground flex items-center gap-1.5">
                                        <Link
                                            href={`/stores/${returnRequest.store.slug}`}
                                            className="text-primary hover:underline inline-flex items-center gap-1"
                                        >
                                            <span>
                                                {typeof returnRequest.store.name === 'object'
                                                    ? resolveBilingual(returnRequest.store.name)
                                                    : returnRequest.store.name}
                                            </span>
                                            <ExternalLink className="size-3 text-muted-foreground" />
                                        </Link>
                                    </div>
                                    <div className="text-[11px] text-muted-foreground/80">
                                        Slug: {returnRequest.store.slug}
                                    </div>
                                </>
                            ) : (
                                <div>Your Store</div>
                            )}
                        </div>
                    </div>

                    {/* Associated Order */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-3">
                        <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                            <ShoppingCart className="size-4 text-primary" />
                            <span>Linked Order</span>
                        </div>
                        <div className="text-xs space-y-1.5">
                            {returnRequest.order ? (
                                <>
                                    <div className="flex justify-between items-center">
                                        <span className="text-muted-foreground">Order #:</span>
                                        <Link
                                            href={`/vendor/orders/${returnRequest.order.order_number}`}
                                            className="font-mono font-bold text-primary hover:underline inline-flex items-center gap-1"
                                        >
                                            <span>#{returnRequest.order.order_number}</span>
                                            <ExternalLink className="size-3" />
                                        </Link>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Status:</span>
                                        <span className="font-medium text-foreground uppercase">{returnRequest.order.status}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Order Total:</span>
                                        <span className="font-bold text-foreground">${Number(returnRequest.order.total).toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Date:</span>
                                        <span className="text-muted-foreground">{new Date(returnRequest.order.created_at).toLocaleDateString()}</span>
                                    </div>
                                </>
                            ) : (
                                <span className="text-muted-foreground italic">Order details unavailable</span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Return Details Card */}
                <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 shadow-xs space-y-4">
                    <h2 className="text-base font-bold text-foreground flex items-center gap-2 pb-2 border-b border-border/60">
                        <FileText className="size-4 text-primary" />
                        <span>Return Specifications & Reasoning</span>
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                        <div className="bg-muted/30 p-3 rounded-xl border border-border/50">
                            <div className="text-muted-foreground">Reason</div>
                            <div className="font-bold text-foreground text-sm capitalize mt-0.5">
                                {returnRequest.reason.replace(/_/g, ' ')}
                            </div>
                        </div>

                        <div className="bg-muted/30 p-3 rounded-xl border border-border/50">
                            <div className="text-muted-foreground">Requested Resolution</div>
                            <div className="font-bold text-foreground text-sm capitalize mt-0.5">
                                {returnRequest.preferred_resolution.replace(/_/g, ' ')}
                            </div>
                        </div>

                        <div className="bg-muted/30 p-3 rounded-xl border border-border/50">
                            <div className="text-muted-foreground">Claim Amount</div>
                            <div className="font-bold text-emerald-600 dark:text-emerald-400 text-sm mt-0.5">
                                ${Number(returnRequest.refund_amount).toFixed(2)}
                            </div>
                        </div>

                        <div className="bg-muted/30 p-3 rounded-xl border border-border/50">
                            <div className="text-muted-foreground">Tracking Number</div>
                            <div className="font-mono font-bold text-foreground text-sm mt-0.5">
                                {returnRequest.tracking_number ? (
                                    <span>{returnRequest.tracking_number} {returnRequest.shipping_carrier ? `(${returnRequest.shipping_carrier})` : ''}</span>
                                ) : (
                                    <span className="text-muted-foreground font-normal italic">Pending customer shipment</span>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Notes Breakdown */}
                    <div className="space-y-3 pt-2">
                        {returnRequest.customer_notes && (
                            <div className="p-3.5 rounded-xl bg-muted/40 border border-border/60 text-xs">
                                <span className="font-bold text-foreground">Customer Notes:</span>{' '}
                                <span className="text-muted-foreground">{returnRequest.customer_notes}</span>
                            </div>
                        )}

                        {returnRequest.vendor_notes && (
                            <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-700 dark:text-blue-300">
                                <span className="font-bold">Your Store Notes:</span>{' '}
                                <span>{returnRequest.vendor_notes}</span>
                            </div>
                        )}

                        {returnRequest.admin_notes && (
                            <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs text-purple-700 dark:text-purple-300">
                                <span className="font-bold">Marketplace Admin Notes:</span>{' '}
                                <span>{returnRequest.admin_notes}</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Returned Merchandise Table */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <div className="p-4 sm:p-5 border-b border-border/60">
                        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                            <Package className="size-4 text-primary" />
                            <span>Returned Merchandise Items ({returnRequest.items.length})</span>
                        </h2>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-start">
                            <thead className="bg-muted/40 border-b border-border/60 text-muted-foreground font-semibold uppercase text-[11px]">
                                <tr>
                                    <th className="py-3 px-4 text-start">Product Item</th>
                                    <th className="py-3 px-4 text-center">Condition</th>
                                    <th className="py-3 px-4 text-center">Qty</th>
                                    <th className="py-3 px-4 text-center">Unit Price</th>
                                    <th className="py-3 px-4 text-end">Line Subtotal</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {returnRequest.items.map((it) => {
                                    const prod = it.order_item?.product;
                                    const productName = prod?.name
                                        ? (typeof prod.name === 'object' ? resolveBilingual(prod.name) : prod.name)
                                        : 'Product';

                                    return (
                                        <tr key={it.id} className="hover:bg-muted/20 transition-colors">
                                            <td className="py-3.5 px-4">
                                                <div className="flex items-center gap-3">
                                                    {prod?.thumbnail ? (
                                                        <img
                                                            src={prod.thumbnail}
                                                            alt={productName}
                                                            className="size-10 rounded-lg object-cover border border-border/60 shrink-0"
                                                        />
                                                    ) : (
                                                        <div className="size-10 rounded-lg bg-muted flex items-center justify-center shrink-0 border border-border/60">
                                                            <Package className="size-5 text-muted-foreground" />
                                                        </div>
                                                    )}
                                                    <div>
                                                        {prod?.slug ? (
                                                            <Link
                                                                href={`/products/${prod.slug}`}
                                                                className="font-bold text-foreground hover:text-primary hover:underline inline-flex items-center gap-1 group"
                                                            >
                                                                <span>{productName}</span>
                                                                <ExternalLink className="size-3 text-muted-foreground group-hover:text-primary transition-colors" />
                                                            </Link>
                                                        ) : (
                                                            <span className="font-bold text-foreground">{productName}</span>
                                                        )}
                                                        <div className="text-[11px] text-muted-foreground">
                                                            SKU: {prod?.sku || 'N/A'}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4 text-center">
                                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-muted text-foreground border border-border">
                                                    {it.condition}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-center font-bold">
                                                {it.quantity}
                                            </td>
                                            <td className="py-3.5 px-4 text-center font-medium">
                                                ${Number(it.price).toFixed(2)}
                                            </td>
                                            <td className="py-3.5 px-4 text-end font-bold text-emerald-600 dark:text-emerald-400">
                                                ${Number(it.subtotal).toFixed(2)}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Vendor Action Dialog */}
            <Dialog open={!!actionModal} onOpenChange={(open) => !open && setActionModal(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            {actionModal === 'approve' && `Approve Return #${returnRequest.return_number}`}
                            {actionModal === 'reject' && `Reject Return #${returnRequest.return_number}`}
                            {actionModal === 'complete' && `Complete & Authorize Refund #${returnRequest.return_number}`}
                        </DialogTitle>
                        <DialogDescription>
                            {actionModal === 'approve' && 'Approve this return request so the customer can ship the merchandise back to your store.'}
                            {actionModal === 'reject' && 'Please state the reason for rejecting this return request.'}
                            {actionModal === 'complete' && 'Confirm that items have arrived in acceptable condition and authorize the refund.'}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-3 pt-2">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground">
                                {actionModal === 'reject' ? 'Reason for Rejection *' : 'Vendor Notes / Instructions for Customer (Optional)'}
                            </label>
                            <Textarea
                                rows={3}
                                value={vendorNotes}
                                onChange={(e) => setVendorNotes(e.target.value)}
                                placeholder={actionModal === 'reject' ? 'Return does not meet store conditions...' : 'Provide shipping address or remarks...'}
                            />
                        </div>
                    </div>

                    <DialogFooter className="pt-2">
                        <Button variant="outline" disabled={isSubmitting} onClick={() => setActionModal(null)}>
                            Cancel
                        </Button>
                        {actionModal === 'approve' && (
                            <Button
                                disabled={isSubmitting}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-60 gap-1.5"
                                onClick={handleApprove}
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="size-3.5 animate-spin" />
                                        <span>Approving...</span>
                                    </>
                                ) : (
                                    <span>Confirm Approval</span>
                                )}
                            </Button>
                        )}
                        {actionModal === 'reject' && (
                            <Button
                                variant="destructive"
                                disabled={isSubmitting}
                                className="bg-red-600 hover:bg-red-700 text-white disabled:opacity-60 font-semibold shadow-xs gap-1.5"
                                onClick={handleReject}
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="size-3.5 animate-spin" />
                                        <span>Rejecting...</span>
                                    </>
                                ) : (
                                    <span>Confirm Rejection</span>
                                )}
                            </Button>
                        )}
                        {actionModal === 'complete' && (
                            <Button
                                disabled={isSubmitting}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-60 gap-1.5"
                                onClick={handleComplete}
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="size-3.5 animate-spin" />
                                        <span>Processing...</span>
                                    </>
                                ) : (
                                    <span>Complete Return & Refund</span>
                                )}
                            </Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </PanelLayout>
    );
}
