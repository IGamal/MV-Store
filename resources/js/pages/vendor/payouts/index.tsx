import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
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
    const { t, resolveBilingual } = useLocale();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [formStoreId, setFormStoreId] = useState<number>(activeStore?.id || stores[0]?.id || 0);
    const [amount, setAmount] = useState('');
    const [paymentMethod, setPaymentMethod] = useState<'bank_transfer' | 'paypal' | 'wise' | 'crypto_usdt'>('bank_transfer');
    const [accountName, setAccountName] = useState('');
    const [accountNumber, setAccountNumber] = useState('');
    const [bankName, setBankName] = useState('');
    const [swift, setSwift] = useState('');
    const [notes, setNotes] = useState('');

    const selectedStore = stores.find((s) => s.id === formStoreId) || activeStore;
    const currentStoreBalance = Number(selectedStore?.balance || 0);

    const handleMaxAmount = () => {
        setAmount(currentStoreBalance.toFixed(2));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const numAmount = Number(amount);

        if (!formStoreId) {
            toast.error('Please select a store.');
            return;
        }

        if (numAmount < 10) {
            toast.error('Minimum withdrawal amount is $10.00.');
            return;
        }

        if (numAmount > currentStoreBalance) {
            toast.error('Withdrawal amount exceeds your available store balance.');
            return;
        }

        if (!accountName.trim() || !accountNumber.trim()) {
            toast.error('Please fill in the required account holder name and account/IBAN number.');
            return;
        }

        setIsSubmitting(true);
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
            onSuccess: () => {
                setIsModalOpen(false);
                setAmount('');
                setNotes('');
                toast.success('Payout request submitted successfully!');
            },
        });
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'completed':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 font-bold uppercase gap-1 text-[11px]">
                        <CheckCircle2 className="size-3" />
                        <span>Completed</span>
                    </Badge>
                );
            case 'pending':
                return (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 font-bold uppercase gap-1 text-[11px]">
                        <Clock className="size-3" />
                        <span>In Review</span>
                    </Badge>
                );
            case 'processing':
                return (
                    <Badge variant="outline" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 font-bold uppercase gap-1 text-[11px]">
                        <Wallet className="size-3" />
                        <span>Processing</span>
                    </Badge>
                );
            case 'rejected':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20 font-bold uppercase gap-1 text-[11px]">
                        <XCircle className="size-3" />
                        <span>Rejected (Refunded)</span>
                    </Badge>
                );
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    return (
        <PanelLayout variant="vendor" title="Storefront Payouts">
            <Head title="Payouts & Withdrawals - Vendor Portal" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <Wallet className="size-6 text-primary" />
                            <span>Withdrawals & Payouts</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            Request store revenue withdrawals directly to your verified bank or payment account.
                        </p>
                    </div>

                    <Button
                        onClick={() => setIsModalOpen(true)}
                        className="gap-1.5 font-semibold bg-primary text-primary-foreground shadow-xs cursor-pointer"
                        disabled={currentStoreBalance < 10}
                    >
                        <Plus className="size-4" />
                        <span>Request Payout</span>
                    </Button>
                </div>

                {/* KPI Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                        <div>
                            <div className="text-xs text-muted-foreground font-semibold flex items-center gap-1.5">
                                <DollarSign className="size-4 text-emerald-600 dark:text-emerald-400" />
                                <span>Available Store Balance</span>
                            </div>
                            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                                ${stats.availableBalance.toFixed(2)}
                            </div>
                            <div className="text-[11px] text-muted-foreground mt-0.5">Ready for withdrawal</div>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                        <div>
                            <div className="text-xs text-muted-foreground font-semibold flex items-center gap-1.5">
                                <Clock className="size-4 text-amber-500" />
                                <span>Pending Approval</span>
                            </div>
                            <div className="text-2xl font-bold text-foreground mt-1">
                                ${stats.pendingPayouts.toFixed(2)}
                            </div>
                            <div className="text-[11px] text-muted-foreground mt-0.5">Under administrator review</div>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                        <div>
                            <div className="text-xs text-muted-foreground font-semibold flex items-center gap-1.5">
                                <CheckCircle2 className="size-4 text-primary" />
                                <span>Total Paid Out</span>
                            </div>
                            <div className="text-2xl font-bold text-foreground mt-1">
                                ${stats.totalWithdrawn.toFixed(2)}
                            </div>
                            <div className="text-[11px] text-muted-foreground mt-0.5">Lifetime transferred earnings</div>
                        </div>
                    </div>
                </div>

                {/* Payout History Table */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <div className="p-4 sm:p-5 border-b border-border/60 flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <FileText className="size-4 text-primary" />
                                <span>Payout Requests History ({payouts.length})</span>
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                Complete timeline of your withdrawal requests and settlements.
                            </p>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-start">
                            <thead className="bg-muted/40 border-b border-border/60 text-muted-foreground font-semibold uppercase text-[11px]">
                                <tr>
                                    <th className="py-3 px-4 text-start">Request #</th>
                                    <th className="py-3 px-4 text-start">Storefront</th>
                                    <th className="py-3 px-4 text-start">Date</th>
                                    <th className="py-3 px-4 text-start">Amount</th>
                                    <th className="py-3 px-4 text-start">Method & Account</th>
                                    <th className="py-3 px-4 text-center">Status</th>
                                    <th className="py-3 px-4 text-start">Admin Remarks / Ref</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {payouts.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-12 text-center text-muted-foreground">
                                            No payout requests submitted yet. Click "Request Payout" above once your store has completed sales.
                                        </td>
                                    </tr>
                                ) : (
                                    payouts.map((po) => {
                                        const storeName = po.store ? (typeof po.store.name === 'object' ? resolveBilingual(po.store.name) : po.store.name) : 'Store';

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
                                                    {new Date(po.created_at).toLocaleDateString()}
                                                </td>
                                                <td className="py-3.5 px-4 font-bold text-foreground text-sm">
                                                    ${Number(po.amount).toFixed(2)}
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <div className="space-y-0.5">
                                                        <span className="font-semibold text-foreground uppercase tracking-wider text-[10px]">
                                                            {po.payment_method.replace(/_/g, ' ')}
                                                        </span>
                                                        <div className="text-[11px] text-muted-foreground">
                                                            {po.payout_details?.account_name} ({po.payout_details?.account_number_or_iban})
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
                                                            Ref: {po.transaction_reference}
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
                            <span>Request Storefront Payout</span>
                        </DialogTitle>
                        <DialogDescription>
                            Withdraw available earnings from your store balance. Minimum request is $10.00.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                        {/* Store Selection if multiple */}
                        {stores.length > 1 && (
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-foreground">Select Storefront *</label>
                                <select
                                    value={formStoreId}
                                    onChange={(e) => setFormStoreId(Number(e.target.value))}
                                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs font-medium focus:ring-1 focus:ring-primary"
                                >
                                    {stores.map((st) => (
                                        <option key={st.id} value={st.id}>
                                            {typeof st.name === 'object' ? resolveBilingual(st.name) : st.name} (Balance: ${Number(st.balance).toFixed(2)})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {/* Amount */}
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-semibold text-foreground">Withdrawal Amount ($) *</label>
                                <button
                                    type="button"
                                    onClick={handleMaxAmount}
                                    className="text-[11px] text-primary hover:underline font-semibold"
                                >
                                    Use Max (${currentStoreBalance.toFixed(2)})
                                </button>
                            </div>
                            <Input
                                type="number"
                                step="0.01"
                                min="10"
                                max={currentStoreBalance}
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                placeholder="e.g. 250.00"
                                required
                            />
                        </div>

                        {/* Payment Method */}
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground">Payment Method *</label>
                            <select
                                value={paymentMethod}
                                onChange={(e) => setPaymentMethod(e.target.value as any)}
                                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs font-medium focus:ring-1 focus:ring-primary"
                            >
                                <option value="bank_transfer">Direct Bank Transfer / Wire (ACH/SWIFT)</option>
                                <option value="paypal">PayPal</option>
                                <option value="wise">Wise (TransferWise)</option>
                                <option value="crypto_usdt">Crypto USDT (TRC-20 / ERC-20)</option>
                            </select>
                        </div>

                        {/* Account Name */}
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground">
                                {paymentMethod === 'paypal' ? 'PayPal Full Name *' : 'Account Beneficiary Name *'}
                            </label>
                            <Input
                                type="text"
                                value={accountName}
                                onChange={(e) => setAccountName(e.target.value)}
                                placeholder="e.g. John Doe / Apex Labs LLC"
                                required
                            />
                        </div>

                        {/* Account Number / IBAN / PayPal Email */}
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground">
                                {paymentMethod === 'paypal'
                                    ? 'PayPal Email Address *'
                                    : (paymentMethod === 'crypto_usdt' ? 'USDT Wallet Address *' : 'IBAN or Account Number *')}
                            </label>
                            <Input
                                type="text"
                                value={accountNumber}
                                onChange={(e) => setAccountNumber(e.target.value)}
                                placeholder={paymentMethod === 'paypal' ? 'payouts@mybusiness.com' : 'IBAN / Account Number'}
                                required
                            />
                        </div>

                        {/* Bank Name / SWIFT (only if bank transfer or wise) */}
                        {(paymentMethod === 'bank_transfer' || paymentMethod === 'wise') && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-foreground">Bank Name</label>
                                    <Input
                                        type="text"
                                        value={bankName}
                                        onChange={(e) => setBankName(e.target.value)}
                                        placeholder="e.g. Chase / HSBC"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-foreground">SWIFT / BIC / Routing</label>
                                    <Input
                                        type="text"
                                        value={swift}
                                        onChange={(e) => setSwift(e.target.value)}
                                        placeholder="e.g. CHASUS33"
                                    />
                                </div>
                            </div>
                        )}

                        {/* Notes */}
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground">Additional Notes (Optional)</label>
                            <Textarea
                                rows={2}
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Any special transfer instructions for the financial team..."
                            />
                        </div>

                        <DialogFooter className="pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsModalOpen(false)}
                                disabled={isSubmitting}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={isSubmitting}
                                className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
                            >
                                {isSubmitting ? 'Submitting...' : 'Confirm & Submit Payout'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </PanelLayout>
    );
}
