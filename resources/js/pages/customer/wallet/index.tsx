import React, { useEffect, useState } from 'react';
import { Head, useForm, Link } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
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
    Lock,
    Check,
    Zap,
    Loader2,
} from 'lucide-react';
import { toast } from 'sonner';

interface SavedPaymentMethod {
    id: number;
    type: string;
    card_brand?: string | null;
    last_four?: string | null;
    holder_name?: string | null;
    expiry_month?: number | null;
    expiry_year?: number | null;
    paypal_email?: string | null;
    is_default?: boolean;
}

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
    payment_methods?: SavedPaymentMethod[];
}

const PRESET_AMOUNTS = ['25', '50', '100', '250'];

export default function CustomerWalletIndex({
    wallet_balance = 0,
    loyalty_points = 0,
    loyalty_transactions = [],
    payment_methods = [],
}: WalletProps) {
    const { t, isRtl } = useLocale();
    const { format, currency } = useCurrency();

    // Payment Gateway Modal State
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [selectedGateway, setSelectedGateway] = useState<'credit_card' | 'paypal' | 'apple_pay'>('credit_card');
    const [selectedCardId, setSelectedCardId] = useState<number | 'new'>(
        payment_methods.length > 0 ? payment_methods[0].id : 'new'
    );
    const [isSimulatingPayment, setIsSimulatingPayment] = useState(false);

    // Mock card inputs
    const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
    const [cardExpiry, setCardExpiry] = useState('12/28');
    const [cardCvv, setCardCvv] = useState('888');
    const [cardHolder, setCardHolder] = useState('Customer Account');

    // Gift Card Form
    const giftCardForm = useForm({
        code: '',
    });

    // Top-up Form - amount starts empty so placeholder is visible and disappears on typing
    const topupForm = useForm({
        amount: '',
        payment_method: 'credit_card',
    });

    useEffect(() => {
        const handlePageShow = () => setIsSimulatingPayment(false);
        window.addEventListener('pageshow', handlePageShow);
        return () => window.removeEventListener('pageshow', handlePageShow);
    }, []);

    const handleRedeemGiftCard = (e: React.FormEvent) => {
        e.preventDefault();
        if (!giftCardForm.data.code.trim()) return;

        giftCardForm.post('/wallet/redeem-gift-card', {
            preserveScroll: true,
            onSuccess: (p: any) => {
                if (!p?.props?.flash?.error) {
                    giftCardForm.reset();
                    toast.success(isRtl ? 'تم إضافة بطاقة الهدايا إلى رصيد محفظتك!' : 'Gift Card credited to your wallet balance!');
                }
            },
            onError: () => toast.error(isRtl ? 'رمز بطاقة الهدية غير صالح أو منتهي الصلاحية.' : 'Invalid or expired gift card code.'),
        });
    };

    const handleOpenPaymentGateway = (e: React.FormEvent) => {
        e.preventDefault();
        const amt = parseFloat(topupForm.data.amount);
        if (isNaN(amt) || amt < 5) {
            toast.error(isRtl ? 'الحد الأدنى للشحن هو 5.00$' : 'Minimum top-up amount is $5.00');
            return;
        }
        if (amt > 5000) {
            toast.error(isRtl ? 'الحد الأقصى للشحن هو 5,000.00$' : 'Maximum top-up amount is $5,000.00');
            return;
        }
        topupForm.setData('payment_method', selectedGateway);
        setIsPaymentModalOpen(true);
    };

    const handleProcessPayment = () => {
        setIsSimulatingPayment(true);

        topupForm.transform((data) => ({ ...data, payment_method: selectedGateway }));
        topupForm.post('/wallet/topup', {
            preserveScroll: true,
            onSuccess: (p: any) => {
                if (!p?.props?.flash?.error) {
                    setIsPaymentModalOpen(false);
                    topupForm.reset('amount');
                }
            },
            onError: (errors: any) => {
                toast.error(errors?.amount || (isRtl ? 'فشلت بوابة الدفع في معالجة المعاملة.' : 'Payment gateway failed to initialize.'));
            },
            onFinish: () => setIsSimulatingPayment(false),
        });
    };

    const numericAmount = parseFloat(topupForm.data.amount) || 0;

    return (
        <StorefrontLayout>
            <Head title={isRtl ? 'محفظتي الرقمية وبطاقات الهدايا | MV-Store' : 'My Digital Wallet & Gift Cards | MV-Store'} />

            <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
                {/* Header */}
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                        <Wallet className="size-6 text-primary" />
                        <span>{isRtl ? 'المحفظة الرقمية والرصيد' : 'Customer Digital Wallet & Balance'}</span>
                    </h1>
                    <p className="text-xs text-muted-foreground mt-1">
                        {isRtl
                            ? 'استخدم رصيدك لإتمام الشراء بنقرة واحدة عبر جميع متاجر المنصة، واسترداد قسائم الهدايا، ومتابعة رصيد المكافآت.'
                            : 'Use your stored balance for 1-click instant checkout across all marketplace stores, redeem gift vouchers, and track reward credits.'}
                    </p>
                </div>

                {/* Hero Balance Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Wallet Balance Card */}
                    <div className="rounded-3xl border border-primary/20 bg-linear-to-br from-primary/10 via-card to-card p-6 sm:p-8 shadow-sm space-y-4 relative overflow-hidden">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                {isRtl ? 'الرصيد المتاح' : 'Available Balance'}
                            </span>
                            <div className="p-2 rounded-xl bg-primary/10 text-primary">
                                <Wallet className="size-5" />
                            </div>
                        </div>

                        <div>
                            <div className="text-4xl font-black tracking-tight text-foreground">
                                {format(wallet_balance)}
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                                {isRtl
                                    ? 'جاهز للاستخدام الفوري أثناء الدفع بدون أي رسوم إضافية.'
                                    : 'Ready for immediate use during checkout with zero transaction fees.'}
                            </p>
                        </div>

                        {/* Top-up Form with Step="any" and true placeholder */}
                        <form onSubmit={handleOpenPaymentGateway} className="pt-2 space-y-3">
                            <div className="flex flex-wrap items-center gap-2">
                                <Input
                                    type="number"
                                    step="any"
                                    min="5"
                                    max="5000"
                                    dir="ltr"
                                    value={topupForm.data.amount}
                                    onChange={(e) => topupForm.setData('amount', e.target.value)}
                                    className="h-9 w-28 sm:w-32 text-xs font-semibold"
                                    placeholder="50.00 ($)"
                                    required
                                />
                                <Button
                                    type="submit"
                                    size="sm"
                                    disabled={topupForm.processing || isSimulatingPayment}
                                    className="h-9 text-xs font-bold gap-1 cursor-pointer"
                                >
                                    <CreditCard className="size-3.5" />
                                    <span>{isRtl ? 'شحن المحفظة (USD)' : 'Top-Up Wallet (USD)'}</span>
                                </Button>
                            </div>
                            {topupForm.errors.amount && (
                                <p className="text-[11px] text-red-500">{topupForm.errors.amount}</p>
                            )}

                            {/* Preset Amount Chips */}
                            <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[11px] text-muted-foreground font-medium">
                                    {isRtl ? 'إضافة سريعة:' : 'Quick add:'}
                                </span>
                                {PRESET_AMOUNTS.map((amt) => (
                                    <button
                                        key={amt}
                                        type="button"
                                        onClick={() => topupForm.setData('amount', amt)}
                                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border transition-all cursor-pointer ${
                                            topupForm.data.amount === amt
                                                ? 'border-primary bg-primary text-primary-foreground shadow-2xs'
                                                : 'border-border/80 bg-background/80 hover:bg-muted text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        +${amt}
                                    </button>
                                ))}
                            </div>
                        </form>
                    </div>

                    {/* Loyalty Points Card */}
                    <div className="rounded-3xl border border-border/70 bg-card p-6 sm:p-8 shadow-sm space-y-4">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                {isRtl ? 'مكافآت الولاء' : 'Loyalty Rewards'}
                            </span>
                            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
                                <Sparkles className="size-5" />
                            </div>
                        </div>

                        <div>
                            <div className="text-4xl font-black tracking-tight text-foreground flex items-baseline gap-2">
                                <span>{loyalty_points}</span>
                                <span className="text-xs font-normal text-muted-foreground">{isRtl ? 'نقطة' : 'Points'}</span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                                {isRtl
                                    ? 'كل 100 نقطة تعادل خصم 1.00 دولار. تكسب النقاط تلقائياً مع كل طلب مكتمل.'
                                    : 'Every 100 points equals $1.00 USD discount. Earn points automatically on every completed order.'}
                            </p>
                        </div>

                        <div>
                            <Button asChild variant="outline" size="sm" className="h-9 text-xs font-bold gap-1.5 cursor-pointer">
                                <Link href="/loyalty">
                                    <Coins className="size-3.5 text-amber-500" />
                                    <span>{isRtl ? 'استبدال النقاط برصيد' : 'Redeem Points for Balance'}</span>
                                </Link>
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Redeem Gift Card Section */}
                <div className="rounded-3xl border border-border/70 bg-card p-6 sm:p-8 shadow-sm space-y-4">
                    <div className="flex items-center gap-2">
                        <Gift className="size-5 text-primary" />
                        <h2 className="text-base font-bold text-foreground">
                            {isRtl ? 'استرداد بطاقة هدايا أو قسيمة رقمية' : 'Redeem Digital Gift Card or Voucher'}
                        </h2>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        {isRtl
                            ? 'هل لديك رمز قسيمة ترويجية أو بطاقة هدية رقمية؟ أدخله أدناه لشحن رصيدك على الفور.'
                            : 'Have a promotional voucher or digital gift card code? Enter it below to credit your balance immediately.'}
                    </p>

                    <form onSubmit={handleRedeemGiftCard} className="flex flex-col sm:flex-row gap-3 max-w-md pt-2">
                        <Input
                            dir="ltr"
                            placeholder={isRtl ? 'مثال: GIFT-2026-X89J' : 'e.g. GIFT-2026-X89J'}
                            value={giftCardForm.data.code}
                            onChange={(e) => giftCardForm.setData('code', e.target.value)}
                            className="font-mono uppercase text-xs h-10"
                            required
                        />
                        <Button
                            type="submit"
                            disabled={giftCardForm.processing}
                            className="h-10 text-xs font-bold gap-1 shrink-0 cursor-pointer"
                        >
                            <span>
                                {giftCardForm.processing
                                    ? (isRtl ? 'جاري التحقق...' : 'Verifying...')
                                    : (isRtl ? 'شحن القسيمة' : 'Claim Voucher')}
                            </span>
                        </Button>
                    </form>
                    {giftCardForm.errors.code && (
                        <p className="text-[11px] text-red-500">{giftCardForm.errors.code}</p>
                    )}
                </div>
            </div>

            {/* Secure Payment Gateway Modal */}
            <Dialog open={isPaymentModalOpen} onOpenChange={(open) => !isSimulatingPayment && setIsPaymentModalOpen(open)}>
                <DialogContent className="sm:max-w-md rounded-3xl p-6">
                    <DialogHeader className="space-y-1">
                        <div className="flex items-center gap-2 text-primary">
                            <div className="p-2 rounded-xl bg-primary/10">
                                <ShieldCheck className="size-5" />
                            </div>
                            <div className="text-start">
                                <DialogTitle className="text-lg font-bold">
                                    {isRtl ? 'بوابة الدفع الآمن' : 'Secure Payment Gateway'}
                                </DialogTitle>
                                <DialogDescription className="text-xs text-muted-foreground flex items-center gap-1">
                                    <Lock className="size-3 text-emerald-600" />
                                    <span>{isRtl ? 'تشفير 256-Bit SSL ومتوافق مع معايير PCI-DSS' : '256-Bit SSL Encrypted & PCI-DSS Compliant'}</span>
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>

                    {/* Order / Top-Up Charge Summary */}
                    <div className="my-2 rounded-2xl bg-muted/50 p-4 border border-border/70 space-y-2">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>{isRtl ? 'مبلغ الشحن' : 'Top-Up Amount'}</span>
                            <span className="font-semibold text-foreground">{format(numericAmount)}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>{isRtl ? 'رسوم معالجة البوابة' : 'Gateway Processing Fee'}</span>
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                {isRtl ? 'مجاناً ($0.00)' : 'FREE ($0.00)'}
                            </span>
                        </div>
                        <div className="border-t border-border/60 pt-2 flex items-center justify-between text-sm font-bold text-foreground">
                            <span>{isRtl ? 'إجمالي المطلوب' : 'Total Due'}</span>
                            <span className="text-primary text-base font-extrabold">{format(numericAmount)}</span>
                        </div>
                    </div>

                    {/* Payment Gateway Method Selection */}
                    <div className="space-y-3">
                        <Label className="text-xs font-bold text-foreground">
                            {isRtl ? 'اختر طريقة الدفع' : 'Select Payment Method'}
                        </Label>
                        <div className="grid grid-cols-3 gap-2">
                            <button
                                type="button"
                                onClick={() => setSelectedGateway('credit_card')}
                                className={`p-3 rounded-2xl border text-center flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                                    selectedGateway === 'credit_card'
                                        ? 'border-primary bg-primary/5 text-primary ring-2 ring-primary/20 shadow-xs'
                                        : 'border-border/70 bg-card hover:bg-muted/60 text-muted-foreground'
                                }`}
                            >
                                <CreditCard className="size-4 shrink-0" />
                                <span className="text-[11px] font-bold">{isRtl ? 'بطاقة ائتمان' : 'Credit Card'}</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setSelectedGateway('paypal')}
                                className={`p-3 rounded-2xl border text-center flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                                    selectedGateway === 'paypal'
                                        ? 'border-primary bg-primary/5 text-primary ring-2 ring-primary/20 shadow-xs'
                                        : 'border-border/70 bg-card hover:bg-muted/60 text-muted-foreground'
                                }`}
                            >
                                <span className="font-black text-xs italic tracking-tighter text-blue-600">PayPal</span>
                                <span className="text-[11px] font-bold">{isRtl ? 'إكسبريس' : 'Express'}</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setSelectedGateway('apple_pay')}
                                className={`p-3 rounded-2xl border text-center flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                                    selectedGateway === 'apple_pay'
                                        ? 'border-primary bg-primary/5 text-primary ring-2 ring-primary/20 shadow-xs'
                                        : 'border-border/70 bg-card hover:bg-muted/60 text-muted-foreground'
                                }`}
                            >
                                <Zap className="size-4 text-amber-500 shrink-0" />
                                <span className="text-[11px] font-bold">{isRtl ? 'أبل باي' : 'Apple Pay'}</span>
                            </button>
                        </div>

                        {/* Credit Card Details via Stripe */}
                        {selectedGateway === 'credit_card' && (
                            <div className="space-y-3 pt-2">
                                <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 space-y-2">
                                    <div className="flex items-center gap-2 text-foreground font-bold text-xs">
                                        <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                        <span>{isRtl ? 'دفع آمن ومشفّر عبر Stripe' : 'Secure Encrypted Checkout via Stripe'}</span>
                                    </div>
                                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                                        {isRtl
                                            ? `سيتم تحويلك مباشرة إلى صفحة Stripe الآمنة لإتمام شحن المحفظة بمبلغ ${format(numericAmount)} بواسطة بطاقات Visa أو Mastercard أو Mada.`
                                            : `You will be securely redirected to Stripe's hosted checkout to deposit ${format(numericAmount)} into your wallet using Visa, Mastercard, or Mada.`}
                                    </p>
                                    <div className="flex items-center gap-1.5 pt-1 text-[10px] text-muted-foreground font-semibold">
                                        <span className="px-2 py-0.5 rounded bg-background border border-border/70">Visa</span>
                                        <span className="px-2 py-0.5 rounded bg-background border border-border/70">Mastercard</span>
                                        <span className="px-2 py-0.5 rounded bg-background border border-border/70">Mada</span>
                                        <span className="px-2 py-0.5 rounded bg-background border border-border/70">Amex</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {selectedGateway === 'paypal' && (
                            <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-4 text-center space-y-1">
                                <p className="text-xs font-bold text-foreground">
                                    {isRtl ? 'بوابة تجريبية لـ PayPal' : 'PayPal Sandbox Gateway'}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                    {isRtl
                                        ? `النقر فوق دفع سيقوم بتفويض ${format(numericAmount)} بأمان عبر محفظة PayPal الخاصة بك.`
                                        : `Clicking pay will securely authorize ${format(numericAmount)} via your PayPal wallet.`}
                                </p>
                            </div>
                        )}

                        {selectedGateway === 'apple_pay' && (
                            <div className="rounded-2xl border border-border/70 bg-card p-4 text-center space-y-1">
                                <p className="text-xs font-bold text-foreground">
                                    {isRtl ? 'Apple Pay بنقرة واحدة' : 'Apple Pay 1-Touch'}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                    {isRtl
                                        ? `محاكاة المصادقة البيومترية FaceID / TouchID بمبلغ ${format(numericAmount)}.`
                                        : `Simulating FaceID / TouchID biometric token authorization for ${format(numericAmount)}.`}
                                </p>
                            </div>
                        )}
                    </div>

                    <DialogFooter className="mt-4 flex flex-col-reverse sm:flex-row gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsPaymentModalOpen(false)}
                            disabled={isSimulatingPayment}
                            className="h-10 rounded-xl text-xs font-semibold cursor-pointer"
                        >
                            {isRtl ? 'إلغاء' : 'Cancel'}
                        </Button>
                        <Button
                            type="button"
                            onClick={handleProcessPayment}
                            disabled={isSimulatingPayment || numericAmount <= 0}
                            className="h-10 rounded-xl text-xs font-bold gap-2 sm:flex-1 cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                            {isSimulatingPayment ? (
                                <>
                                    <Loader2 className="size-4 animate-spin" />
                                    <span>{isRtl ? 'جاري تفويض البوابة...' : 'Authorizing Gateway...'}</span>
                                </>
                            ) : (
                                <>
                                    <Lock className="size-3.5" />
                                    <span>{isRtl ? `تأكيد ودفع ${format(numericAmount)}` : `Confirm & Pay ${format(numericAmount)}`}</span>
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </StorefrontLayout>
    );
}
