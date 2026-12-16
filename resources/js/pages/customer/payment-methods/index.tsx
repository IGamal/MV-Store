import { useState } from 'react';
import { Head, Link, useForm, router } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    CreditCard,
    Plus,
    Edit2,
    Trash2,
    Check,
    CheckCircle2,
    Lock,
    ShieldCheck,
    ChevronRight,
    ChevronLeft,
    Sparkles,
    Wallet,
} from 'lucide-react';

interface PaymentMethodData {
    id: number;
    user_id: number;
    type: 'credit_card' | 'paypal' | 'apple_pay' | 'cash_on_delivery';
    card_brand?: string | null;
    last_four?: string | null;
    holder_name: string;
    expiry_month?: number | null;
    expiry_year?: number | null;
    paypal_email?: string | null;
    is_default: boolean;
    created_at: string;
}

interface PaymentMethodsProps {
    paymentMethods: PaymentMethodData[];
    walletBalance?: number;
}

export default function PaymentMethodsIndex({ paymentMethods = [], walletBalance = 0 }: PaymentMethodsProps) {
    const { t, isRtl } = useLocale();
    const { format } = useCurrency();
    const ArrowIcon = isRtl ? ChevronLeft : ChevronRight;

    // Modals & in-flight locks
    const [modalOpen, setModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<PaymentMethodData | null>(null);
    const [deleteId, setDeleteId] = useState<number | null>(null);
    const [settingDefaultId, setSettingDefaultId] = useState<number | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    // Form
    const currentYear = new Date().getFullYear();
    const form = useForm({
        type: 'credit_card' as 'credit_card' | 'paypal' | 'apple_pay' | 'cash_on_delivery',
        holder_name: '',
        card_number: '',
        card_brand: '',
        expiry_month: new Date().getMonth() + 1,
        expiry_year: currentYear + 2,
        cvv: '',
        paypal_email: '',
        is_default: false,
    });

    const openCreateModal = () => {
        setEditingItem(null);
        form.clearErrors();
        form.setData({
            type: 'credit_card',
            holder_name: '',
            card_number: '',
            card_brand: '',
            expiry_month: 12,
            expiry_year: currentYear + 3,
            cvv: '',
            paypal_email: '',
            is_default: paymentMethods.length === 0,
        });
        setModalOpen(true);
    };

    const openEditModal = (item: PaymentMethodData) => {
        setEditingItem(item);
        form.clearErrors();
        form.setData({
            type: item.type,
            holder_name: item.holder_name,
            card_number: item.last_four ? `•••• •••• •••• ${item.last_four}` : '',
            card_brand: item.card_brand || '',
            expiry_month: item.expiry_month || 12,
            expiry_year: item.expiry_year || currentYear + 2,
            cvv: '',
            paypal_email: item.paypal_email || '',
            is_default: item.is_default,
        });
        setModalOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.transform((data) => {
            if (data.type === 'paypal') {
                return {
                    type: data.type,
                    holder_name: data.holder_name,
                    paypal_email: data.paypal_email,
                    is_default: data.is_default,
                };
            }
            const payload: Record<string, any> = {
                type: data.type,
                holder_name: data.holder_name,
                card_number: data.card_number,
                expiry_month: data.expiry_month,
                expiry_year: data.expiry_year,
                cvv: data.cvv,
                is_default: data.is_default,
            };
            if (data.card_brand) {
                payload.card_brand = data.card_brand;
            }
            return payload;
        });

        if (editingItem) {
            form.put(`/payment-methods/${editingItem.id}`, {
                onSuccess: (p: any) => {
                    if (!p?.props?.flash?.error) setModalOpen(false);
                },
                onError: () => toast.error(isRtl ? 'يرجى التحقق من بيانات وسيلة الدفع.' : 'Please verify your payment details.'),
            });
        } else {
            form.post('/payment-methods', {
                onSuccess: (p: any) => {
                    if (!p?.props?.flash?.error) setModalOpen(false);
                },
                onError: () => toast.error(isRtl ? 'يرجى التحقق من بيانات وسيلة الدفع.' : 'Please verify your payment details.'),
            });
        }
    };

    const handleSetDefault = (id: number) => {
        if (settingDefaultId !== null) return;
        setSettingDefaultId(id);
        router.patch(`/payment-methods/${id}/default`, {}, {
            preserveScroll: true,
            onError: () => toast.error(isRtl ? 'تعذّر تحديث وسيلة الدفع الافتراضية.' : 'Failed to update default payment method.'),
            onFinish: () => setSettingDefaultId(null),
        });
    };

    const handleDelete = () => {
        if (!deleteId || isDeleting) return;
        setIsDeleting(true);
        router.delete(`/payment-methods/${deleteId}`, {
            preserveScroll: true,
            onSuccess: () => setDeleteId(null),
            onError: () => toast.error(isRtl ? 'تعذّر حذف وسيلة الدفع.' : 'Failed to delete payment method.'),
            onFinish: () => setIsDeleting(false),
        });
    };

    // Card gradient theme helper
    const getCardGradient = (brand?: string | null, type?: string) => {
        if (type === 'paypal') {
            return 'from-sky-700 via-blue-800 to-indigo-900';
        }
        switch (brand?.toLowerCase()) {
            case 'mastercard':
                return 'from-rose-800 via-amber-900 to-stone-900';
            case 'american express':
                return 'from-emerald-800 via-teal-900 to-slate-900';
            default:
                return 'from-indigo-900 via-slate-900 to-neutral-900';
        }
    };

    return (
        <StorefrontLayout>
            <Head title={`${t('payment.title')} | MV-Store`} />

            {/* Breadcrumb Navigation */}
            <nav className="bg-muted/30 border-b border-border/60 py-3.5 text-xs">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center gap-2 text-muted-foreground">
                    <Link href="/" className="hover:text-foreground transition-colors font-medium">
                        {t('nav.home')}
                    </Link>
                    <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                    <span className="font-semibold text-foreground">{t('payment.title')}</span>
                </div>
            </nav>

            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-border/60">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2.5">
                            <CreditCard className="size-7 text-primary" />
                            <span>{t('payment.title')}</span>
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {t('payment.subtitle')}
                        </p>
                    </div>

                    <Button onClick={openCreateModal} className="rounded-full gap-2 text-xs font-semibold shadow-xs cursor-pointer">
                        <Plus className="size-4" />
                        <span>{t('payment.add_new')}</span>
                    </Button>
                </div>

                {/* Account Wallet / Refund Balance Card */}
                <div className="mt-6 rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent p-6 shadow-xs relative overflow-hidden">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <div className="size-14 rounded-2xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-inner">
                                <Wallet className="size-7" />
                            </div>
                            <div>
                                <span className="text-xs uppercase tracking-wider font-bold text-muted-foreground">
                                    {isRtl ? 'محفظة المتجر ورصيد الاسترداد' : 'Store Wallet & Refund Credit'}
                                </span>
                                <div className="text-3xl font-extrabold text-foreground font-mono mt-0.5">
                                    {format(walletBalance)}
                                </div>
                                <p className="text-xs text-muted-foreground mt-1 max-w-lg">
                                    {isRtl
                                        ? 'تُودع هنا مبالغ الاسترداد الناتجة عن المرتجعات المقبولة ورصيد المتجر. يمكنك استخدام هذا الرصيد مباشرة وسلاسة عند إتمام الطلب للشراء مجدداً.'
                                        : 'Refunds from approved returns and store credits are deposited here. You can use this balance seamlessly at checkout to pay for new purchases.'}
                                </p>
                            </div>
                        </div>
                        <div className="shrink-0 flex items-center gap-2">
                            <Button variant="outline" size="sm" asChild className="rounded-full text-xs font-semibold gap-1.5 cursor-pointer">
                                <Link href="/#all-products-section">
                                    <Sparkles className="size-3.5 text-emerald-500" />
                                    <span>{isRtl ? 'تسوق باستخدام الرصيد' : 'Shop with Balance'}</span>
                                </Link>
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Security Note Banner */}
                <div className="mt-6 rounded-2xl border border-border/70 bg-card/60 p-4 flex items-center gap-3 text-xs text-muted-foreground">
                    <ShieldCheck className="size-5 text-emerald-500 shrink-0" />
                    <span>{t('payment.security_note')}</span>
                </div>

                {/* Grid or Empty State */}
                {paymentMethods.length === 0 ? (
                    <div className="mt-10 rounded-3xl border border-dashed border-border/80 bg-card p-12 text-center shadow-xs">
                        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-4">
                            <CreditCard className="size-8" />
                        </div>
                        <h3 className="text-lg font-bold text-foreground">
                            {t('payment.empty')}
                        </h3>
                        <p className="mt-2 text-sm text-muted-foreground max-w-md mx-auto">
                            {t('payment.empty_desc')}
                        </p>
                        <div className="mt-6">
                            <Button onClick={openCreateModal} className="rounded-full gap-2 px-6 shadow-sm cursor-pointer">
                                <Plus className="size-4" />
                                <span>{t('payment.add_new')}</span>
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {paymentMethods.map((pm) => {
                            const isPaypal = pm.type === 'paypal';
                            const cardGradient = getCardGradient(pm.card_brand, pm.type);

                            return (
                                <div
                                    key={pm.id}
                                    className="rounded-3xl border border-border/70 bg-card p-5 shadow-xs flex flex-col justify-between transition-all hover:shadow-md"
                                >
                                    {/* Realistic Visual Card Mockup */}
                                    <div
                                        className={`relative h-44 rounded-2xl bg-gradient-to-tr ${cardGradient} p-5 text-white shadow-md flex flex-col justify-between overflow-hidden select-none`}
                                    >
                                        {/* Subtle background glow */}
                                        <div className="absolute -right-10 -bottom-10 size-36 rounded-full bg-white/10 blur-xl pointer-events-none" />

                                        {/* Top Card Row */}
                                        <div className="flex items-center justify-between z-10">
                                            <div className="flex items-center gap-2">
                                                {!isPaypal && (
                                                    <div className="size-8 rounded-md bg-amber-400/80 border border-amber-300/40 flex items-center justify-center shadow-inner">
                                                        <div className="w-5 h-4 border border-amber-900/40 rounded-xs grid grid-cols-2 gap-0.5 opacity-60">
                                                            <div className="bg-amber-900/30"></div>
                                                            <div className="bg-amber-900/30"></div>
                                                        </div>
                                                    </div>
                                                )}
                                                <span className="text-xs font-bold tracking-wider uppercase text-white/90">
                                                    {isPaypal ? 'PayPal' : pm.card_brand || 'Card'}
                                                </span>
                                            </div>

                                            {pm.is_default && (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-white/20 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-bold text-white border border-white/20">
                                                    <CheckCircle2 className="size-3" />
                                                    {t('payment.default_badge')}
                                                </span>
                                            )}
                                        </div>

                                        {/* Card Number / Details */}
                                        <div className="z-10 py-2">
                                            {isPaypal ? (
                                                <p className="font-mono text-sm tracking-wide text-white/90 truncate">
                                                    {pm.paypal_email}
                                                </p>
                                            ) : (
                                                <p className="font-mono text-base tracking-widest text-white/95" dir="ltr">
                                                    •••• •••• •••• {pm.last_four || '••••'}
                                                </p>
                                            )}
                                        </div>

                                        {/* Bottom Row: Holder & Expiry */}
                                        <div className="flex items-end justify-between z-10 text-[11px]">
                                            <div className="truncate max-w-[150px]">
                                                <span className="block text-[9px] uppercase tracking-wider text-white/60">
                                                    {isRtl ? 'اسم حامل البطاقة' : 'Cardholder'}
                                                </span>
                                                <span className="font-semibold text-white truncate block">
                                                    {pm.holder_name}
                                                </span>
                                            </div>

                                            {!isPaypal && pm.expiry_month && pm.expiry_year && (
                                                <div className="text-end">
                                                    <span className="block text-[9px] uppercase tracking-wider text-white/60">
                                                        {isRtl ? 'الانتهاء' : 'Expires'}
                                                    </span>
                                                    <span className="font-mono font-semibold text-white">
                                                        {String(pm.expiry_month).padStart(2, '0')}/
                                                        {String(pm.expiry_year).slice(-2)}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Action Toolbar Below Card */}
                                    <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between gap-2">
                                        {!pm.is_default ? (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                disabled={settingDefaultId === pm.id}
                                                onClick={() => handleSetDefault(pm.id)}
                                                className="h-8 text-xs text-muted-foreground hover:text-foreground rounded-xl gap-1.5 cursor-pointer px-2"
                                            >
                                                <Check className="size-3.5" />
                                                <span>{t('payment.set_default')}</span>
                                            </Button>
                                        ) : (
                                            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                                <CheckCircle2 className="size-3.5" />
                                                {t('payment.default_badge')}
                                            </span>
                                        )}

                                        <div className="flex items-center gap-1">
                                            <button
                                                type="button"
                                                onClick={() => openEditModal(pm)}
                                                className="p-2 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors cursor-pointer"
                                                title={t('payment.edit')}
                                                aria-label={t('payment.edit')}
                                            >
                                                <Edit2 className="size-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setDeleteId(pm.id)}
                                                className="p-2 text-muted-foreground hover:text-red-600 rounded-lg hover:bg-red-500/10 transition-colors cursor-pointer"
                                                title={t('payment.delete')}
                                                aria-label={t('payment.delete')}
                                            >
                                                <Trash2 className="size-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Create / Edit Modal Dialog */}
            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="sm:max-w-lg rounded-3xl p-6 bg-card border-border/80">
                    <DialogHeader>
                        <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                            <CreditCard className="size-5 text-primary" />
                            <span>
                                {editingItem ? t('payment.edit') : t('payment.add_new')}
                            </span>
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground">
                            {t('payment.subtitle')}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4 py-2">
                        {/* Method Type (only on create) */}
                        {!editingItem && (
                            <div>
                                <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                                    {isRtl ? 'نوع طريقة الدفع' : 'Payment Method Type'}
                                </Label>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => form.setData('type', 'credit_card')}
                                        className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                                            form.data.type === 'credit_card'
                                                ? 'border-primary bg-primary/10 text-primary'
                                                : 'border-border/70 text-muted-foreground hover:border-border'
                                        }`}
                                    >
                                        {t('payment.credit_card')}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => form.setData('type', 'paypal')}
                                        className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                                            form.data.type === 'paypal'
                                                ? 'border-primary bg-primary/10 text-primary'
                                                : 'border-border/70 text-muted-foreground hover:border-border'
                                        }`}
                                    >
                                        {t('payment.paypal')}
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Cardholder Name */}
                        <div>
                            <Label className="text-xs font-semibold text-foreground mb-1 block">
                                {t('payment.holder_name')} *
                            </Label>
                            <Input
                                value={form.data.holder_name}
                                onChange={(e) => form.setData('holder_name', e.target.value)}
                                placeholder={isRtl ? 'مثال: أحمد محمد' : 'e.g. Johnathan Doe'}
                                required
                                className="h-9 text-xs rounded-xl"
                            />
                            {form.errors.holder_name && (
                                <p className="text-[11px] text-red-500 mt-1">
                                    {form.errors.holder_name}
                                </p>
                            )}
                        </div>

                        {/* Credit Card Specific Inputs */}
                        {form.data.type === 'credit_card' ? (
                            <>
                                {!editingItem && (
                                    <div>
                                        <Label className="text-xs font-semibold text-foreground mb-1 block">
                                            {t('payment.card_number')} *
                                        </Label>
                                        <Input
                                            dir="ltr"
                                            value={form.data.card_number}
                                            onChange={(e) => form.setData('card_number', e.target.value)}
                                            placeholder="4242 •••• •••• 4242"
                                            required
                                            maxLength={19}
                                            className="h-9 text-xs font-mono rounded-xl"
                                        />
                                        {form.errors.card_number && (
                                            <p className="text-[11px] text-red-500 mt-1">
                                                {form.errors.card_number}
                                            </p>
                                        )}
                                    </div>
                                )}

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <div>
                                        <Label className="text-xs font-semibold text-foreground mb-1 block">
                                            {isRtl ? 'الشهر *' : 'Month *'}
                                        </Label>
                                        <select
                                            value={form.data.expiry_month}
                                            onChange={(e) =>
                                                form.setData('expiry_month', Number(e.target.value))
                                            }
                                            className="h-9 w-full rounded-xl border border-border/80 bg-background px-3 text-xs focus:ring-1 focus:ring-primary"
                                        >
                                            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                                                <option key={m} value={m}>
                                                    {String(m).padStart(2, '0')}
                                                </option>
                                            ))}
                                        </select>
                                        {form.errors.expiry_month && (
                                            <p className="text-[11px] text-red-500 mt-1">{form.errors.expiry_month}</p>
                                        )}
                                    </div>

                                    <div>
                                        <Label className="text-xs font-semibold text-foreground mb-1 block">
                                            {isRtl ? 'السنة *' : 'Year *'}
                                        </Label>
                                        <select
                                            value={form.data.expiry_year}
                                            onChange={(e) =>
                                                form.setData('expiry_year', Number(e.target.value))
                                            }
                                            className="h-9 w-full rounded-xl border border-border/80 bg-background px-3 text-xs focus:ring-1 focus:ring-primary"
                                        >
                                            {Array.from(
                                                new Set([
                                                    ...(form.data.expiry_year < currentYear ? [form.data.expiry_year] : []),
                                                    ...Array.from({ length: 12 }, (_, i) => currentYear + i),
                                                ])
                                            ).map((y) => (
                                                <option key={y} value={y}>
                                                    {y}
                                                </option>
                                            ))}
                                        </select>
                                        {form.errors.expiry_year && (
                                            <p className="text-[11px] text-red-500 mt-1">{form.errors.expiry_year}</p>
                                        )}
                                    </div>

                                    <div>
                                        <Label className="text-xs font-semibold text-foreground mb-1 block">
                                            {isRtl ? 'رمز الأمان (CVV)' : 'CVV'}
                                        </Label>
                                        <Input
                                            dir="ltr"
                                            value={form.data.cvv}
                                            onChange={(e) => form.setData('cvv', e.target.value)}
                                            placeholder="•••"
                                            maxLength={4}
                                            className="h-9 text-xs font-mono rounded-xl"
                                        />
                                        {form.errors.cvv && (
                                            <p className="text-[11px] text-red-500 mt-1">{form.errors.cvv}</p>
                                        )}
                                    </div>
                                </div>
                            </>
                        ) : form.data.type === 'paypal' ? (
                            <div>
                                <Label className="text-xs font-semibold text-foreground mb-1 block">
                                    {t('payment.paypal_email')} *
                                </Label>
                                <Input
                                    type="email"
                                    dir="ltr"
                                    value={form.data.paypal_email}
                                    onChange={(e) => form.setData('paypal_email', e.target.value)}
                                    placeholder="your-paypal@email.com"
                                    required
                                    className="h-9 text-xs rounded-xl"
                                />
                                {form.errors.paypal_email && (
                                    <p className="text-[11px] text-red-500 mt-1">
                                        {form.errors.paypal_email}
                                    </p>
                                )}
                            </div>
                        ) : null}

                        {/* Is Default Checkbox */}
                        <div className="flex items-center gap-2 pt-2">
                            <input
                                type="checkbox"
                                id="payment_is_default"
                                checked={form.data.is_default}
                                disabled={Boolean(editingItem?.is_default)}
                                onChange={(e) => form.setData('is_default', e.target.checked)}
                                className="size-4 rounded text-primary focus:ring-primary border-border/80 cursor-pointer disabled:opacity-60"
                            />
                            <Label
                                htmlFor="payment_is_default"
                                className="text-xs font-medium text-foreground cursor-pointer"
                            >
                                {t('payment.make_default')}
                            </Label>
                        </div>
                        {form.errors.type && (
                            <p className="text-[11px] text-red-500">{form.errors.type}</p>
                        )}

                        <DialogFooter className="pt-4 gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setModalOpen(false)}
                                className="rounded-xl text-xs"
                            >
                                {t('action.cancel')}
                            </Button>
                            <Button
                                type="submit"
                                disabled={form.processing}
                                className="rounded-xl text-xs font-semibold shadow-xs"
                            >
                                {editingItem ? t('action.save') : t('payment.add_new')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
                <DialogContent className="sm:max-w-md rounded-3xl p-6 bg-card border-border/80">
                    <DialogHeader>
                        <DialogTitle className="text-base font-bold text-foreground">
                            {t('payment.delete')}
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground mt-2">
                            {t('payment.delete_confirm')}
                        </DialogDescription>
                    </DialogHeader>

                    <DialogFooter className="mt-4 gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDeleteId(null)}
                            className="rounded-xl text-xs"
                        >
                            {t('action.cancel')}
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={isDeleting}
                            onClick={handleDelete}
                            className="rounded-xl text-xs font-semibold"
                        >
                            {isDeleting ? (isRtl ? 'جاري الحذف...' : 'Deleting...') : t('payment.delete')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </StorefrontLayout>
    );
}
