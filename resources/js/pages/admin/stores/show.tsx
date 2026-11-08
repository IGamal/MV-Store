import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    Store as StoreIcon,
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    Ban,
    RotateCcw,
    ExternalLink,
    User,
    Mail,
    Phone,
    MapPin,
    DollarSign,
    Package,
    Calendar,
    Percent,
    ShieldCheck,
    Eye,
    Clock,
    AlertTriangle,
    FileText,
    ShoppingCart,
} from 'lucide-react';
import { toast } from 'sonner';

interface ProductItem {
    id: number;
    name: { en: string; ar: string } | string;
    slug: string;
    sku: string;
    price: string | number;
    stock_quantity: number;
    status: string;
    thumbnail?: string | null;
    created_at: string;
    category?: {
        id: number;
        name: { en: string; ar: string } | string;
    } | null;
    brand?: {
        id: number;
        name: { en: string; ar: string } | string;
    } | null;
}

interface StoreShowProps {
    store: {
        id: number;
        name: { en: string; ar: string } | string;
        slug: string;
        description?: { en: string; ar: string } | string | null;
        logo?: string | null;
        banner?: string | null;
        email?: string | null;
        phone?: string | null;
        address?: string | null;
        balance: string | number;
        commission_rate: string | number;
        status: 'pending' | 'approved' | 'suspended' | 'blocked' | 'rejected' | 'deleted';
        is_featured?: boolean;
        created_at: string;
        deleted_at?: string | null;
        products_count?: number;
        order_items_count?: number;
        return_requests_count?: number;
        user?: {
            id: number;
            name: string;
            email: string;
            phone?: string | null;
            created_at?: string;
        } | null;
        products?: ProductItem[];
    };
}

