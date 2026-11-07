import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Store as StoreIcon,
    ShieldCheck,
    CheckCircle2,
    Search,
    Package,
    ArrowRight,
    ArrowLeft,
    Sparkles,
} from 'lucide-react';

interface StoreRow {
    id: number;
    name: Record<string, string>;
    slug: string;
    description?: Record<string, string> | null;
    logo?: string | null;
    banner?: string | null;
    is_featured: boolean;
    products_count: number;
    products?: Array<{
        id: number;
        image_path?: string;
        images?: Array<{ id: number; image_path: string }>;
    }>;
}

interface StoresIndexProps {
    stores: {
        data: StoreRow[];
        current_page: number;
        last_page: number;
        total: number;
        links: { url?: string | null; label: string; active: boolean }[];
    };
    filters: {
        q?: string;
    };
}

export default function StoresIndex({ stores, filters }: StoresIndexProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const [searchQuery, setSearchQuery] = useState(filters.q || '');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/stores', { q: searchQuery }, { preserveState: true });
    };

    return (
        <StorefrontLayout>
            <Head title={t('store.all_stores')} />

            {/* Header */}
            <div className="bg-muted/15 border-b border-border/60 py-10 sm:py-14">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="max-w-2xl">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold mb-3">
                            <StoreIcon className="size-3.5" />
                            <span>{t('store.verified_merchant')}</span>
                        </div>
                        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-foreground">
                            {t('store.browse_stores')}
                        </h1>
                        <p className="mt-2 text-sm sm:text-base text-muted-foreground leading-relaxed">
                            {t('store.browse_stores_sub')}
                        </p>

                        <form onSubmit={handleSearch} className="mt-6 flex items-center gap-2 max-w-md">
                            <div className="relative flex-1">
                                <Search className="size-4 absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search verified stores by name..."
                                    className="ps-10 h-11 rounded-xl text-xs bg-card"
                                />
                            </div>
                            <Button type="submit" className="h-11 px-5 rounded-xl font-bold text-xs">
                                <span>Search</span>
                            </Button>
                        </form>
                    </div>
                </div>
            </div>

            {/* Stores Grid */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                {stores.data.length === 0 ? (
                    <div className="text-center py-20 bg-card border border-border/70 rounded-3xl p-8 max-w-md mx-auto shadow-xs">
                        <StoreIcon className="size-14 text-muted-foreground/40 mx-auto mb-3" />
                        <h3 className="font-bold text-base text-foreground mb-1">No stores found</h3>
                        <p className="text-xs text-muted-foreground">
                            Try adjusting your search terms or clearing the filter.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {stores.data.map((st) => {
                            const storeName = resolveBilingual(st.name, 'Store');
                            const storeDesc = resolveBilingual(
                                st.description,
                                'Verified merchant store offering authentic products with escrow protection.'
                            );

                            return (
                                <Link
                                    key={st.id}
                                    href={`/stores/${st.slug}`}
                                    className="rounded-3xl border border-border/70 bg-card p-6 shadow-xs hover:border-primary/50 hover:shadow-lg transition-all flex flex-col justify-between group block"
                                >
                                    <div>
                                        {/* Store Header */}
                                        <div className="flex items-center gap-4 mb-4">
                                            <div className="size-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-black text-xl shrink-0 overflow-hidden border border-border/60">
                                                {st.logo ? (
                                                    <img src={st.logo} alt={storeName} className="w-full h-full object-cover" />
                                                ) : (
                                                    <span>{storeName.charAt(0)}</span>
                                                )}
                                            </div>

                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5">
                                                    <h3 className="font-bold text-base text-foreground group-hover:text-primary transition-colors truncate">
                                                        {storeName}
                                                    </h3>
                                                    <CheckCircle2 className="size-3.5 text-emerald-500 shrink-0" />
                                                </div>
                                                <span className="text-xs text-muted-foreground font-medium block">
                                                    {st.products_count} {t('store.store_products')}
                                                </span>
                                            </div>
                                        </div>

                                        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed mb-4">
                                            {storeDesc}
                                        </p>
                                    </div>

                                    {/* Footer */}
                                    <div className="pt-4 border-t border-border/60 flex items-center justify-between text-xs">
                                        <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                            <ShieldCheck className="size-3.5" />
                                            <span>Escrow Protected</span>
                                        </span>

                                        <span className="font-bold text-primary group-hover:underline inline-flex items-center gap-1">
                                            <span>{t('store.visit_store')}</span>
                                            {isRtl ? <ArrowLeft className="size-3" /> : <ArrowRight className="size-3" />}
                                        </span>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                )}

                {/* Pagination */}
                {stores.last_page > 1 && (
                    <div className="p-4 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground mt-8">
                        <span>
                            Page {stores.current_page} of {stores.last_page} ({stores.total} stores)
                        </span>
                        <div className="flex items-center gap-1">
                            {stores.links.map((link, idx) => (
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
        </StorefrontLayout>
    );
}
