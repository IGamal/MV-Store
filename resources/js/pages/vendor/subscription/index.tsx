import React, { useState } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    Crown,
    Check,
    ShieldCheck,
    Clock,
    Zap,
    TrendingDown,
    Award,
    CreditCard,
    Wallet,
    Calendar,
    Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';

interface TierItem {
    id: number;
    name: { en: string; ar: string } | string;
    slug: string;
    description?: { en: string; ar: string } | string | null;
    price_monthly: number | string;
    price_yearly: number | string;
    commission_rate: number | string;
    max_products: number | null;
    payout_frequency_days: number;
    has_verified_badge: boolean;
    has_priority_placement: boolean;
    has_advanced_analytics: boolean;
    badge_color: string;
    features_list?: string[] | null;
}

interface SubscriptionHistoryItem {
    id: number;
    amount_paid: number | string;
    billing_cycle: string;
    payment_method: string;
    status: string;
    starts_at: string;
    ends_at: string;
    created_at: string;
    tier?: TierItem;
}

interface StoreItem {
    id: number;
    name: { en: string; ar: string } | string;
    balance: number | string;
    commission_rate: number | string;
    is_verified: boolean;
    tier_subscribed_at?: string | null;
    tier_expires_at?: string | null;
}

interface VendorSubscriptionProps {
    store: StoreItem;
    tiers: TierItem[];
    currentTier?: TierItem | null;
    history: SubscriptionHistoryItem[];
}

