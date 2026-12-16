import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DollarSign,
    Wallet,
    ArrowDownRight,
    Clock,
    CheckCircle2,
    XCircle,
    Building2,
    Plus,
    AlertCircle,
    Store as StoreIcon,
    CreditCard,
    FileText,
} from 'lucide-react';
import { toast } from 'sonner';

interface PayoutRecord {
    id: number;
    store_id: number;
    amount: string | number;
    payment_method: string;
    payout_details: {
        account_name: string;
        account_number_or_iban: string;
        bank_name_or_platform?: string;
        swift_or_routing?: string;
    };
    status: 'pending' | 'processing' | 'completed' | 'rejected';
    notes?: string | null;
    transaction_reference?: string | null;
    admin_notes?: string | null;
    processed_at?: string | null;
    created_at: string;
    store?: {
        id: number;
        name: { en: string; ar: string } | string;
        slug: string;
    };
}

interface VendorPayoutsProps {
    payouts: PayoutRecord[];
    stores: Array<{
        id: number;
        name: { en: string; ar: string } | string;
        slug: string;
        balance: string | number;
    }>;
    activeStore?: {
        id: number;
        name: { en: string; ar: string } | string;
        balance: string | number;
    } | null;
    stats: {
        availableBalance: number;
        totalWithdrawn: number;
        pendingPayouts: number;
    };
}

