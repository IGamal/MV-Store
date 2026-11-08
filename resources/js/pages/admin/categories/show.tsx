import { Head, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    FolderTree,
    ChevronRight,
    ChevronLeft,
    Package,
    Store as StoreIcon,
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    XCircle,
    Eye,
    Layers,
    Tag,
} from 'lucide-react';

interface ProductItem {
    id: number;
    name: { en: string; ar: string };
    slug: string;
    sku: string;
    price: number | string;
    stock_quantity: number;
    status: 'published' | 'pending' | 'declined' | 'draft';
    thumbnail?: string | null;
    created_at: string;
    store?: {
        id: number;
        name: { en: string; ar: string } | string;
        slug: string;
        logo?: string | null;
    };
    brand?: {
        id: number;
        name: { en: string; ar: string } | string;
    };
}

interface CategoryShowProps {
    category: {
        id: number;
        name: { en: string; ar: string };
        slug: string;
        description?: { en?: string; ar?: string } | null;
        is_active: boolean;
        order?: number;
        parent?: {
            id: number;
            name: { en: string; ar: string };
        } | null;
    };
    products: {
        data: ProductItem[];
        current_page: number;
        last_page: number;
        total: number;
        per_page: number;
        links: Array<{ url: string | null; label: string; active: boolean }>;
    };
}