export default function AdminStoreShow({ store }: StoreShowProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const [isActing, setIsActing] = useState(false);

    const BackIcon = isRtl ? ArrowRight : ArrowLeft;

    const handleUpdateStatus = (newStatus: string) => {
        setIsActing(true);
        router.patch(`/admin/stores/${store.id}/status`, {
            status: newStatus,
        }, {
            preserveScroll: true,
            onFinish: () => setIsActing(false),
            onSuccess: () => {
                if (newStatus === 'approved') toast.success('Storefront approved successfully.');
                else if (newStatus === 'suspended' || newStatus === 'blocked') toast.success('Storefront blocked successfully.');
                else toast.success(`Storefront status updated to ${newStatus}.`);
            },
        });
    };

    const handleRestore = () => {
        setIsActing(true);
        router.post(`/admin/stores/${store.id}/restore`, {}, {
            preserveScroll: true,
            onFinish: () => setIsActing(false),
            onSuccess: () => toast.success('Storefront and products restored successfully.'),
        });
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'approved':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 font-bold uppercase gap-1 text-xs">
                        <CheckCircle2 className="size-3.5" />
                        <span>Approved</span>
                    </Badge>
                );
            case 'pending':
                return (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 font-bold uppercase gap-1 text-xs">
                        <Clock className="size-3.5" />
                        <span>Pending Review</span>
                    </Badge>
                );
            case 'suspended':
            case 'blocked':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20 font-bold uppercase gap-1 text-xs">
                        <Ban className="size-3.5" />
                        <span>Blocked</span>
                    </Badge>
                );
            case 'deleted':
                return (
                    <Badge variant="outline" className="bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border-zinc-500/30 font-bold uppercase gap-1 text-xs">
                        <AlertTriangle className="size-3.5" />
                        <span>Deleted (Soft-Deleted)</span>
                    </Badge>
                );
            default:
                return (
                    <Badge variant="outline" className="text-xs uppercase font-bold">
                        {status}
                    </Badge>
                );
        }
    };

    const getProductStatusBadge = (status: string) => {
        switch (status) {
            case 'published':
            case 'approved':
                return <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">Approved</span>;
            case 'pending':
                return <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">Pending</span>;
            case 'declined':
            case 'rejected':
                return <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20">Declined</span>;
            default:
                return <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-muted text-muted-foreground border border-border">{status}</span>;
        }
    };

    const storeTitle = typeof store.name === 'object' ? resolveBilingual(store.name) : store.name;
    const storeDesc = store.description
        ? (typeof store.description === 'object' ? resolveBilingual(store.description) : store.description)
        : null;

    return (
        <PanelLayout variant="admin" title={`Store: ${storeTitle}`}>
            <Head title={`Store: ${storeTitle} - Admin Console`} />

            <div className="space-y-6 max-w-6xl mx-auto pb-12">
                {/* Back Link */}
                <div>
                    <Link
                        href="/admin/stores"
                        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium transition-colors"
                    >
                        <BackIcon className="size-3.5" />
                        <span>Back to Stores</span>
                    </Link>
                </div>

                {/* Banner (if available) */}
                {store.banner && (
                    <div className="relative h-44 sm:h-56 w-full rounded-2xl overflow-hidden border border-border/70 shadow-xs">
                        <img
                            src={store.banner}
                            alt={`${storeTitle} Banner`}
                            className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent" />
                    </div>
                )}

                {/* Main Store Header & Action Bar */}
                <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5">
                    <div className="flex items-start gap-4">
                        {store.logo ? (
                            <img
                                src={store.logo}
                                alt={storeTitle}
                                className="size-16 sm:size-20 rounded-2xl object-cover border-2 border-border shadow-xs shrink-0 bg-background"
                            />
                        ) : (
                            <div className="size-16 sm:size-20 rounded-2xl bg-primary/10 border-2 border-primary/20 flex items-center justify-center shrink-0">
                                <StoreIcon className="size-8 text-primary" />
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2.5">
                                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                                    {storeTitle}
                                </h1>
                                {getStatusBadge(store.status)}
                            </div>

                            {typeof store.name === 'object' && (
                                <div className="text-xs text-muted-foreground flex items-center gap-3">
                                    <span>EN: <strong>{store.name.en}</strong></span>
                                    <span>•</span>
                                    <span className="font-arabic">AR: <strong>{store.name.ar}</strong></span>
                                </div>
                            )}

                            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs text-muted-foreground">
                                <span>Slug: <code className="font-mono bg-muted/60 px-1.5 py-0.5 rounded text-[11px] text-foreground">{store.slug}</code></span>
                                <span>•</span>
                                <span>Registered: {new Date(store.created_at).toLocaleDateString()}</span>
                                {store.slug && store.status === 'approved' && (
                                    <>
                                        <span>•</span>
                                        <a
                                            href={`/stores/${store.slug}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-primary hover:underline inline-flex items-center gap-1 font-medium"
                                        >
                                            <span>View Public Storefront</span>
                                            <ExternalLink className="size-3" />
                                        </a>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Action Controls for Admin */}
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start md:self-center">
                        {store.status === 'deleted' ? (
                            <Button
                                onClick={handleRestore}
                                disabled={isActing}
                                className="gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-xs"
                            >
                                <RotateCcw className="size-4" />
                                <span>{isActing ? 'Restoring...' : 'Restore Store & Products'}</span>
                            </Button>
                        ) : (
                            <>
                                {store.status !== 'approved' && (
                                    <Button
                                        onClick={() => handleUpdateStatus('approved')}
                                        disabled={isActing}
                                        className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-xs"
                                    >
                                        <CheckCircle2 className="size-4" />
                                        <span>{isActing ? 'Updating...' : 'Approve Store'}</span>
                                    </Button>
                                )}

                                {store.status !== 'suspended' && store.status !== 'blocked' && (
                                    <Button
                                        variant="outline"
                                        onClick={() => handleUpdateStatus('suspended')}
                                        disabled={isActing}
                                        className="gap-1.5 text-destructive border-destructive/40 hover:bg-destructive/10 font-semibold"
                                    >
                                        <Ban className="size-4" />
                                        <span>{isActing ? 'Updating...' : 'Block Store'}</span>
                                    </Button>
                                )}
                            </>
                        )}
                    </div>
                </div>

                {/* KPI Metrics */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-xs">
                        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                            <Package className="size-4 text-primary" />
                            <span>Catalog Products</span>
                        </div>
                        <div className="text-2xl font-bold text-foreground mt-1.5">
                            {store.products_count ?? store.products?.length ?? 0}
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">
                            Active & pending items
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-xs">
                        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                            <DollarSign className="size-4 text-emerald-600 dark:text-emerald-400" />
                            <span>Storefront Balance</span>
                        </div>
                        <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1.5">
                            ${Number(store.balance || 0).toFixed(2)}
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">
                            Available vendor funds
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-xs">
                        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                            <Percent className="size-4 text-primary" />
                            <span>Platform Commission</span>
                        </div>
                        <div className="text-2xl font-bold text-foreground mt-1.5">
                            {store.commission_rate}%
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">
                            Per-order commission
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-xs">
                        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                            <ShoppingCart className="size-4 text-primary" />
                            <span>Order Deliveries</span>
                        </div>
                        <div className="text-2xl font-bold text-foreground mt-1.5">
                            {store.order_items_count ?? 0}
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">
                            Fulfilled order lines
                        </div>
                    </div>
                </div>

                {/* 2-Column Info Grid: Vendor Owner & Store Contact Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Vendor Owner Account */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-3.5">
                        <div className="flex items-center justify-between border-b border-border/60 pb-3">
                            <div className="flex items-center gap-2 font-bold text-foreground text-sm">
                                <User className="size-4 text-primary" />
                                <span>Vendor Owner Information</span>
                            </div>
                            <span className="text-[11px] text-muted-foreground">Account #{store.user?.id}</span>
                        </div>

                        <div className="text-xs space-y-2">
                            <div className="flex justify-between items-center py-1">
                                <span className="text-muted-foreground">Vendor Name:</span>
                                <span className="font-semibold text-foreground">{store.user?.name || 'Unassigned'}</span>
                            </div>
                            <div className="flex justify-between items-center py-1 border-t border-border/50">
                                <span className="text-muted-foreground">Vendor Email:</span>
                                <span className="font-medium text-foreground">{store.user?.email || '—'}</span>
                            </div>
                            {store.user?.phone && (
                                <div className="flex justify-between items-center py-1 border-t border-border/50">
                                    <span className="text-muted-foreground">Vendor Phone:</span>
                                    <span className="font-medium text-foreground">{store.user.phone}</span>
                                </div>
                            )}
                            <div className="flex justify-between items-center py-1 border-t border-border/50">
                                <span className="text-muted-foreground">Member Since:</span>
                                <span className="text-muted-foreground">
                                    {store.user?.created_at ? new Date(store.user.created_at).toLocaleDateString() : '—'}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Store Contact & Location */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-3.5">
                        <div className="flex items-center justify-between border-b border-border/60 pb-3">
                            <div className="flex items-center gap-2 font-bold text-foreground text-sm">
                                <StoreIcon className="size-4 text-primary" />
                                <span>Store Support & Warehouse</span>
                            </div>
                            <span className="text-[11px] text-muted-foreground">Public Contacts</span>
                        </div>

                        <div className="text-xs space-y-2">
                            <div className="flex justify-between items-center py-1">
                                <span className="text-muted-foreground">Support Email:</span>
                                <span className="font-medium text-foreground">{store.email || store.user?.email || '—'}</span>
                            </div>
                            <div className="flex justify-between items-center py-1 border-t border-border/50">
                                <span className="text-muted-foreground">Support Phone:</span>
                                <span className="font-medium text-foreground">{store.phone || store.user?.phone || '—'}</span>
                            </div>
                            <div className="flex justify-between items-start py-1 border-t border-border/50">
                                <span className="text-muted-foreground">Physical Address:</span>
                                <span className="font-medium text-foreground text-end max-w-xs">{store.address || '—'}</span>
                            </div>
                            {store.deleted_at && (
                                <div className="flex justify-between items-center py-1 border-t border-border/50 text-destructive">
                                    <span>Soft Deleted On:</span>
                                    <span className="font-mono">{new Date(store.deleted_at).toLocaleString()}</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Store Descriptions */}
                {storeDesc && (
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-2">
                        <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <FileText className="size-4 text-primary" />
                            <span>About Storefront</span>
                        </h2>
                        <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line">
                            {storeDesc}
                        </p>
                    </div>
                )}

                {/* Products Catalog Under Store */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <div className="p-4 sm:p-5 border-b border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <Package className="size-4 text-primary" />
                                <span>Storefront Products ({store.products?.length || 0})</span>
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                All inventory listed under this vendor storefront.
                            </p>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-start">
                            <thead className="bg-muted/40 border-b border-border/60 text-muted-foreground font-semibold uppercase text-[11px]">
                                <tr>
                                    <th className="py-3 px-4 text-start">Product</th>
                                    <th className="py-3 px-4 text-start">Category</th>
                                    <th className="py-3 px-4 text-center">SKU</th>
                                    <th className="py-3 px-4 text-center">Price</th>
                                    <th className="py-3 px-4 text-center">Stock</th>
                                    <th className="py-3 px-4 text-center">Status</th>
                                    <th className="py-3 px-4 text-end">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {!store.products || store.products.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-8 text-center text-muted-foreground">
                                            No products uploaded by this store yet.
                                        </td>
                                    </tr>
                                ) : (
                                    store.products.map((prod) => {
                                        const prodName = typeof prod.name === 'object' ? resolveBilingual(prod.name) : prod.name;
                                        const catName = prod.category?.name
                                            ? (typeof prod.category.name === 'object' ? resolveBilingual(prod.category.name) : prod.category.name)
                                            : '—';

                                        return (
                                            <tr key={prod.id} className="hover:bg-muted/20 transition-colors">
                                                <td className="py-3.5 px-4">
                                                    <div className="flex items-center gap-3">
                                                        {prod.thumbnail ? (
                                                            <img
                                                                src={prod.thumbnail}
                                                                alt={prodName}
                                                                className="size-10 rounded-lg object-cover border border-border/60 shrink-0"
                                                            />
                                                        ) : (
                                                            <div className="size-10 rounded-lg bg-muted flex items-center justify-center shrink-0 border border-border/60">
                                                                <Package className="size-5 text-muted-foreground" />
                                                            </div>
                                                        )}
                                                        <div>
                                                            <Link
                                                                href={`/admin/products/${prod.id}`}
                                                                className="font-bold text-foreground hover:text-primary hover:underline inline-flex items-center gap-1 group"
                                                            >
                                                                <span>{prodName}</span>
                                                                <Eye className="size-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                                                            </Link>
                                                            <div className="text-[11px] text-muted-foreground">
                                                                Added {new Date(prod.created_at).toLocaleDateString()}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4 font-medium text-foreground">
                                                    {catName}
                                                </td>
                                                <td className="py-3.5 px-4 text-center font-mono text-muted-foreground">
                                                    {prod.sku || '—'}
                                                </td>
                                                <td className="py-3.5 px-4 text-center font-bold text-foreground">
                                                    ${Number(prod.price).toFixed(2)}
                                                </td>
                                                <td className="py-3.5 px-4 text-center font-medium">
                                                    {prod.stock_quantity}
                                                </td>
                                                <td className="py-3.5 px-4 text-center">
                                                    {getProductStatusBadge(prod.status)}
                                                </td>
                                                <td className="py-3.5 px-4 text-end">
                                                    <Link href={`/admin/products/${prod.id}`}>
                                                        <Button size="sm" variant="outline" className="h-7 px-2.5 text-xs gap-1 font-medium hover:text-primary">
                                                            <Eye className="size-3.5" />
                                                            <span>Inspect</span>
                                                        </Button>
                                                    </Link>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </PanelLayout>
    );
}
