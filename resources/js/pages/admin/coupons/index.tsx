import { useState } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useTableSort } from '@/hooks/use-table-sort';
import { SortableHeader } from '@/components/ui/sortable-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
    Ticket,
    Plus,
    Edit2,
    Trash2,
    CheckCircle2,
    XCircle,
    Copy,
    Check,
    Store as StoreIcon,
    Globe,
    Calendar,
    Sparkles,
    Percent,
    DollarSign,
    RefreshCw,
    Search,
} from 'lucide-react';

interface StoreItem {
    id: number;
    name: Record<string, string>;
    slug: string;
}

interface CouponItem {
    id: number;
    code: string;
    name: Record<string, string>;
    description?: Record<string, string> | null;
    discount_type: 'percentage' | 'fixed_amount';
    discount_value: string | number;
    max_discount_amount?: string | number | null;
    min_order_amount: string | number;
    usage_limit_total?: number | null;
    usage_limit_per_user: number;
    times_used: number;
    store_id?: number | null;
    start_date?: string | null;
    end_date?: string | null;
    is_active: boolean;
    store?: StoreItem | null;
    usages_count?: number;
    created_at?: string;
}

interface AdminCouponsProps {
    coupons: CouponItem[];
    stores: StoreItem[];
    stats: {
        total: number;
        active: number;
        totalRedemptions: number;
    };
}

