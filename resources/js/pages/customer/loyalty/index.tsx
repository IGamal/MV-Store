import React, { useState } from 'react';
import { Head, useForm, Link } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { PaginationBar, type PaginationLinkItem } from '@/components/pagination-bar';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Sparkles,
    Coins,
    Wallet,
    ArrowRight,
    ArrowLeft,
    CheckCircle2,
    Clock,
    TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';

interface LoyaltyProps {
    loyalty_points: number;
    wallet_balance: number;
    transactions: {
        data: Array<{
            id: number;
            points: number;
            type: string;
            description: string;
            created_at: string;
        }>;
        current_page?: number;
        last_page?: number;
        links?: PaginationLinkItem[];
    };
}

export default function LoyaltyIndex({ loyalty_points = 0, wallet_balance = 0, transactions }: LoyaltyProps) {
    const { isRtl } = useLocale();
    const { format } = useCurrency();
    const [pointsToRedeem, setPointsToRedeem] = useState('100');
    const form = useForm({
        points: 100,
    });

    const handleRedeem = (e: React.FormEvent) => {
        e.preventDefault();
        const pts = Number(pointsToRedeem);
        if (!Number.isFinite(pts) || pts < 100) {
            toast.error(isRtl ? 'الحد الأدنى للاستبدال هو 100 نقطة (1.00 دولار).' : 'Minimum redemption is 100 points ($1.00).');
            return;
        }
        if (pts > loyalty_points) {
            toast.error(isRtl ? 'النقاط المطلوبة تتجاوز رصيدك المتاح.' : 'Requested points exceed your available balance.');
            return;
        }

        form.transform(() => ({ points: pts }));
        form.post('/loyalty/redeem', {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    setPointsToRedeem('100');
                }
            },
            onError: (errors) => {
                toast.error((Object.values(errors)[0] as string) || (isRtl ? 'تعذّر استبدال النقاط.' : 'Failed to redeem points.'));
            },
        });
    };

    return (
        <StorefrontLayout>
            <Head title={isRtl ? 'برنامج المكافآت والولاء | MV-Store' : 'Loyalty & Rewards Program | MV-Store'} />

            <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
                {/* Header */}
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                        <Sparkles className="size-6 text-amber-500" />
                        <span>{isRtl ? 'نقاط الولاء وبرنامج المكافآت' : 'Loyalty Points & Rewards Program'}</span>
                    </h1>
                    <p className="text-xs text-muted-foreground mt-1">
                        {isRtl
                            ? 'اكسب نقاط مكافآت مع كل عملية شراء في السوق. استبدل نقاطك برصيد نقدي في محفظتك الرقمية.'
                            : 'Earn reward points on every marketplace purchase. Redeem your points for digital cash in your wallet balance.'}
                    </p>
                </div>

                {/* Hero Summary */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="rounded-3xl border border-amber-500/20 bg-linear-to-br from-amber-500/10 via-card to-card p-6 sm:p-8 shadow-sm space-y-4">
                        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                            {isRtl ? 'رصيد نقاط الولاء الحالي' : 'Current Loyalty Balance'}
                        </span>
                        <div className="text-4xl font-black text-foreground flex items-baseline gap-2">
                            <span>{loyalty_points}</span>
                            <span className="text-sm font-semibold text-amber-500">{isRtl ? 'نقطة' : 'Pts'}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {isRtl ? (
                                <>
                                    تقدر بحوالي <strong className="text-foreground">{format(loyalty_points / 100)}</strong> في رصيد المحفظة (المعدل: 100 نقطة = 1.00 دولار).
                                </>
                            ) : (
                                <>
                                    Worth approx. <strong className="text-foreground">{format(loyalty_points / 100)}</strong> in wallet credits (Rate: 100 pts = $1.00 USD).
                                </>
                            )}
                        </p>

                        {/* Conversion Form */}
                        <form onSubmit={handleRedeem} className="pt-2 flex flex-wrap items-center gap-2">
                            <Input
                                type="number"
                                step="100"
                                min={loyalty_points >= 100 ? 100 : undefined}
                                max={loyalty_points >= 100 ? loyalty_points : undefined}
                                value={pointsToRedeem}
                                onChange={(e) => setPointsToRedeem(e.target.value)}
                                className="h-9 w-28 sm:w-32 text-xs"
                                placeholder={isRtl ? 'النقاط' : 'Points'}
                            />
                            <Button
                                type="submit"
                                size="sm"
                                disabled={form.processing || loyalty_points < 100}
                                className="h-9 text-xs font-bold gap-1 bg-amber-600 hover:bg-amber-700 text-white cursor-pointer"
                            >
                                <Coins className="size-3.5" />
                                <span>
                                    {form.processing
                                        ? (isRtl ? 'جاري التحويل...' : 'Converting...')
                                        : (isRtl ? 'استبدال بالرصيد' : 'Redeem for Cash')}
                                </span>
                            </Button>
                        </form>
                        {form.errors.points && (
                            <p className="text-[11px] text-red-500">{form.errors.points}</p>
                        )}
                    </div>

                    <div className="rounded-3xl border border-border/70 bg-card p-6 sm:p-8 shadow-sm space-y-4">
                        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                            {isRtl ? 'محفظتك النشطة' : 'Your Active Wallet'}
                        </span>
                        <div className="text-4xl font-black text-foreground">
                            {format(wallet_balance)}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {isRtl
                                ? 'جاهزة للاستخدام الفوري عند إتمام الشراء عبر جميع متاجر المنصة.'
                                : 'Usable at checkout across all vendor storefronts.'}
                        </p>
                        <Button asChild variant="outline" size="sm" className="h-9 text-xs font-bold gap-1 cursor-pointer">
                            <Link href="/wallet">
                                <Wallet className="size-3.5 text-primary" />
                                <span>{isRtl ? 'إدارة المحفظة' : 'Manage Wallet'}</span>
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Points Activity History */}
                <div className="rounded-3xl border border-border/70 bg-card overflow-hidden shadow-sm">
                    <div className="p-5 border-b border-border/60">
                        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                            <Clock className="size-4 text-primary" />
                            <span>{isRtl ? 'سجل نشاط النقاط' : 'Loyalty Activity Trail'}</span>
                        </h2>
                    </div>

                    <div className="divide-y divide-border/60">
                        {transactions.data.length === 0 ? (
                            <div className="p-8 text-center text-xs text-muted-foreground">
                                {isRtl
                                    ? 'لا توجد حركات نقاط مسجلة بعد. أكمل طلباً لكسب أولى نقاط المكافآت!'
                                    : 'No point transactions recorded yet. Complete an order to earn your first reward points!'}
                            </div>
                        ) : (
                            transactions.data.map((tx) => (
                                <div key={tx.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                                    <div className="space-y-0.5 text-start min-w-0">
                                        <div className="font-bold text-foreground">
                                            {(() => {
                                                if (!isRtl || !tx.description) return tx.description;
                                                const m = tx.description.match(/Converted\s+(\d+)\s+points?\s+into\s+\$([\d.]+)\s+wallet\s+balance\.?/i);
                                                if (m) return `تحويل ${m[1]} نقطة إلى رصيد محفظة بقيمة $${m[2]}.`;
                                                if (/redeemed for discount/i.test(tx.description)) return 'استبدال النقاط لخصم عند إتمام الطلب';
                                                if (/earned from completed order/i.test(tx.description)) return 'نقاط مكتسبة من طلب مكتمل';
                                                if (/seasonal loyalty/i.test(tx.description)) return 'مكافأة نقاط ولاء موسمية';
                                                return tx.description;
                                            })()}
                                        </div>
                                        <div className="text-[11px] text-muted-foreground">
                                            {new Date(tx.created_at).toLocaleDateString(isRtl ? 'ar-EG' : undefined)}
                                        </div>
                                    </div>
                                    <div
                                        className={`font-black text-sm shrink-0 ${
                                            tx.points > 0 ? 'text-emerald-600' : 'text-red-500'
                                        }`}
                                    >
                                        {tx.points > 0 ? `+${tx.points}` : tx.points} {isRtl ? 'نقطة' : 'Pts'}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                    {transactions.links && transactions.links.length > 3 && (
                        <div className="px-5 pb-4 border-t border-border/60">
                            <PaginationBar links={transactions.links} />
                        </div>
                    )}
                </div>
            </div>
        </StorefrontLayout>
    );
}
