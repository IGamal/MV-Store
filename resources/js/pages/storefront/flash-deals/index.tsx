import React, { useState, useEffect } from 'react';
import { Head, Link } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    Flame,
    Clock,
    Zap,
    Tag,
    Store as StoreIcon,
    ArrowRight,
    ArrowLeft,
    Package,
} from 'lucide-react';

interface FlashDealItem {
    id: number;
    title: { en: string; ar: string } | string;
    slug: string;
    banner?: string | null;
    discount_percentage: string | number;
    starts_at: string;
    ends_at: string;
    products: Array<{
        id: number;
        name: { en: string; ar: string } | string;
        slug: string;
        price: string | number;
        thumbnail?: string | null;
        store?: {
            name: { en: string; ar: string } | string;
            slug: string;
        } | null;
    }>;
}

interface FlashDealsPageProps {
    flashDeals: FlashDealItem[];
}

function CountdownTimer({ endsAt }: { endsAt: string }) {
    const [timeLeft, setTimeLeft] = useState<{
        hours: number;
        minutes: number;
        seconds: number;
    }>({ hours: 0, minutes: 0, seconds: 0 });

    useEffect(() => {
        const updateTimer = () => {
            const diff = Math.max(0, new Date(endsAt).getTime() - Date.now());
            const hours = Math.floor(diff / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);

            setTimeLeft({ hours, minutes, seconds });
        };

        updateTimer();
        const interval = setInterval(updateTimer, 1000);
        return () => clearInterval(interval);
    }, [endsAt]);

    const pad = (n: number) => String(n).padStart(2, '0');

    return (
        <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-white bg-red-600 px-3 py-1.5 rounded-xl shadow-xs">
            <Clock className="size-3.5 animate-pulse" />
            <span>Ends in: {pad(timeLeft.hours)}h : {pad(timeLeft.minutes)}m : {pad(timeLeft.seconds)}s</span>
        </div>
    );
}

export default function FlashDealsIndex({ flashDeals = [] }: FlashDealsPageProps) {
    const { resolveBilingual, isRtl } = useLocale();

    return (
        <StorefrontLayout>
            <Head title="Flash Deals & Limited-Time Offers | MV-Store" />

            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
                {/* Header Banner */}
                <div className="relative rounded-3xl overflow-hidden bg-linear-to-r from-red-600 via-orange-600 to-amber-600 text-white p-8 sm:p-12 shadow-md">
                    <div className="relative z-10 max-w-2xl space-y-3">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-xs text-xs font-bold uppercase tracking-wider">
                            <Flame className="size-4 text-amber-300" />
                            <span>Exclusive Lightning Sales</span>
                        </div>
                        <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
                            Flash Deals & Countdown Specials
                        </h1>
                        <p className="text-sm text-white/90">
                            Up to 50% discount on top catalog items from verified vendors. Once the countdown expires, standard prices return!
                        </p>
                    </div>
                </div>

                {/* Deals List */}
                {flashDeals.length === 0 ? (
                    <div className="py-16 text-center text-muted-foreground bg-card rounded-3xl border border-border/70 p-8">
                        <Zap className="size-10 mx-auto mb-3 opacity-30 text-amber-500" />
                        <h3 className="font-bold text-foreground text-base">No active flash sales right now</h3>
                        <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                            Check back soon! Our merchants frequently launch 24-hour flash sales with massive price drops.
                        </p>
                        <div className="mt-4">
                            <Link href="/">
                                <Button size="sm">Explore Catalog</Button>
                            </Link>
                        </div>
                    </div>
                ) : (
                    flashDeals.map((deal) => {
                        const title = typeof deal.title === 'object' ? resolveBilingual(deal.title) : deal.title;

                        return (
                            <div
                                key={deal.id}
                                className="rounded-3xl border border-border/70 bg-card p-6 sm:p-8 shadow-sm space-y-6"
                            >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2.5 rounded-2xl bg-red-500/10 text-red-600">
                                            <Flame className="size-6" />
                                        </div>
                                        <div>
                                            <h2 className="text-xl font-black text-foreground">{title}</h2>
                                            <p className="text-xs text-muted-foreground mt-0.5">
                                                Flat {Number(deal.discount_percentage)}% OFF applied at checkout
                                            </p>
                                        </div>
                                    </div>

                                    <CountdownTimer endsAt={deal.ends_at} />
                                </div>

                                {/* Products Grid */}
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                                    {deal.products.map((prod) => {
                                        const prodName = typeof prod.name === 'object' ? resolveBilingual(prod.name) : prod.name;
                                        const originalPrice = Number(prod.price);
                                        const discountPct = Number(deal.discount_percentage);
                                        const discountedPrice = originalPrice * (1 - discountPct / 100);

                                        return (
                                            <Link
                                                key={prod.id}
                                                href={`/products/${prod.slug}`}
                                                className="group rounded-2xl border border-border/60 bg-muted/20 hover:bg-muted/40 p-3 flex flex-col justify-between transition-all hover:shadow-xs relative"
                                            >
                                                <div className="absolute top-2 start-2 z-10">
                                                    <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-red-600 text-white">
                                                        -{discountPct}%
                                                    </span>
                                                </div>

                                                <div className="aspect-square rounded-xl bg-background overflow-hidden border border-border/40 flex items-center justify-center mb-2.5">
                                                    {prod.thumbnail ? (
                                                        <img
                                                            src={prod.thumbnail}
                                                            alt={prodName}
                                                            className="size-full object-cover group-hover:scale-105 transition-transform"
                                                        />
                                                    ) : (
                                                        <Package className="size-8 text-muted-foreground/40" />
                                                    )}
                                                </div>

                                                <div className="space-y-1">
                                                    <h3 className="font-bold text-xs text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                                                        {prodName}
                                                    </h3>

                                                    <div className="flex items-baseline gap-1.5 pt-1">
                                                        <span className="text-sm font-black text-red-600 dark:text-red-400">
                                                            ${discountedPrice.toFixed(2)}
                                                        </span>
                                                        <span className="text-[10px] text-muted-foreground line-through">
                                                            ${originalPrice.toFixed(2)}
                                                        </span>
                                                    </div>
                                                </div>
                                            </Link>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </StorefrontLayout>
    );
}