export default function VendorPayoutsIndex({ payouts = [], stores = [], activeStore, stats }: VendorPayoutsProps) {
    const { t, resolveBilingual, isRtl } = useLocale();
    const { format, currency } = useCurrency();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const eligibleStore = stores.find((s) => Number(s.balance) >= 10) || activeStore || stores[0];
    const [formStoreId, setFormStoreId] = useState<number>(eligibleStore?.id || 0);
    const [amount, setAmount] = useState('');
    const [paymentMethod, setPaymentMethod] = useState<'bank_transfer' | 'paypal' | 'wise' | 'crypto_usdt'>('bank_transfer');
    const [accountName, setAccountName] = useState('');
    const [accountNumber, setAccountNumber] = useState('');
    const [bankName, setBankName] = useState('');
    const [swift, setSwift] = useState('');
    const [notes, setNotes] = useState('');
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    const selectedStore = stores.find((s) => s.id === formStoreId) || activeStore;
    const currentStoreBalance = Number(selectedStore?.balance || 0);
    const anyStoreEligible = stores.length > 0 ? stores.some((s) => Number(s.balance) >= 10) : currentStoreBalance >= 10;

    const handleMaxAmount = () => {
        setAmount(currentStoreBalance.toFixed(2));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const numAmount = Number(amount);

        if (!formStoreId) {
            toast.error(isRtl ? 'يرجى اختيار المتجر.' : 'Please select a store.');
            return;
        }

        if (numAmount < 10) {
            toast.error(isRtl ? 'الحد الأدنى لطلب السحب هو 10.00$.' : 'Minimum withdrawal amount is $10.00.');
            return;
        }

        if (numAmount > currentStoreBalance) {
            toast.error(isRtl ? 'مبلغ السحب يتجاوز رصيد المتجر المتاح لديك.' : 'Withdrawal amount exceeds your available store balance.');
            return;
        }

        if (!accountName.trim() || !accountNumber.trim()) {
            toast.error(isRtl ? 'يرجى ملء اسم صاحب الحساب ورقم الحساب أو الآيبان المطلوب.' : 'Please fill in the required account holder name and account/IBAN number.');
            return;
        }

        setIsSubmitting(true);
        setFieldErrors({});
        router.post('/vendor/payouts', {
            store_id: formStoreId,
            amount: numAmount,
            payment_method: paymentMethod,
            payout_details: {
                account_name: accountName.trim(),
                account_number_or_iban: accountNumber.trim(),
                bank_name_or_platform: bankName.trim(),
                swift_or_routing: swift.trim(),
            },
            notes: notes.trim() || null,
        }, {
            preserveScroll: true,
            onFinish: () => setIsSubmitting(false),
            onSuccess: (p: any) => {
                if (!p?.props?.flash?.error) {
                    setIsModalOpen(false);
                    setAmount('');
                    setNotes('');
                    toast.success(isRtl ? 'تم تقديم طلب السحب بنجاح وهو قيد المراجعة!' : 'Payout request submitted successfully!');
                }
            },
            onError: (errs) => {
                setFieldErrors(errs as Record<string, string>);
                toast.error((Object.values(errs)[0] as string) || (isRtl ? 'تعذّر تقديم طلب السحب.' : 'Failed to submit payout request.'));
            },
        });
    };

    const getPaymentMethodLabel = (method: string) => {
        switch (method) {
            case 'bank_transfer':
                return isRtl ? 'تحويل بنكي' : 'Bank Transfer';
            case 'wire_transfer':
                return isRtl ? 'حوالة بنكية' : 'Wire Transfer';
            case 'paypal':
                return 'PayPal';
            case 'wise':
                return 'Wise';
            case 'crypto_usdt':
                return isRtl ? 'محفظة USDT' : 'Crypto USDT';
            default:
                return method.replace(/_/g, ' ');
        }
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'completed':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 font-bold uppercase gap-1 text-[11px]">
                        <CheckCircle2 className="size-3" />
                        <span>{isRtl ? 'مكتمل' : 'Completed'}</span>
                    </Badge>
                );
            case 'pending':
                return (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 font-bold uppercase gap-1 text-[11px]">
                        <Clock className="size-3" />
                        <span>{isRtl ? 'قيد المراجعة' : 'In Review'}</span>
                    </Badge>
                );
            case 'processing':
                return (
                    <Badge variant="outline" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 font-bold uppercase gap-1 text-[11px]">
                        <Wallet className="size-3" />
                        <span>{isRtl ? 'قيد التحويل' : 'Processing'}</span>
                    </Badge>
                );
            case 'rejected':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20 font-bold uppercase gap-1 text-[11px]">
                        <XCircle className="size-3" />
                        <span>{isRtl ? 'مرفوض (تمت إعادة الرصيد)' : 'Rejected (Refunded)'}</span>
                    </Badge>
                );
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    return (
        <PanelLayout variant="vendor" title={isRtl ? 'سحوبات ومستحقات المتاجر' : 'Storefront Payouts'}>
            <Head title={isRtl ? 'المستحقات والسحوبات المالية - بوابة التاجر' : 'Payouts & Withdrawals - Vendor Portal'} />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <Wallet className="size-6 text-primary" />
                            <span>{isRtl ? 'المستحقات والسحوبات المالية' : 'Withdrawals & Payouts'}</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            {isRtl
                                ? 'طلب سحب أرباح متاجرك مباشرة إلى حسابك البنكي أو وسيلة الدفع المعتمدة.'
                                : 'Request store revenue withdrawals directly to your verified bank or payment account.'}
                        </p>
                    </div>

                    <Button
                        type="button"
                        onClick={() => {
                            setFieldErrors({});
                            setIsModalOpen(true);
                        }}
                        className="gap-1.5 font-semibold bg-primary text-primary-foreground shadow-xs cursor-pointer"
                        disabled={!anyStoreEligible}
                    >
                        <Plus className="size-4" />
                        <span>{isRtl ? 'طلب سحب رصيد' : 'Request Payout'}</span>
                    </Button>
                </div>

                {/* KPI Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                        <div>
                            <div className="text-xs text-muted-foreground font-semibold flex items-center gap-1.5">
                                <DollarSign className="size-4 text-emerald-600 dark:text-emerald-400" />
                                <span>{isRtl ? 'رصيد المتجر المتاح' : 'Available Store Balance'}</span>
                            </div>
                            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                                {format(stats.availableBalance)}
                            </div>
                            <div className="text-[11px] text-muted-foreground mt-0.5">
                                {isRtl ? 'جاهز للسحب الفوري' : 'Ready for withdrawal'}
                            </div>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                        <div>
                            <div className="text-xs text-muted-foreground font-semibold flex items-center gap-1.5">
                                <Clock className="size-4 text-amber-500" />
                                <span>{isRtl ? 'قيد المراجعة والموافقة' : 'Pending Approval'}</span>
                            </div>
                            <div className="text-2xl font-bold text-foreground mt-1">
                                {format(stats.pendingPayouts)}
                            </div>
                            <div className="text-[11px] text-muted-foreground mt-0.5">
                                {isRtl ? 'قيد مراجعة وتدقيق الإدارة' : 'Under administrator review'}
                            </div>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                        <div>
                            <div className="text-xs text-muted-foreground font-semibold flex items-center gap-1.5">
                                <CheckCircle2 className="size-4 text-primary" />
                                <span>{isRtl ? 'إجمالي المبالغ المسحوبة' : 'Total Paid Out'}</span>
                            </div>
                            <div className="text-2xl font-bold text-foreground mt-1">
                                {format(stats.totalWithdrawn)}
                            </div>
                            <div className="text-[11px] text-muted-foreground mt-0.5">
                                {isRtl ? 'إجمالي الأرباح المحولة' : 'Lifetime transferred earnings'}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Payout History Table */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <div className="p-4 sm:p-5 border-b border-border/60 flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <FileText className="size-4 text-primary" />
                                <span>{isRtl ? `سجل طلبات السحب (${payouts.length})` : `Payout Requests History (${payouts.length})`}</span>
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                {isRtl
                                    ? 'الجدول الزمني الكامل لطلبات السحب والتحويلات المالية الخاصة بمتجرك.'
                                    : 'Complete timeline of your withdrawal requests and settlements.'}
                            </p>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-start">
                            <thead className="bg-muted/40 border-b border-border/60 text-muted-foreground font-semibold uppercase text-[11px]">
                                <tr>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'رقم الطلب' : 'Request #'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'المتجر' : 'Storefront'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'التاريخ' : 'Date'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'المبلغ' : 'Amount'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'طريقة وحساب التحويل' : 'Method & Account'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'الحالة' : 'Status'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'ملاحظات الإدارة / المرجع' : 'Admin Remarks / Ref'}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {payouts.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-12 text-center text-muted-foreground">
                                            {isRtl
                                                ? 'لم يتم تقديم أي طلبات سحب حتى الآن. انقر على "طلب سحب رصيد" أعلاه عند إتمام مبيعات في متجرك.'
                                                : 'No payout requests submitted yet. Click "Request Payout" above once your store has completed sales.'}
                                        </td>
                                    </tr>
                                ) : (
                                    payouts.map((po) => {
                                        const storeName = po.store ? (typeof po.store.name === 'object' ? resolveBilingual(po.store.name) : po.store.name) : (isRtl ? 'المتجر' : 'Store');

                                        return (
                                            <tr key={po.id} className="hover:bg-muted/20 transition-colors">
                                                <td className="py-3.5 px-4 font-mono font-bold text-foreground">
                                                    #{po.id}
                                                </td>
                                                <td className="py-3.5 px-4 font-medium text-foreground">
                                                    <div className="flex items-center gap-1.5">
                                                        <StoreIcon className="size-3.5 text-primary" />
                                                        <span>{storeName}</span>
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4 text-muted-foreground whitespace-nowrap">
                                                    {new Date(po.created_at).toLocaleDateString(isRtl ? 'ar-EG' : undefined)}
                                                </td>
                                                <td className="py-3.5 px-4 font-bold text-foreground text-sm">
                                                    {format(po.amount)}
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <div className="space-y-0.5">
                                                        <span className="font-semibold text-foreground uppercase tracking-wider text-[10px]">
                                                            {getPaymentMethodLabel(po.payment_method)}
                                                        </span>
                                                        <div className="text-[11px] text-muted-foreground">
                                                            {po.payout_details?.account_name}
                                                            {po.payout_details?.account_number_or_iban && (
                                                                <> (<span dir="ltr" className="inline-block font-mono">{po.payout_details.account_number_or_iban}</span>)</>
                                                            )}
                                                        </div>
                                                        {po.payout_details?.bank_name_or_platform && (
                                                            <div className="text-[10px] text-muted-foreground">
                                                                {po.payout_details.bank_name_or_platform}
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4 text-center">
                                                    {getStatusBadge(po.status)}
                                                </td>
                                                <td className="py-3.5 px-4 text-xs text-muted-foreground max-w-xs">
                                                    {po.transaction_reference && (
                                                        <div className="font-mono text-[11px] text-foreground font-semibold">
                                                            {isRtl ? 'المرجع:' : 'Ref:'} <span dir="ltr" className="inline-block">{po.transaction_reference}</span>
                                                        </div>
                                                    )}
                                                    {po.admin_notes && (
                                                        <div className="text-[11px] italic text-muted-foreground">
                                                            "{po.admin_notes}"
                                                        </div>
                                                    )}
                                                    {!po.transaction_reference && !po.admin_notes && (
                                                        <span className="text-muted-foreground/60">—</span>
                                                    )}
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

            {/* Request Payout Dialog */}
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Wallet className="size-5 text-primary" />
                            <span>{isRtl ? 'طلب سحب رصيد المتجر' : 'Request Storefront Payout'}</span>
                        </DialogTitle>
                        <DialogDescription>
                            {isRtl
                                ? 'سحب الأرباح المتاحة من رصيد متجرك. الحد الأدنى للطلب هو 10.00$.'
                                : 'Withdraw available earnings from your store balance. Minimum request is $10.00.'}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                        {/* Store Selection if multiple */}
                        {stores.length > 1 && (
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-foreground">
                                    {isRtl ? 'اختر المتجر *' : 'Select Storefront *'}
                                </label>
                                <select
                                    value={formStoreId}
                                    onChange={(e) => setFormStoreId(Number(e.target.value))}
                                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs font-medium focus:ring-1 focus:ring-primary"
                                >
                                    {stores.map((st) => (
                                        <option key={st.id} value={st.id}>
                                            {typeof st.name === 'object' ? resolveBilingual(st.name) : st.name} ({isRtl ? 'الرصيد:' : 'Balance:'} {format(st.balance)})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {/* Amount */}
                        <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <label className="text-xs font-semibold text-foreground">
                                    {isRtl ? 'مبلغ السحب (USD $) *' : 'Withdrawal Amount (USD $) *'}
                                </label>
                                <button
                                    type="button"
                                    onClick={handleMaxAmount}
                                    className="text-[11px] text-primary hover:underline font-semibold cursor-pointer"
                                >
                                    {isRtl ? `استخدام الرصيد الأقصى ($${currentStoreBalance.toFixed(2)})` : `Use Max ($${currentStoreBalance.toFixed(2)})`}
                                </button>
                            </div>
                            <Input
                                type="number"
                                step="0.01"
                                min="10"
                                max={currentStoreBalance}
                                dir="ltr"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                placeholder={isRtl ? 'مثال: 250.00' : 'e.g. 250.00'}
                                required
                            />
                            {fieldErrors.amount && <p className="text-[11px] text-destructive">{fieldErrors.amount}</p>}
                            {fieldErrors.store_id && <p className="text-[11px] text-destructive">{fieldErrors.store_id}</p>}
                        </div>

                        {/* Payment Method */}
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground">
                                {isRtl ? 'طريقة الاستلام والتحويل *' : 'Payment Method *'}
                            </label>
                            <select
                                value={paymentMethod}
                                onChange={(e) => setPaymentMethod(e.target.value as any)}
                                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs font-medium focus:ring-1 focus:ring-primary"
                            >
                                <option value="bank_transfer">{isRtl ? 'تحويل بنكي مباشر (ACH/SWIFT/آيبان)' : 'Direct Bank Transfer / Wire (ACH/SWIFT)'}</option>
                                <option value="paypal">PayPal</option>
                                <option value="wise">Wise (TransferWise)</option>
                                <option value="crypto_usdt">Crypto USDT (TRC-20 / ERC-20)</option>
                            </select>
                        </div>

                        {/* Account Name */}
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground">
                                {paymentMethod === 'paypal'
                                    ? (isRtl ? 'اسم صاحب حساب بايبال *' : 'PayPal Full Name *')
                                    : (isRtl ? 'اسم المستفيد / صاحب الحساب البنكي *' : 'Account Beneficiary Name *')}
                            </label>
                            <Input
                                type="text"
                                value={accountName}
                                onChange={(e) => setAccountName(e.target.value)}
                                placeholder={isRtl ? 'مثال: محمد أحمد / شركة الأفق' : 'e.g. John Doe / Apex Labs LLC'}
                                required
                            />
                        </div>

                        {/* Account Number / IBAN / PayPal Email */}
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground">
                                {paymentMethod === 'paypal'
                                    ? (isRtl ? 'البريد الإلكتروني لحساب بايبال *' : 'PayPal Email Address *')
                                    : (paymentMethod === 'crypto_usdt' ? (isRtl ? 'عنوان محفظة USDT *' : 'USDT Wallet Address *') : (isRtl ? 'رقم الآيبان IBAN أو رقم الحساب *' : 'IBAN or Account Number *'))}
                            </label>
                            <Input
                                type="text"
                                value={accountNumber}
                                onChange={(e) => setAccountNumber(e.target.value)}
                                placeholder={paymentMethod === 'paypal' ? 'payouts@mybusiness.com' : (isRtl ? 'رقم الآيبان أو الحساب البنكي' : 'IBAN / Account Number')}
                                required
                            />
                        </div>

                        {/* Bank Name / SWIFT (only if bank transfer or wise) */}
                        {(paymentMethod === 'bank_transfer' || paymentMethod === 'wise') && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-foreground">{isRtl ? 'اسم البنك' : 'Bank Name'}</label>
                                    <Input
                                        type="text"
                                        value={bankName}
                                        onChange={(e) => setBankName(e.target.value)}
                                        placeholder={isRtl ? 'مثال: بنك الراجحي / الأهلي / HSBC' : 'e.g. Chase / Al Rajhi / HSBC'}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-foreground">{isRtl ? 'رمز السويفت SWIFT / BIC' : 'SWIFT / BIC / Routing'}</label>
                                    <Input
                                        type="text"
                                        value={swift}
                                        onChange={(e) => setSwift(e.target.value)}
                                        placeholder={isRtl ? 'مثال: RJHISA22' : 'e.g. RJHISA22'}
                                    />
                                </div>
                            </div>
                        )}

                        {/* Notes */}
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground">
                                {isRtl ? 'ملاحظات إضافية للقسم المالي (اختياري)' : 'Additional Notes (Optional)'}
                            </label>
                            <Textarea
                                rows={2}
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder={isRtl ? 'أي تعليمات تحويل خاصة للمسؤول المالي...' : 'Any special transfer instructions for the financial team...'}
                            />
                        </div>

                        <DialogFooter className="pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsModalOpen(false)}
                                disabled={isSubmitting}
                            >
                                {isRtl ? 'إلغاء' : 'Cancel'}
                            </Button>
                            <Button
                                type="submit"
                                disabled={isSubmitting}
                                className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
                            >
                                {isSubmitting
                                    ? (isRtl ? 'جاري التقديم...' : 'Submitting...')
                                    : (isRtl ? 'تأكيد وتقديم طلب السحب' : 'Confirm & Submit Payout')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </PanelLayout>
    );
}