export default function VendorSubscriptionIndex({
    store,
    tiers = [],
    currentTier,
    history = [],
}: VendorSubscriptionProps) {
    const { resolveBilingual, isRtl } = useLocale();
    const { format } = useCurrency();
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
    const [selectedTier, setSelectedTier] = useState<TierItem | null>(null);

    const { data, setData, post, processing, errors, clearErrors } = useForm({
        vendor_tier_id: 0,
        billing_cycle: 'monthly',
        payment_method: 'store_balance',
    });

    const openUpgradeModal = (tier: TierItem) => {
        if (!store) {
            toast.error(isRtl ? 'يرجى إنشاء متجر أولاً قبل تفعيل باقة اشتراك.' : 'Please create a storefront before subscribing to a plan.');
            return;
        }
        clearErrors();
        setSelectedTier(tier);
        setData({
            vendor_tier_id: tier.id,
            billing_cycle: billingCycle,
            payment_method: 'store_balance',
        });
    };

    const handleSubscribe = (e: React.FormEvent) => {
        e.preventDefault();
        if (!store) return;
        post('/vendor/subscription/subscribe', {
            preserveScroll: true,
            onSuccess: (p: any) => {
                if (!p?.props?.flash?.error) {
                    toast.success(isRtl ? 'تم تفعيل باقة الاشتراك بنجاح!' : 'Subscription plan activated!');
                    setSelectedTier(null);
                }
            },
            onError: (err) => {
                toast.error(err.payment_method || (Object.values(err)[0] as string) || (isRtl ? 'فشل تفعيل الخطة.' : 'Failed to activate plan.'));
            },
        });
    };

    return (
        <PanelLayout variant="vendor" title={isRtl ? 'عضويات واشتراكات البائعين' : 'Vendor Membership & Subscription Tiers'}>
            <Head title={isRtl ? 'عضويات واشتراكات البائعين - لوحة التحكم' : 'Vendor Membership Tiers'} />

            <div className="space-y-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h1 className="text-2xl font-bold flex items-center gap-2">
                            <Crown className="w-6 h-6 text-amber-500" />
                            {isRtl ? 'باقات وعضويات البائعين' : 'Vendor Membership Tiers'}
                        </h1>
                        <p className="text-sm text-muted-foreground mt-1">
                            {isRtl
                                ? 'قلل من نسب عمولة المنصة، احصل على شارة التوثيق الرسمية، وتمتع بظهور مميز في صفحات المتجر.'
                                : 'Lower your commission rates, earn verified merchant badges, and get prioritized storefront exposure.'}
                        </p>
                    </div>

                    {/* Monthly / Yearly Switch */}
                    <div className="inline-flex items-center p-1 bg-muted rounded-xl border text-sm">
                        <button
                            type="button"
                            onClick={() => setBillingCycle('monthly')}
                            className={`px-4 py-1.5 rounded-lg font-medium transition-all ${
                                billingCycle === 'monthly' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'
                            }`}
                        >
                            {isRtl ? 'فاتورة شهرية' : 'Monthly Billing'}
                        </button>
                        <button
                            type="button"
                            onClick={() => setBillingCycle('yearly')}
                            className={`px-4 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5 ${
                                billingCycle === 'yearly' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'
                            }`}
                        >
                            <span>{isRtl ? 'فاتورة سنوية' : 'Yearly Billing'}</span>
                            <span className="text-[10px] bg-emerald-500/10 text-emerald-600 px-1.5 py-0.5 rounded-full font-bold">
                                {isRtl ? 'وفر 20%' : 'Save 20%'}
                            </span>
                        </button>
                    </div>
                </div>

                {/* Current Active Plan Status Banner */}
                <div className="p-6 bg-gradient-to-r from-amber-500/10 via-primary/5 to-transparent border border-amber-500/20 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                {isRtl ? 'الخطة النشطة الحالية:' : 'Current Active Plan:'}
                            </span>
                            <Badge className="bg-amber-500 text-black font-bold">
                                {currentTier ? resolveBilingual(currentTier.name) : (isRtl ? 'الخطة القياسية / مجانية' : 'Standard / Free')}
                            </Badge>
                            {store?.is_verified && (
                                <Badge variant="outline" className="text-blue-500 border-blue-500/30 flex items-center gap-1">
                                    <ShieldCheck className="w-3.5 h-3.5" />
                                    <span>{isRtl ? 'متجر موثق' : 'Verified Store'}</span>
                                </Badge>
                            )}
                        </div>
                        <div className="text-sm text-muted-foreground">
                            {isRtl ? 'نسبة عمولة السوق: ' : 'Marketplace Commission Rate: '}
                            <strong className="text-foreground">{currentTier ? currentTier.commission_rate : store?.commission_rate || 15}%</strong>
                            {store?.tier_expires_at && (
                                <span className="ms-3">
                                    • {isRtl ? 'تاريخ التجديد / الانتهاء: ' : 'Renews / Expires on: '}
                                    <strong>{new Date(store.tier_expires_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')}</strong>
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="text-xs text-muted-foreground bg-card/80 p-3 rounded-lg border">
                        {isRtl ? 'رصيد المتجر: ' : 'Store Balance: '}
                        <strong className="text-emerald-600 text-sm">{format(store?.balance || 0)}</strong>
                    </div>
                </div>

                {/* Tier Pricing Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {tiers.map((t) => {
                        const isCurrent = currentTier?.id === t.id;
                        const price = billingCycle === 'yearly' ? Number(t.price_yearly) : Number(t.price_monthly);
                        const isPopular = t.slug === 'pro';

                        return (
                            <div
                                key={t.id}
                                className={`relative rounded-2xl border p-6 flex flex-col justify-between transition-all hover:shadow-lg ${
                                    isPopular
                                        ? 'border-primary ring-2 ring-primary/20 bg-card shadow-md'
                                        : 'border-border bg-card'
                                }`}
                            >
                                {isPopular && (
                                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow">
                                        {isRtl ? 'الأكثر طلباً' : 'Most Popular'}
                                    </div>
                                )}

                                <div>
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h3 className="font-bold text-lg text-foreground">
                                                {resolveBilingual(t.name)}
                                            </h3>
                                            <p className="text-xs text-muted-foreground mt-1">
                                                {t.description ? resolveBilingual(t.description) : (isRtl ? 'جميع ميزات منظومة البائع المتكاملة' : 'Full seller ecosystem features')}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Price */}
                                    <div className="mt-4 mb-6">
                                        <div className="flex items-baseline gap-1" dir={isRtl ? 'rtl' : 'ltr'}>
                                            <span className="text-3xl font-extrabold">{format(price)}</span>
                                            <span className="text-xs text-muted-foreground">
                                                / {billingCycle === 'yearly' ? (isRtl ? 'سنوياً' : 'year') : (isRtl ? 'شهرياً' : 'month')}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Key Value Highlight */}
                                    <div className="p-3 bg-muted/50 rounded-xl mb-6 space-y-2 text-xs">
                                        <div className="flex justify-between font-semibold">
                                            <span className="text-muted-foreground">{isRtl ? 'عمولة المنصة:' : 'Marketplace Commission:'}</span>
                                            <span className="text-emerald-600 font-bold">
                                                {t.commission_rate}%{' '}
                                                {Number(t.commission_rate) < 15 &&
                                                    (isRtl ? `(وفر ${15 - Number(t.commission_rate)}%)` : `(Save ${15 - Number(t.commission_rate)}%)`)}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">{isRtl ? 'دورة التحويل والصرف:' : 'Payout Frequency:'}</span>
                                            <span className="font-medium">{isRtl ? `كل ${t.payout_frequency_days} يوم` : `Every ${t.payout_frequency_days} Days`}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">{isRtl ? 'حد المنتجات:' : 'Max Products:'}</span>
                                            <span className="font-medium">{t.max_products ? `${t.max_products} ${isRtl ? 'منتج' : 'items'}` : (isRtl ? 'غير محدود' : 'Unlimited')}</span>
                                        </div>
                                    </div>

                                    {/* Features Checklist */}
                                    <ul className="space-y-2.5 text-xs text-muted-foreground">
                                        <li className="flex items-center gap-2">
                                            <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                                            <span>
                                                <strong>{t.commission_rate}%</strong>{' '}
                                                {Number(t.commission_rate) >= 15
                                                    ? (isRtl ? 'عمولة السوق القياسية' : 'standard marketplace commission')
                                                    : (isRtl ? 'عمولة مخفضة في المنصة' : 'reduced marketplace commission')}
                                            </span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            {t.has_verified_badge ? (
                                                <Check className="w-4 h-4 text-blue-500 shrink-0" />
                                            ) : (
                                                <span className="w-4 h-4 opacity-30 text-center">-</span>
                                            )}
                                            <span>{isRtl ? 'شارة التوثيق الزرقاء الرسمية للتاجر' : 'Official Verified Merchant Blue Badge'}</span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            {t.has_priority_placement ? (
                                                <Check className="w-4 h-4 text-amber-500 shrink-0" />
                                            ) : (
                                                <span className="w-4 h-4 opacity-30 text-center">-</span>
                                            )}
                                            <span>{isRtl ? 'أولوية الظهور في نتائج البحث والتصنيفات' : 'Priority ranking on Search & Category pages'}</span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            {t.has_advanced_analytics ? (
                                                <Check className="w-4 h-4 text-purple-500 shrink-0" />
                                            ) : (
                                                <span className="w-4 h-4 opacity-30 text-center">-</span>
                                            )}
                                            <span>{isRtl ? 'لوحة تحليلات المبيعات ومعدلات التحويل المتقدمة' : 'Advanced sales analytics & conversion trends'}</span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                                            <span>{isRtl ? 'ربط آلي مع شركات الشحن (أرامكس، دي إتش إل، سمسا)' : 'Automated Courier Integration (DHL, Aramex, SMSA)'}</span>
                                        </li>
                                    </ul>
                                </div>

                                <div className="mt-8">
                                    {isCurrent ? (
                                        <Button disabled className="w-full" variant="outline">
                                            {isRtl ? 'الخطة النشطة الحالية' : 'Current Active Plan'}
                                        </Button>
                                    ) : (
                                        <Button
                                            onClick={() => openUpgradeModal(t)}
                                            className="w-full"
                                            variant={isPopular ? 'default' : 'outline'}
                                        >
                                            {Number(t.price_monthly) === 0
                                                ? (isRtl ? 'الرجوع للخطة المجانية' : 'Downgrade to Free')
                                                : (isRtl ? 'ترقية إلى هذه الخطة' : 'Upgrade to Plan')}
                                        </Button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Subscription & Invoice History */}
                <div className="bg-card border rounded-xl shadow-sm overflow-hidden">
                    <div className="p-4 border-b">
                        <h2 className="font-semibold text-base">
                            {isRtl ? 'سجل الاشتراكات والفواتير' : 'Subscription & Invoice History'}
                        </h2>
                    </div>

                    {history.length === 0 ? (
                        <div className="text-center py-8 text-xs text-muted-foreground">
                            {isRtl ? 'لا توجد معاملات فوترة سابقة مسجلة.' : 'No previous subscription billing transactions recorded.'}
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-xs text-start">
                                <thead className="bg-muted/50 uppercase font-semibold text-muted-foreground">
                                    <tr>
                                        <th className="py-3 px-4 text-start">{isRtl ? 'باقة الاشتراك' : 'Tier Plan'}</th>
                                        <th className="py-3 px-4 text-start">{isRtl ? 'المبلغ المدفوع' : 'Amount Paid'}</th>
                                        <th className="py-3 px-4 text-start">{isRtl ? 'دورة الدفع' : 'Billing Cycle'}</th>
                                        <th className="py-3 px-4 text-start">{isRtl ? 'طريقة الدفع' : 'Payment Method'}</th>
                                        <th className="py-3 px-4 text-start">{isRtl ? 'الحالة' : 'Status'}</th>
                                        <th className="py-3 px-4 text-start">{isRtl ? 'فترة الصلاحية' : 'Active Dates'}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {history.map((h) => (
                                        <tr key={h.id}>
                                            <td className="py-3 px-4 font-semibold text-start">
                                                {h.tier ? resolveBilingual(h.tier.name) : (isRtl ? 'خطة' : 'Plan')}
                                            </td>
                                            <td className="py-3 px-4 font-mono font-medium text-start">
                                                {format(h.amount_paid)}
                                            </td>
                                            <td className="py-3 px-4 capitalize text-start">
                                                {h.billing_cycle === 'monthly' ? (isRtl ? 'شهري' : 'Monthly') : (isRtl ? 'سنوي' : 'Yearly')}
                                            </td>
                                            <td className="py-3 px-4 capitalize text-start">
                                                {h.payment_method === 'store_balance'
                                                    ? (isRtl ? 'رصيد المتجر' : 'Store Balance')
                                                    : h.payment_method.replace('_', ' ')}
                                            </td>
                                            <td className="py-3 px-4 text-start">
                                                <Badge
                                                    variant="outline"
                                                    className={`capitalize ${
                                                        h.status === 'active'
                                                            ? 'text-emerald-600 border-emerald-500/20 bg-emerald-500/10'
                                                            : h.status === 'cancelled'
                                                            ? 'text-red-600 border-red-500/20 bg-red-500/10'
                                                            : 'text-muted-foreground border-border bg-muted/40'
                                                    }`}
                                                >
                                                    {h.status === 'active'
                                                        ? (isRtl ? 'نشط' : 'Active')
                                                        : h.status === 'expired'
                                                        ? (isRtl ? 'منتهي' : 'Expired')
                                                        : h.status === 'cancelled'
                                                        ? (isRtl ? 'ملغي' : 'Cancelled')
                                                        : h.status}
                                                </Badge>
                                            </td>
                                            <td className="py-3 px-4 text-muted-foreground text-start">
                                                {new Date(h.starts_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')} — {new Date(h.ends_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* Upgrade Modal */}
                {selectedTier && (
                    <div
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                        onClick={() => !processing && setSelectedTier(null)}
                    >
                        <div
                            className="bg-card border rounded-xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 shadow-xl animate-in fade-in zoom-in-95 relative"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex items-start justify-between gap-2 mb-2">
                                <h3 className="font-bold text-lg flex items-center gap-2">
                                    <Crown className="w-5 h-5 text-amber-500" />
                                    {isRtl ? 'تأكيد تفعيل الاشتراك' : 'Confirm Plan Activation'}
                                </h3>
                                <button
                                    type="button"
                                    disabled={processing}
                                    onClick={() => setSelectedTier(null)}
                                    aria-label={isRtl ? 'إغلاق' : 'Close'}
                                    className="text-muted-foreground hover:text-foreground text-sm p-1 rounded-md cursor-pointer"
                                >
                                    ✕
                                </button>
                            </div>
                            <p className="text-xs text-muted-foreground mb-4">
                                {isRtl ? (
                                    <>
                                        أنت على وشك الاشتراك في <strong>{resolveBilingual(selectedTier.name)}</strong> ({billingCycle === 'yearly' ? 'سنوي' : 'شهري'}).
                                    </>
                                ) : (
                                    <>
                                        You are subscribing to <strong>{resolveBilingual(selectedTier.name)}</strong> ({billingCycle}).
                                    </>
                                )}
                            </p>

                            <form onSubmit={handleSubscribe} className="space-y-4 text-sm">
                                <div className="p-4 bg-muted/50 rounded-xl space-y-2">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">{isRtl ? 'سعر الخطة:' : 'Plan Price:'}</span>
                                        <span className="font-bold text-base">
                                            {format(billingCycle === 'yearly' ? selectedTier.price_yearly : selectedTier.price_monthly)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-xs">
                                        <span className="text-muted-foreground">{isRtl ? 'نسبة العمولة الجديدة:' : 'New Commission Rate:'}</span>
                                        <span className="text-emerald-600 font-bold">{selectedTier.commission_rate}%</span>
                                    </div>
                                </div>

                                <div>
                                    <label className="text-xs font-semibold text-muted-foreground uppercase">
                                        {isRtl ? 'طريقة الدفع' : 'Payment Method'}
                                    </label>
                                    <select
                                        className="w-full mt-1.5 h-10 px-3 rounded-md border bg-background text-sm"
                                        value={data.payment_method}
                                        onChange={(e) => setData('payment_method', e.target.value)}
                                    >
                                        <option value="store_balance">
                                            {isRtl
                                                ? `خصم من رصيد المتجر (${format(store?.balance || 0)} متاح)`
                                                : `Deduct from Store Balance (${format(store?.balance || 0)} Available)`}
                                        </option>
                                        <option value="wallet">
                                            {isRtl ? 'المحفظة الإلكترونية' : 'Customer Wallet'}
                                        </option>
                                    </select>
                                    {errors.payment_method && (
                                        <p className="text-xs text-destructive mt-1">{errors.payment_method}</p>
                                    )}
                                    {errors.vendor_tier_id && (
                                        <p className="text-xs text-destructive mt-1">{errors.vendor_tier_id}</p>
                                    )}
                                </div>

                                <div className="pt-2 flex justify-end gap-2">
                                    <Button type="button" variant="outline" onClick={() => setSelectedTier(null)}>
                                        {isRtl ? 'إلغاء' : 'Cancel'}
                                    </Button>
                                    <Button type="submit" disabled={processing}>
                                        {processing
                                            ? (isRtl ? 'جاري التفعيل...' : 'Activating...')
                                            : (isRtl ? 'تأكيد وتفعيل' : 'Confirm & Activate')}
                                    </Button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </PanelLayout>
    );
}
