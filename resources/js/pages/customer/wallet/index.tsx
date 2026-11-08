import React, { useState } from 'react';
import { Head, useForm, Link } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Wallet,
    Gift,
    CreditCard,
    ArrowUpRight,
    CheckCircle2,
    Clock,
    Sparkles,
    ShieldCheck,
    Coins,
} from 'lucide-react';
import { toast } from 'sonner';

interface WalletProps {
    wallet_balance: number;
    loyalty_points: number;
    loyalty_transactions: Array<{
        id: number;
        points: number;
        type: string;
        description: string;
        created_at: string;
    }>;
}

export default function CustomerWalletIndex({
    wallet_balance = 0,
    loyalty_points = 0,
    loyalty_transactions = [],
}: WalletProps) {
    const { t } = useLocale();

    // Gift Card Form
    const giftCardForm = useForm({
        code: '',
    });

    // Top-up Form
    const topupForm = useForm({
        amount: '50.00',
    });

    const handleRedeemGiftCard = (e: React.FormEvent) => {
        e.preventDefault();
        if (!giftCardForm.data.code.trim()) return;

        giftCardForm.post('/wallet/redeem-gift-card', {
            preserveScroll: true,
            onSuccess: () => {
                giftCardForm.reset();
                toast.success('Gift Card credited to your wallet balance!');
            },
            onError: () => toast.error('Invalid or expired gift card code.'),
        });
    };

    const handleTopup = (e: React.FormEvent) => {
        e.preventDefault();
        topupForm.post('/wallet/topup', {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Funds added to wallet balance successfully!');
            },
        });
    };

    return (
        <StorefrontLayout>
            <Head title="My Digital Wallet & Gift Cards | MV-Store" />

            <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
                {/* Header */}
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                        <Wallet className="size-6 text-primary" />
                        <span>Customer Digital Wallet & Balance</span>
                    </h1>
                    <p className="text-xs text-muted-foreground mt-1">
                        Use your stored balance for 1-click instant checkout across all marketplace stores, redeem gift vouchers, and track reward credits.
                    </p>
                </div>

                {/* Hero Balance Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Wallet Balance Card */}
                    <div className="rounded-3xl border border-primary/20 bg-linear-to-br from-primary/10 via-card to-card p-6 sm:p-8 shadow-sm space-y-4 relative overflow-hidden">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                Available Balance
                            </span>
                            <div className="p-2 rounded-xl bg-primary/10 text-primary">
                                <Wallet className="size-5" />
                            </div>
                        </div>

                        <div>
                            <div className="text-4xl font-black tracking-tight text-foreground">
                                ${Number(wallet_balance).toFixed(2)}
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                                Ready for immediate use during checkout with zero transaction fees.
                            </p>
                        </div>

                        {/* Quick Top-up Form */}
                        <form onSubmit={handleTopup} className="pt-2 flex items-center gap-2">
                            <Input
                                type="number"
                                step="10"
                                min="5"
                                value={topupForm.data.amount}
                                onChange={(e) => topupForm.setData('amount', e.target.value)}
                                className="h-9 w-32 text-xs"
                                placeholder="$50.00"
                            />
                            <Button
                                type="submit"
                                size="sm"
                                disabled={topupForm.processing}
                                className="h-9 text-xs font-bold gap-1"
                            >
                                <CreditCard className="size-3.5" />
                                <span>{topupForm.processing ? 'Adding...' : 'Top-Up Wallet'}</span>
                            </Button>
                        </form>
                    </div>

                    {/* Loyalty Points Card */}
                    <div className="rounded-3xl border border-border/70 bg-card p-6 sm:p-8 shadow-sm space-y-4">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                Loyalty Rewards
                            </span>
                            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
                                <Sparkles className="size-5" />
                            </div>
                        </div>

                        <div>
                            <div className="text-4xl font-black tracking-tight text-foreground flex items-baseline gap-2">
                                <span>{loyalty_points}</span>
                                <span className="text-xs font-normal text-muted-foreground">Points</span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                                Every 100 points equals $1.00 USD discount. Earn points automatically on every completed order.
                            </p>
                        </div>

                        <div>
                            <Link href="/loyalty">
                                <Button variant="outline" size="sm" className="h-9 text-xs font-bold gap-1.5">
                                    <Coins className="size-3.5 text-amber-500" />
                                    <span>Redeem Points for Balance</span>
                                </Button>
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Redeem Gift Card Section */}
                <div className="rounded-3xl border border-border/70 bg-card p-6 sm:p-8 shadow-sm space-y-4">
                    <div className="flex items-center gap-2">
                        <Gift className="size-5 text-primary" />
                        <h2 className="text-base font-bold text-foreground">Redeem Digital Gift Card or Voucher</h2>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        Have a promotional voucher or digital gift card code? Enter it below to credit your balance immediately.
                    </p>

                    <form onSubmit={handleRedeemGiftCard} className="flex flex-col sm:flex-row gap-3 max-w-md pt-2">
                        <Input
                            placeholder="e.g. GIFT-2026-X89J"
                            value={giftCardForm.data.code}
                            onChange={(e) => giftCardForm.setData('code', e.target.value)}
                            className="font-mono uppercase text-xs h-10"
                            required
                        />
                        <Button
                            type="submit"
                            disabled={giftCardForm.processing}
                            className="h-10 text-xs font-bold gap-1 shrink-0"
                        >
                            <span>{giftCardForm.processing ? 'Verifying...' : 'Claim Voucher'}</span>
                        </Button>
                    </form>
                </div>
            </div>
        </StorefrontLayout>
    );
}
