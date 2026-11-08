import React, { useState } from 'react';
import { Head, useForm, Link } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { useLocale } from '@/hooks/use-locale';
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
    };
}

export default function LoyaltyIndex({ loyalty_points = 0, wallet_balance = 0, transactions }: LoyaltyProps) {
    const { isRtl } = useLocale();
    const [pointsToRedeem, setPointsToRedeem] = useState('100');
    const form = useForm({
        points: 100,
    });

    const handleRedeem = (e: React.FormEvent) => {
        e.preventDefault();
        const pts = Number(pointsToRedeem);
        if (pts < 100) {
            toast.error('Minimum redemption is 100 points ($1.00).');
            return;
        }

        form.transform(() => ({ points: pts })).post('/loyalty/redeem', {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Points converted into wallet balance!');
            },
        });
    };

    return (
        <StorefrontLayout>
            <Head title="Loyalty & Rewards Program | MV-Store" />

            <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
                {/* Header */}
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                        <Sparkles className="size-6 text-amber-500" />
                        <span>Loyalty Points & Rewards Program</span>
                    </h1>
                    <p className="text-xs text-muted-foreground mt-1">
                        Earn reward points on every marketplace purchase. Redeem your points for digital cash in your wallet balance.
                    </p>
                </div>

                {/* Hero Summary */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="rounded-3xl border border-amber-500/20 bg-linear-to-br from-amber-500/10 via-card to-card p-6 sm:p-8 shadow-sm space-y-4">
                        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                            Current Loyalty Balance
                        </span>
                        <div className="text-4xl font-black text-foreground flex items-baseline gap-2">
                            <span>{loyalty_points}</span>
                            <span className="text-sm font-semibold text-amber-500">Pts</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Worth approx. <strong className="text-foreground">${(loyalty_points / 100).toFixed(2)}</strong> in wallet credits (Rate: 100 pts = $1.00 USD).
                        </p>

                        {/* Conversion Form */}
                        <form onSubmit={handleRedeem} className="pt-2 flex items-center gap-2">
                            <Input
                                type="number"
                                step="100"
                                min="100"
                                max={loyalty_points}
                                value={pointsToRedeem}
                                onChange={(e) => setPointsToRedeem(e.target.value)}
                                className="h-9 w-32 text-xs"
                                placeholder="Points"
                            />
                            <Button
                                type="submit"
                                size="sm"
                                disabled={form.processing || loyalty_points < 100}
                                className="h-9 text-xs font-bold gap-1 bg-amber-600 hover:bg-amber-700 text-white"
                            >
                                <Coins className="size-3.5" />
                                <span>{form.processing ? 'Converting...' : 'Redeem for Cash'}</span>
                            </Button>
                        </form>
                    </div>

                    <div className="rounded-3xl border border-border/70 bg-card p-6 sm:p-8 shadow-sm space-y-4">
                        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                            Your Active Wallet
                        </span>
                        <div className="text-4xl font-black text-foreground">
                            ${Number(wallet_balance).toFixed(2)}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Usable at checkout across all vendor storefronts.
                        </p>
                        <Link href="/wallet">
                            <Button variant="outline" size="sm" className="h-9 text-xs font-bold gap-1">
                                <Wallet className="size-3.5 text-primary" />
                                <span>Manage Wallet</span>
                            </Button>
                        </Link>
                    </div>
                </div>

                {/* Points Activity History */}
                <div className="rounded-3xl border border-border/70 bg-card overflow-hidden shadow-sm">
                    <div className="p-5 border-b border-border/60">
                        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                            <Clock className="size-4 text-primary" />
                            <span>Loyalty Activity Trail</span>
                        </h2>
                    </div>

                    <div className="divide-y divide-border/60">
                        {transactions.data.length === 0 ? (
                            <div className="p-8 text-center text-xs text-muted-foreground">
                                No point transactions recorded yet. Complete an order to earn your first reward points!
                            </div>
                        ) : (
                            transactions.data.map((tx) => (
                                <div key={tx.id} className="p-4 flex items-center justify-between text-xs">
                                    <div className="space-y-0.5">
                                        <div className="font-bold text-foreground">{tx.description}</div>
                                        <div className="text-[11px] text-muted-foreground">
                                            {new Date(tx.created_at).toLocaleDateString()}
                                        </div>
                                    </div>
                                    <div
                                        className={`font-black text-sm ${
                                            tx.points > 0 ? 'text-emerald-600' : 'text-red-500'
                                        }`}
                                    >
                                        {tx.points > 0 ? `+${tx.points}` : tx.points} Pts
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </StorefrontLayout>
    );
}