export default function CategoryShow({ category, products }: CategoryShowProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const BackIcon = isRtl ? ArrowRight : ArrowLeft;

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'published':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] uppercase font-bold">
                        Published
                    </Badge>
                );
            case 'pending':
                return (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 text-[10px] uppercase font-bold">
                        Pending
                    </Badge>
                );
            case 'declined':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20 text-[10px] uppercase font-bold">
                        Declined
                    </Badge>
                );
            default:
                return (
                    <Badge variant="outline" className="bg-muted text-muted-foreground border-border text-[10px] uppercase font-bold">
                        {status}
                    </Badge>
                );
        }
    };

    return (
        <PanelLayout variant="admin">
            <Head title={`Category: ${category.name?.en} - Admin`} />

            <div className="space-y-6">
                {/* Top Nav & Breadcrumb */}
                <div className="flex items-center justify-between gap-4">
                    <Button variant="ghost" size="sm" asChild className="rounded-full gap-1.5 text-xs text-muted-foreground hover:text-foreground">
                        <Link href="/admin/categories">
                            <BackIcon className="size-4" />
                            <span>Back to Categories</span>
                        </Link>
                    </Button>
                </div>

                {/* Category Header Card */}
                <div className="rounded-3xl border border-border/70 bg-card p-6 shadow-xs space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="flex items-start gap-4">
                            <div className="size-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                <FolderTree className="size-7" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2.5 flex-wrap">
                                    <h1 className="text-2xl font-bold tracking-tight text-foreground">
                                        {category.name?.en}
                                    </h1>
                                    <span className="text-xl font-arabic font-semibold text-muted-foreground">
                                        ({category.name?.ar})
                                    </span>
                                    {category.is_active ? (
                                        <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[11px] gap-1 font-bold">
                                            <CheckCircle2 className="size-3" />
                                            <span>Active</span>
                                        </Badge>
                                    ) : (
                                        <Badge variant="outline" className="bg-muted text-muted-foreground border-border text-[11px] gap-1 font-bold">
                                            <XCircle className="size-3" />
                                            <span>Draft</span>
                                        </Badge>
                                    )}
                                </div>
                                <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1 flex-wrap">
                                    <span>Slug: <code className="bg-muted px-1.5 py-0.5 rounded text-[11px]">{category.slug}</code></span>
                                    {category.parent && (
                                        <span>Parent: <strong className="text-foreground">{resolveBilingual(category.parent.name)}</strong></span>
                                    )}
                                    <span>Products: <strong className="text-foreground">{products.total}</strong></span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {(category.description?.en || category.description?.ar) && (
                        <div className="pt-3 border-t border-border/60 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-muted-foreground">
                            {category.description?.en && (
                                <div>
                                    <span className="font-semibold text-foreground block mb-0.5">Description (EN):</span>
                                    <p>{category.description.en}</p>
                                </div>
                            )}
                            {category.description?.ar && (
                                <div dir="rtl">
                                    <span className="font-semibold text-foreground block mb-0.5">الوصف (عربي):</span>
                                    <p>{category.description.ar}</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Assigned Products Table */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <div className="p-4 border-b border-border/60 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Package className="size-5 text-primary" />
                            <h2 className="font-bold text-sm text-foreground">
                                Assigned Products ({products.total})
                            </h2>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                            <thead className="bg-muted/50 border-b border-border/70 text-muted-foreground font-semibold uppercase tracking-wider">
                                <tr>
                                    <th className="py-3.5 px-4">Product</th>
                                    <th className="py-3.5 px-4 font-arabic">Title (AR)</th>
                                    <th className="py-3.5 px-4">Store</th>
                                    <th className="py-3.5 px-4">Brand</th>
                                    <th className="py-3.5 px-4">Price</th>
                                    <th className="py-3.5 px-4">Stock</th>
                                    <th className="py-3.5 px-4">Status</th>
                                    <th className="py-3.5 px-4 text-end">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {products.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="py-12 text-center text-muted-foreground">
                                            <div className="flex flex-col items-center justify-center gap-2">
                                                <Package className="size-8 text-muted-foreground/40 stroke-1" />
                                                <p className="font-medium">No products assigned to this category yet.</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    products.data.map((p) => {
                                        const thumbnail = p.thumbnail || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=100&auto=format&fit=crop';
                                        return (
                                            <tr key={p.id} className="hover:bg-muted/30 transition-colors">
                                                <td className="py-3 px-4">
                                                    <div className="flex items-center gap-3">
                                                        <img
                                                            src={thumbnail}
                                                            alt={p.name?.en}
                                                            className="size-10 rounded-lg object-cover border border-border/70 shrink-0"
                                                        />
                                                        <div>
                                                            <Link
                                                                href={`/admin/products/${p.id}`}
                                                                className="font-semibold text-foreground hover:text-primary hover:underline transition-colors block"
                                                            >
                                                                {p.name?.en}
                                                            </Link>
                                                            <div className="text-[10px] text-muted-foreground">SKU: {p.sku}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4 font-arabic font-medium">
                                                    {p.name?.ar}
                                                </td>
                                                <td className="py-3 px-4">
                                                    {p.store ? (
                                                        <div className="flex items-center gap-1.5 text-muted-foreground">
                                                            <StoreIcon className="size-3 text-primary" />
                                                            <span>{resolveBilingual(p.store.name as any, 'Store')}</span>
                                                        </div>
                                                    ) : '—'}
                                                </td>
                                                <td className="py-3 px-4 text-muted-foreground">
                                                    {p.brand ? resolveBilingual(p.brand.name as any) : '—'}
                                                </td>
                                                <td className="py-3 px-4 font-bold text-foreground">
                                                    ${Number(p.price).toFixed(2)}
                                                </td>
                                                <td className="py-3 px-4 font-medium">
                                                    {p.stock_quantity > 0 ? (
                                                        <span className="text-foreground">{p.stock_quantity}</span>
                                                    ) : (
                                                        <span className="text-red-500 font-semibold">Out of Stock</span>
                                                    )}
                                                </td>
                                                <td className="py-3 px-4">
                                                    {getStatusBadge(p.status)}
                                                </td>
                                                <td className="py-3 px-4 text-end">
                                                    <Button variant="outline" size="sm" asChild className="h-7 text-xs rounded-lg gap-1">
                                                        <Link href={`/admin/products/${p.id}`}>
                                                            <Eye className="size-3" />
                                                            <span>Inspect</span>
                                                        </Link>
                                                    </Button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {products.last_page > 1 && (
                        <div className="p-4 border-t border-border/60 flex items-center justify-between gap-2 flex-wrap">
                            <span className="text-xs text-muted-foreground">
                                Showing Page {products.current_page} of {products.last_page} ({products.total} products)
                            </span>
                            <div className="flex items-center gap-1">
                                {products.links.map((link, i) => (
                                    link.url ? (
                                        <Button
                                            key={i}
                                            variant={link.active ? 'default' : 'outline'}
                                            size="sm"
                                            asChild
                                            className="h-8 min-w-8 text-xs px-2"
                                        >
                                            <Link
                                                href={link.url}
                                                dangerouslySetInnerHTML={{ __html: link.label }}
                                            />
                                        </Button>
                                    ) : (
                                        <span
                                            key={i}
                                            className="h-8 min-w-8 flex items-center justify-center text-xs text-muted-foreground px-2"
                                            dangerouslySetInnerHTML={{ __html: link.label }}
                                        />
                                    )
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </PanelLayout>
    );
}