export default function AdminCoupons({ coupons = [], stores = [], stats }: AdminCouponsProps) {
    const { t, resolveBilingual } = useLocale();

    // Filters
    const [filterTab, setFilterTab] = useState<'all' | 'active' | 'inactive'>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [copiedCode, setCopiedCode] = useState<string | null>(null);

    // Modal state
    const [modalOpen, setModalOpen] = useState(false);
    const [editingCoupon, setEditingCoupon] = useState<CouponItem | null>(null);

    const form = useForm({
        code: '',
        name_en: '',
        name_ar: '',
        description_en: '',
        description_ar: '',
        discount_type: 'percentage' as 'percentage' | 'fixed_amount',
        discount_value: '',
        max_discount_amount: '',
        min_order_amount: '0',
        usage_limit_total: '',
        usage_limit_per_user: '1',
        store_id: '',
        start_date: '',
        end_date: '',
        is_active: true,
    });

    const handleCopy = (code: string) => {
        navigator.clipboard.writeText(code);
        setCopiedCode(code);
        setTimeout(() => setCopiedCode(null), 2000);
    };

    const generateRandomCode = () => {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let res = '';
        for (let i = 0; i < 6; i++) {
            res += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        form.setData('code', `SAVE-${res}`);
    };

    const openCreateModal = () => {
        setEditingCoupon(null);
        form.reset();
        form.setData({
            code: '',
            name_en: '',
            name_ar: '',
            description_en: '',
            description_ar: '',
            discount_type: 'percentage',
            discount_value: '15',
            max_discount_amount: '',
            min_order_amount: '0',
            usage_limit_total: '',
            usage_limit_per_user: '1',
            store_id: '',
            start_date: new Date().toISOString().slice(0, 10),
            end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
            is_active: true,
        });
        setModalOpen(true);
    };

    const openEditModal = (coupon: CouponItem) => {
        setEditingCoupon(coupon);
        form.setData({
            code: coupon.code,
            name_en: coupon.name?.en || '',
            name_ar: coupon.name?.ar || '',
            description_en: coupon.description?.en || '',
            description_ar: coupon.description?.ar || '',
            discount_type: coupon.discount_type,
            discount_value: String(coupon.discount_value),
            max_discount_amount: coupon.max_discount_amount ? String(coupon.max_discount_amount) : '',
            min_order_amount: String(coupon.min_order_amount || 0),
            usage_limit_total: coupon.usage_limit_total ? String(coupon.usage_limit_total) : '',
            usage_limit_per_user: String(coupon.usage_limit_per_user || 1),
            store_id: coupon.store_id ? String(coupon.store_id) : '',
            start_date: coupon.start_date ? coupon.start_date.slice(0, 10) : '',
            end_date: coupon.end_date ? coupon.end_date.slice(0, 10) : '',
            is_active: coupon.is_active,
        });
        setModalOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingCoupon) {
            form.put(`/admin/coupons/${editingCoupon.id}`, {
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post('/admin/coupons', {
                onSuccess: () => {
                    setModalOpen(false);
                    form.reset();
                },
            });
        }
    };

    const toggleStatus = (coupon: CouponItem) => {
        router.patch(`/admin/coupons/${coupon.id}/toggle-status`, {}, {
            preserveScroll: true,
        });
    };

    const handleDelete = (coupon: CouponItem) => {
        if (confirm(t('coupon.confirm_delete'))) {
            router.delete(`/admin/coupons/${coupon.id}`, {
                preserveScroll: true,
            });
        }
    };

    // Filter list
    const filteredCoupons = coupons.filter((c) => {
        if (filterTab === 'active' && !c.is_active) return false;
        if (filterTab === 'inactive' && c.is_active) return false;

        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase().trim();
            const codeMatch = c.code.toLowerCase().includes(q);
            const nameEn = (c.name?.en || '').toLowerCase();
            const nameAr = (c.name?.ar || '').toLowerCase();
            return codeMatch || nameEn.includes(q) || nameAr.includes(q);
        }

        return true;
    });

    const { sortedItems, sortKey, sortDirection, handleSort } = useTableSort<CouponItem>(
        filteredCoupons,
        {
            defaultKey: 'created_at',
            defaultDirection: 'desc',
            selectors: {
                created_at: (c) => (c.created_at ? new Date(c.created_at).getTime() : c.id),
                discount_value: (c) => Number(c.discount_value),
                min_order_amount: (c) => Number(c.min_order_amount),
                times_used: (c) => c.times_used,
                is_active: (c) => (c.is_active ? 1 : 0),
            },
        }
    );

    return (
        <PanelLayout variant="admin" title={t('panel.coupons')}>
            <Head title={`${t('panel.coupons')} | Admin`} />

            {/* Top Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
                <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                    <div>
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Total Coupons
                        </span>
                        <div className="text-2xl font-black text-foreground mt-1">
                            {stats?.total ?? coupons.length}
                        </div>
                    </div>
                    <div className="size-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                        <Ticket className="size-5" />
                    </div>
                </div>

                <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                    <div>
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Active Coupons
                        </span>
                        <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                            {stats?.active ?? coupons.filter((c) => c.is_active).length}
                        </div>
                    </div>
                    <div className="size-11 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                        <CheckCircle2 className="size-5" />
                    </div>
                </div>

                <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-center justify-between">
                    <div>
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Total Redemptions
                        </span>
                        <div className="text-2xl font-black text-foreground mt-1">
                            {stats?.totalRedemptions ?? 0}
                        </div>
                    </div>
                    <div className="size-11 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
                        <Sparkles className="size-5" />
                    </div>
                </div>
            </div>

            {/* Action Bar & Filter Tabs */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div className="flex flex-wrap items-center gap-3">
                    {/* Filter Tabs */}
                    <div className="flex items-center bg-muted/60 p-1 rounded-xl border border-border/70 text-xs font-semibold">
                        <button
                            type="button"
                            onClick={() => setFilterTab('all')}
                            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                                filterTab === 'all'
                                    ? 'bg-card text-foreground shadow-xs font-bold'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            All ({coupons.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setFilterTab('active')}
                            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                                filterTab === 'active'
                                    ? 'bg-card text-emerald-600 shadow-xs font-bold'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            Active ({coupons.filter((c) => c.is_active).length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setFilterTab('inactive')}
                            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                                filterTab === 'inactive'
                                    ? 'bg-card text-muted-foreground shadow-xs font-bold'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            Paused / Expired ({coupons.filter((c) => !c.is_active).length})
                        </button>
                    </div>

                    {/* Search Input */}
                    <div className="relative w-48 sm:w-64">
                        <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                        <Input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search code or title..."
                            className="ps-8.5 h-9 text-xs rounded-xl"
                        />
                    </div>
                </div>

                <Button
                    onClick={openCreateModal}
                    className="font-bold text-xs h-9 rounded-xl gap-2 shadow-xs cursor-pointer"
                >
                    <Plus className="size-4" />
                    <span>{t('coupon.create')}</span>
                </Button>
            </div>

            {/* Coupons Table */}
            <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                    <table className="w-full text-start text-xs">
                        <thead className="bg-muted/50 border-b border-border/70 text-muted-foreground font-semibold uppercase tracking-wider">
                            <tr>
                                <SortableHeader
                                    sortKey="code"
                                    currentKey={sortKey}
                                    currentDirection={sortDirection}
                                    onSort={handleSort}
                                >
                                    {t('coupon.code')}
                                </SortableHeader>
                                <th className="py-3 px-4">Title / Name</th>
                                <SortableHeader
                                    sortKey="discount_value"
                                    currentKey={sortKey}
                                    currentDirection={sortDirection}
                                    onSort={handleSort}
                                >
                                    {t('coupon.discount_value')}
                                </SortableHeader>
                                <th className="py-3 px-4">{t('coupon.scope')}</th>
                                <SortableHeader
                                    sortKey="min_order_amount"
                                    currentKey={sortKey}
                                    currentDirection={sortDirection}
                                    onSort={handleSort}
                                >
                                    Min. Order
                                </SortableHeader>
                                <SortableHeader
                                    sortKey="times_used"
                                    currentKey={sortKey}
                                    currentDirection={sortDirection}
                                    onSort={handleSort}
                                >
                                    {t('coupon.times_used')}
                                </SortableHeader>
                                <th className="py-3 px-4">{t('coupon.dates')}</th>
                                <SortableHeader
                                    sortKey="is_active"
                                    currentKey={sortKey}
                                    currentDirection={sortDirection}
                                    onSort={handleSort}
                                >
                                    {t('coupon.status')}
                                </SortableHeader>
                                <th className="py-3 px-4 text-end">{t('action.actions')}</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-border/60">
                            {sortedItems.length === 0 ? (
                                <tr>
                                    <td colSpan={9} className="py-10 text-center text-muted-foreground">
                                        <Ticket className="size-8 text-muted-foreground/40 mx-auto mb-2" />
                                        <span>{t('coupon.no_coupons')}</span>
                                    </td>
                                </tr>
                            ) : (
                                sortedItems.map((c) => {
                                    const isExpired = c.end_date && new Date(c.end_date) < new Date();
                                    return (
                                        <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                                            {/* Code & Copy button */}
                                            <td className="py-3.5 px-4 font-mono font-bold text-foreground">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20 text-xs">
                                                        {c.code}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCopy(c.code)}
                                                        className="text-muted-foreground hover:text-foreground p-1 transition-colors"
                                                        title="Copy code"
                                                    >
                                                        {copiedCode === c.code ? (
                                                            <Check className="size-3 text-emerald-500" />
                                                        ) : (
                                                            <Copy className="size-3" />
                                                        )}
                                                    </button>
                                                </div>
                                            </td>

                                            {/* Bilingual Name */}
                                            <td className="py-3.5 px-4">
                                                <div className="font-semibold text-foreground">
                                                    {c.name?.en || 'Promo Coupon'}
                                                </div>
                                                <div className="text-[11px] text-muted-foreground font-arabic">
                                                    {c.name?.ar || 'كوبون خصم'}
                                                </div>
                                            </td>

                                            {/* Discount Value */}
                                            <td className="py-3.5 px-4 font-black text-foreground">
                                                {c.discount_type === 'percentage' ? (
                                                    <div className="flex items-center gap-1 text-primary">
                                                        <Percent className="size-3.5" />
                                                        <span>{Number(c.discount_value)}% OFF</span>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                                                        <DollarSign className="size-3.5" />
                                                        <span>${Number(c.discount_value).toFixed(2)} OFF</span>
                                                    </div>
                                                )}
                                                {c.max_discount_amount && (
                                                    <div className="text-[10px] text-muted-foreground font-normal">
                                                        Up to ${Number(c.max_discount_amount).toFixed(2)}
                                                    </div>
                                                )}
                                            </td>

                                            {/* Scope */}
                                            <td className="py-3.5 px-4">
                                                {c.store ? (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-muted text-foreground text-[11px] font-medium border border-border/60">
                                                        <StoreIcon className="size-3 text-primary" />
                                                        <span>{resolveBilingual(c.store.name, 'Store')}</span>
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[11px] font-bold">
                                                        <Globe className="size-3" />
                                                        <span>Platform-Wide</span>
                                                    </span>
                                                )}
                                            </td>

                                            {/* Min Order */}
                                            <td className="py-3.5 px-4 font-medium">
                                                {Number(c.min_order_amount) > 0 ? (
                                                    <span>${Number(c.min_order_amount).toFixed(2)}</span>
                                                ) : (
                                                    <span className="text-muted-foreground">No min.</span>
                                                )}
                                            </td>

                                            {/* Redemptions */}
                                            <td className="py-3.5 px-4 font-mono font-medium">
                                                <span>{c.times_used}</span>
                                                <span className="text-muted-foreground">
                                                    {' '}
                                                    / {c.usage_limit_total ?? '∞'}
                                                </span>
                                            </td>

                                            {/* Validity Dates */}
                                            <td className="py-3.5 px-4 text-[11px] text-muted-foreground">
                                                {c.end_date ? (
                                                    <div className="flex items-center gap-1">
                                                        <Calendar className="size-3" />
                                                        <span>{c.end_date.slice(0, 10)}</span>
                                                        {isExpired && (
                                                            <span className="text-red-500 font-bold ms-1">
                                                                (Expired)
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <span>No expiration</span>
                                                )}
                                            </td>

                                            {/* Active Status */}
                                            <td className="py-3.5 px-4">
                                                <button
                                                    type="button"
                                                    onClick={() => toggleStatus(c)}
                                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-all ${
                                                        c.is_active && !isExpired
                                                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20'
                                                            : 'bg-muted text-muted-foreground border border-border/80 hover:bg-muted/80'
                                                    }`}
                                                >
                                                    {c.is_active && !isExpired ? (
                                                        <>
                                                            <CheckCircle2 className="size-3" />
                                                            <span>{t('coupon.active')}</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <XCircle className="size-3" />
                                                            <span>{isExpired ? 'Expired' : t('coupon.paused')}</span>
                                                        </>
                                                    )}
                                                </button>
                                            </td>

                                            {/* Actions */}
                                            <td className="py-3.5 px-4 text-end">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() => openEditModal(c)}
                                                        className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground cursor-pointer"
                                                        title="Edit coupon"
                                                    >
                                                        <Edit2 className="size-3.5" />
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() => handleDelete(c)}
                                                        className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive cursor-pointer"
                                                        title="Delete coupon"
                                                    >
                                                        <Trash2 className="size-3.5" />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Create & Edit Modal Dialog */}
            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>
                            {editingCoupon ? t('coupon.edit') : t('coupon.create')}
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            Define promotional discount rules, store targeting, and redemption limits.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4 py-2">
                        {/* Row 1: Coupon Code with Generator */}
                        <div>
                            <Label htmlFor="code" className="text-xs font-bold mb-1 block">
                                {t('coupon.code')} *
                            </Label>
                            <div className="flex items-center gap-2">
                                <Input
                                    id="code"
                                    type="text"
                                    value={form.data.code}
                                    onChange={(e) => form.setData('code', e.target.value.toUpperCase())}
                                    placeholder="e.g. SUMMER20"
                                    className="font-mono font-bold uppercase text-xs h-10"
                                    required
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={generateRandomCode}
                                    className="text-xs font-semibold gap-1.5 h-10 shrink-0 cursor-pointer"
                                >
                                    <RefreshCw className="size-3.5" />
                                    <span>{t('coupon.generate_code')}</span>
                                </Button>
                            </div>
                            {form.errors.code && (
                                <p className="text-[11px] text-destructive mt-1">{form.errors.code}</p>
                            )}
                        </div>

                        {/* Row 2: Bilingual Names */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <Label htmlFor="name_en" className="text-xs font-bold mb-1 block">
                                    {t('field.title_en')} *
                                </Label>
                                <Input
                                    id="name_en"
                                    type="text"
                                    value={form.data.name_en}
                                    onChange={(e) => form.setData('name_en', e.target.value)}
                                    placeholder="Summer Super Sale 20% Off"
                                    className="text-xs h-9"
                                    required
                                />
                                {form.errors.name_en && (
                                    <p className="text-[11px] text-destructive mt-1">
                                        {form.errors.name_en}
                                    </p>
                                )}
                            </div>
                            <div>
                                <Label htmlFor="name_ar" className="text-xs font-bold mb-1 block">
                                    {t('field.title_ar')} *
                                </Label>
                                <Input
                                    id="name_ar"
                                    type="text"
                                    dir="rtl"
                                    value={form.data.name_ar}
                                    onChange={(e) => form.setData('name_ar', e.target.value)}
                                    placeholder="خصم الصيف الكبير 20%"
                                    className="text-xs h-9 font-arabic"
                                    required
                                />
                                {form.errors.name_ar && (
                                    <p className="text-[11px] text-destructive mt-1">
                                        {form.errors.name_ar}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Row 3: Discount Type & Value */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-muted/40 border border-border/60">
                            <div>
                                <Label className="text-xs font-bold mb-1 block">
                                    {t('coupon.discount_type')} *
                                </Label>
                                <select
                                    value={form.data.discount_type}
                                    onChange={(e) =>
                                        form.setData(
                                            'discount_type',
                                            e.target.value as 'percentage' | 'fixed_amount'
                                        )
                                    }
                                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                                >
                                    <option value="percentage">Percentage (%)</option>
                                    <option value="fixed_amount">Fixed Amount ($)</option>
                                </select>
                            </div>

                            <div>
                                <Label htmlFor="discount_value" className="text-xs font-bold mb-1 block">
                                    {t('coupon.discount_value')} *
                                </Label>
                                <Input
                                    id="discount_value"
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    value={form.data.discount_value}
                                    onChange={(e) => form.setData('discount_value', e.target.value)}
                                    placeholder={form.data.discount_type === 'percentage' ? '20' : '15.00'}
                                    className="text-xs h-9"
                                    required
                                />
                                {form.errors.discount_value && (
                                    <p className="text-[11px] text-destructive mt-1">
                                        {form.errors.discount_value}
                                    </p>
                                )}
                            </div>

                            <div>
                                <Label htmlFor="max_discount_amount" className="text-xs font-bold mb-1 block">
                                    Max Cap ($)
                                </Label>
                                <Input
                                    id="max_discount_amount"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    disabled={form.data.discount_type === 'fixed_amount'}
                                    value={form.data.max_discount_amount}
                                    onChange={(e) => form.setData('max_discount_amount', e.target.value)}
                                    placeholder="e.g. 50.00"
                                    className="text-xs h-9 disabled:opacity-50"
                                />
                            </div>
                        </div>

                        {/* Row 4: Minimum Order & Usage Limits */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                                <Label htmlFor="min_order_amount" className="text-xs font-bold mb-1 block">
                                    Min. Cart Subtotal ($)
                                </Label>
                                <Input
                                    id="min_order_amount"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={form.data.min_order_amount}
                                    onChange={(e) => form.setData('min_order_amount', e.target.value)}
                                    placeholder="0.00"
                                    className="text-xs h-9"
                                />
                            </div>

                            <div>
                                <Label htmlFor="usage_limit_total" className="text-xs font-bold mb-1 block">
                                    Total Limit
                                </Label>
                                <Input
                                    id="usage_limit_total"
                                    type="number"
                                    min="1"
                                    value={form.data.usage_limit_total}
                                    onChange={(e) => form.setData('usage_limit_total', e.target.value)}
                                    placeholder="Leave empty for unlimited"
                                    className="text-xs h-9"
                                />
                            </div>

                            <div>
                                <Label htmlFor="usage_limit_per_user" className="text-xs font-bold mb-1 block">
                                    Per-User Limit
                                </Label>
                                <Input
                                    id="usage_limit_per_user"
                                    type="number"
                                    min="1"
                                    value={form.data.usage_limit_per_user}
                                    onChange={(e) => form.setData('usage_limit_per_user', e.target.value)}
                                    placeholder="1"
                                    className="text-xs h-9"
                                    required
                                />
                            </div>
                        </div>

                        {/* Row 5: Store Scope */}
                        <div>
                            <Label htmlFor="store_id" className="text-xs font-bold mb-1 block">
                                {t('coupon.scope')}
                            </Label>
                            <select
                                id="store_id"
                                value={form.data.store_id}
                                onChange={(e) => form.setData('store_id', e.target.value)}
                                className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                            >
                                <option value="">{t('coupon.all_stores')}</option>
                                {stores.map((s) => (
                                    <option key={s.id} value={s.id}>
                                        Specific Store: {resolveBilingual(s.name, 'Store')}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Row 6: Validity Dates */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <Label htmlFor="start_date" className="text-xs font-bold mb-1 block">
                                    {t('coupon.start_date')}
                                </Label>
                                <Input
                                    id="start_date"
                                    type="date"
                                    value={form.data.start_date}
                                    onChange={(e) => form.setData('start_date', e.target.value)}
                                    className="text-xs h-9"
                                />
                            </div>

                            <div>
                                <Label htmlFor="end_date" className="text-xs font-bold mb-1 block">
                                    {t('coupon.end_date')}
                                </Label>
                                <Input
                                    id="end_date"
                                    type="date"
                                    value={form.data.end_date}
                                    onChange={(e) => form.setData('end_date', e.target.value)}
                                    className="text-xs h-9"
                                />
                            </div>
                        </div>

                        {/* Row 7: Bilingual Descriptions */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <Label htmlFor="desc_en" className="text-xs font-bold mb-1 block">
                                    {t('field.desc_en')}
                                </Label>
                                <Textarea
                                    id="desc_en"
                                    rows={2}
                                    value={form.data.description_en}
                                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => form.setData('description_en', e.target.value)}
                                    placeholder="Terms: valid on all orders over $100."
                                    className="text-xs"
                                />
                            </div>

                            <div>
                                <Label htmlFor="desc_ar" className="text-xs font-bold mb-1 block">
                                    {t('field.desc_ar')}
                                </Label>
                                <Textarea
                                    id="desc_ar"
                                    rows={2}
                                    dir="rtl"
                                    value={form.data.description_ar}
                                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => form.setData('description_ar', e.target.value)}
                                    placeholder="شروط الكوبون: متاح لجميع الطلبات فوق 100 دولار."
                                    className="text-xs font-arabic"
                                />
                            </div>
                        </div>

                        {/* Active checkbox */}
                        <div className="flex items-center gap-2 pt-2">
                            <input
                                id="is_active"
                                type="checkbox"
                                checked={form.data.is_active}
                                onChange={(e) => form.setData('is_active', e.target.checked)}
                                className="size-4 rounded text-primary border-border focus:ring-primary"
                            />
                            <Label htmlFor="is_active" className="text-xs font-bold cursor-pointer">
                                Active (immediately available for customer redemption)
                            </Label>
                        </div>

                        <DialogFooter className="gap-2 sm:gap-0 pt-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setModalOpen(false)}
                                className="text-xs font-semibold cursor-pointer"
                            >
                                {t('action.cancel')}
                            </Button>
                            <Button
                                type="submit"
                                disabled={form.processing}
                                className="text-xs font-bold cursor-pointer"
                            >
                                {form.processing ? 'Saving...' : t('action.save')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </PanelLayout>
    );
}
