import React, { useState } from 'react';
import { Head, useForm, router, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Crown,
    DollarSign,
    Users,
    TrendingUp,
    Plus,
    Check,
    ShieldCheck,
    Eye,
    ArrowRight,
    ArrowLeft,
} from 'lucide-react';
import { toast } from 'sonner';

interface TierItem {
    id: number;
    name: { en: string; ar: string } | string;
    slug: string;
    price_monthly: number | string;
    price_yearly: number | string;
    commission_rate: number | string;
    max_products: number | null;
    payout_frequency_days: number;
    has_verified_badge: boolean;
    has_priority_placement: boolean;
    has_advanced_analytics: boolean;
    stores_count?: number;
    is_active: boolean;
}

interface SubscriptionHistoryItem {
    id: number;
    amount_paid: number | string;
    billing_cycle: string;
    status: string;
    starts_at: string;
    ends_at: string;
    store?: {
        name: { en: string; ar: string } | string;
    } | null;
    tier?: {
        name: { en: string; ar: string } | string;
    } | null;
}

interface AdminTiersProps {
    tiers: TierItem[];
    recentSubscriptions: SubscriptionHistoryItem[];
    metrics: {
        total_tiers: number;
        active_subscribers: number;
        monthly_recurring_revenue: number | string;
    };
}

export default function AdminTiersIndex({ tiers, recentSubscriptions, metrics }: AdminTiersProps) {
    const { resolveBilingual, isRtl } = useLocale();
    const { format } = useCurrency();
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [togglingId, setTogglingId] = useState<number | null>(null);
    const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm<{
        name_en: string;
        name_ar: string;
        slug: string;
        price_monthly: number;
        price_yearly: number;
        commission_rate: number;
        max_products: number | null;
        payout_frequency_days: number;
        has_verified_badge: boolean;
        has_priority_placement: boolean;
        has_advanced_analytics: boolean;
        badge_color: string;
    }>({
        name_en: '',
        name_ar: '',
        slug: '',
        price_monthly: 49.00,
        price_yearly: 490.00,
        commission_rate: 8.00,
        max_products: 250,
        payout_frequency_days: 7,
        has_verified_badge: true,
        has_priority_placement: true,
        has_advanced_analytics: true,
        badge_color: 'blue',
    });

    const openCreateModal = () => {
        reset();
        clearErrors();
        setShowCreateModal(true);
    };

    const handleCreateTier = (e: React.FormEvent) => {
        e.preventDefault();
        post('/admin/tiers', {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    toast.success(isRtl ? 'تم إنشاء باقة اشتراك البائع بنجاح!' : 'Vendor subscription tier created!');
                    setShowCreateModal(false);
                    reset();
                }
            },
            onError: () => {
                toast.error(isRtl ? 'فشل إنشاء الباقة. يرجى التحقق من المدخلات.' : 'Failed to create tier. Please check inputs.');
            },
        });
    };

    const handleToggleStatus = (id: number) => {
        if (togglingId === id) return;
        setTogglingId(id);
        router.patch(`/admin/tiers/${id}/toggle-status`, {}, {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    toast.success(isRtl ? 'تم تحديث حالة الباقة بنجاح.' : 'Tier status updated.');
                }
            },
            onError: () => toast.error(isRtl ? 'فشل تحديث حالة الباقة.' : 'Failed to update tier status.'),
            onFinish: () => setTogglingId(null),
        });
    };

    return (
        <PanelLayout variant="admin" title={isRtl ? 'باقات اشتراكات وعضويات البائعين' : 'Vendor Subscription Tiers (Memberships)'}>
            <Head title={isRtl ? 'باقات البائعين - بوابة الإدارة' : 'Vendor Tiers - Admin Portal'} />

            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h1 className="text-2xl font-bold flex items-center gap-2">
                            <Crown className="w-6 h-6 text-amber-500" />
                            {isRtl ? 'باقات وعضويات البائعين' : 'Vendor Membership Tiers'}
                        </h1>
                        <p className="text-sm text-muted-foreground mt-1">
                            {isRtl
                                ? 'إدارة خطط اشتراكات البائعين، ونسب العمولة المخصصة، وشارات التحقق الموثقة.'
                                : 'Manage seller membership plans, custom commission percentages, and verified merchant badges.'}
                        </p>
                    </div>

                    <Button type="button" onClick={openCreateModal} className="flex items-center gap-2">
                        <Plus className="w-4 h-4" />
                        {isRtl ? 'إنشاء باقة جديدة' : 'Create New Tier'}
                    </Button>
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-4 bg-card border rounded-xl shadow-sm flex items-center gap-3">
                        <div className="p-3 bg-emerald-500/10 text-emerald-600 rounded-lg">
                            <DollarSign className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground font-medium">
                                {isRtl ? 'الإيراد الشهري المتكرر (MRR)' : 'Monthly Recurring Revenue (MRR)'}
                            </div>
                            <div className="text-xl font-bold text-emerald-600">
                                {format(metrics.monthly_recurring_revenue)}
                            </div>
                        </div>
                    </div>

                    <div className="p-4 bg-card border rounded-xl shadow-sm flex items-center gap-3">
                        <div className="p-3 bg-amber-500/10 text-amber-600 rounded-lg">
                            <Users className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground font-medium">
                                {isRtl ? 'المتاجر المشتركة' : 'Subscribed Stores'}
                            </div>
                            <div className="text-xl font-bold">{metrics.active_subscribers}</div>
                        </div>
                    </div>

                    <div className="p-4 bg-card border rounded-xl shadow-sm flex items-center gap-3">
                        <div className="p-3 bg-blue-500/10 text-blue-600 rounded-lg">
                            <Crown className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground font-medium">
                                {isRtl ? 'الباقات المُعدة' : 'Configured Tiers'}
                            </div>
                            <div className="text-xl font-bold">{metrics.total_tiers}</div>
                        </div>
                    </div>
                </div>

                {/* Tiers List */}
                <div className="bg-card border rounded-xl shadow-sm overflow-hidden">
                    <div className="p-4 border-b">
                        <h2 className="font-semibold text-base">
                            {isRtl ? 'خطط الاشتراك وقواعد العمولة' : 'Subscription Plans & Commission Rules'}
                        </h2>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-start">
                            <thead className="bg-muted/50 text-xs uppercase font-semibold text-muted-foreground">
                                <tr>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'اسم الخطة' : 'Plan Name'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'التسعير (شهري / سنوي)' : 'Pricing (Mo / Yr)'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'نسبة العمولة' : 'Commission Rate'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'دورة الصرف' : 'Payout Frequency'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'حد المنتجات' : 'Product Limit'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'شارة التوثيق' : 'Verified Badge'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'المتاجر النشطة' : 'Active Stores'}</th>
                                    <th className="py-3 px-4 text-end">{isRtl ? 'إجراءات' : 'Actions'}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {tiers.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="text-center py-8 text-muted-foreground">
                                            {isRtl ? 'لا توجد باقات حالياً.' : 'No tiers found.'}
                                        </td>
                                    </tr>
                                ) : (
                                    tiers.map((t) => (
                                        <tr key={t.id} className="hover:bg-muted/30 group/row">
                                            <td className="py-3 px-4 text-start">
                                                <Link
                                                    href={`/admin/tiers/${t.id}`}
                                                    className="font-bold text-foreground hover:text-primary transition-colors inline-flex items-center gap-1.5 group/link"
                                                    title={`View ${resolveBilingual(t.name)} details`}
                                                >
                                                    <span className="group-hover/link:underline underline-offset-2">{resolveBilingual(t.name)}</span>
                                                    <ArrowIcon className="w-3.5 h-3.5 opacity-0 group-hover/link:opacity-100 transition-opacity text-primary" />
                                                </Link>
                                                <div className="text-xs text-muted-foreground font-mono font-normal mt-0.5" dir="ltr">
                                                    {isRtl ? 'المعرف:' : 'slug:'} {t.slug}
                                                </div>
                                            </td>
                                            <td className="py-3 px-4 text-start">
                                                <div className="font-semibold">{format(t.price_monthly)}/{isRtl ? 'شهر' : 'mo'}</div>
                                                <div className="text-xs text-muted-foreground">{format(t.price_yearly)}/{isRtl ? 'سنة' : 'yr'}</div>
                                            </td>
                                            <td className="py-3 px-4 font-bold text-emerald-600 text-start">
                                                {t.commission_rate}%
                                            </td>
                                            <td className="py-3 px-4 text-xs text-start">
                                                {isRtl ? `كل ${t.payout_frequency_days} يوم` : `Every ${t.payout_frequency_days} Days`}
                                            </td>
                                            <td className="py-3 px-4 text-xs text-start">
                                                {t.max_products
                                                    ? `${t.max_products} ${isRtl ? 'منتج' : 'items'}`
                                                    : (isRtl ? 'غير محدود' : 'Unlimited')}
                                            </td>
                                            <td className="py-3 px-4 text-start">
                                                {t.has_verified_badge ? (
                                                    <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20 gap-1 text-[11px]">
                                                        <ShieldCheck className="w-3 h-3" /> {isRtl ? 'نعم' : 'Yes'}
                                                    </Badge>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground">{isRtl ? 'لا' : 'No'}</span>
                                                )}
                                            </td>
                                            <td className="py-3 px-4 font-semibold text-primary text-start">
                                                <Link
                                                    href={`/admin/tiers/${t.id}`}
                                                    className="hover:underline inline-flex items-center gap-1"
                                                    title={isRtl ? 'عرض المتاجر المشتركة' : 'View subscribed stores'}
                                                >
                                                    <span>{t.stores_count || 0} {isRtl ? 'متجر' : 'stores'}</span>
                                                </Link>
                                            </td>
                                            <td className="py-3 px-4 text-end">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <Button
                                                        asChild
                                                        size="sm"
                                                        variant="ghost"
                                                        className="h-7 text-xs flex items-center gap-1 hover:text-primary"
                                                        title={isRtl ? 'عرض تفاصيل الباقة والمتاجر المشتركة' : 'View Plan Details & Subscribed Vendors'}
                                                    >
                                                        <Link href={`/admin/tiers/${t.id}`}>
                                                            <Eye className="w-3.5 h-3.5" />
                                                            {isRtl ? 'تفاصيل' : 'Details'}
                                                        </Link>
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="outline"
                                                        disabled={togglingId === t.id}
                                                        className="h-8 text-xs"
                                                        onClick={() => handleToggleStatus(t.id)}
                                                    >
                                                        {t.is_active ? (isRtl ? 'نشط' : 'Active') : (isRtl ? 'معطل' : 'Disabled')}
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Create Modal */}
                <Dialog open={showCreateModal} onOpenChange={(open) => { if (!open && !processing) setShowCreateModal(false); }}>
                    <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2 text-lg font-bold">
                                <Crown className="w-5 h-5 text-amber-500" />
                                <span>{isRtl ? 'إضافة باقة عضوية جديدة' : 'Add New Membership Tier'}</span>
                            </DialogTitle>
                        </DialogHeader>

                            <form onSubmit={handleCreateTier} className="space-y-4 text-sm">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <Label>{isRtl ? 'الاسم بالإنجليزية' : 'Name (English)'}</Label>
                                        <Input
                                            className="mt-1"
                                            placeholder="e.g. VIP Merchant"
                                            value={data.name_en}
                                            onChange={(e) => setData('name_en', e.target.value)}
                                            required
                                        />
                                        {errors.name_en && <p className="text-red-500 text-xs mt-1">{errors.name_en}</p>}
                                    </div>
                                    <div>
                                        <Label>{isRtl ? 'الاسم بالعربية' : 'Name (Arabic)'}</Label>
                                        <Input
                                            dir="rtl"
                                            className="mt-1"
                                            placeholder="مثال: تاجر مميز"
                                            value={data.name_ar}
                                            onChange={(e) => setData('name_ar', e.target.value)}
                                            required
                                        />
                                        {errors.name_ar && <p className="text-red-500 text-xs mt-1">{errors.name_ar}</p>}
                                    </div>
                                </div>

                                <div>
                                    <Label>{isRtl ? 'المعرّف المختصر (Slug)' : 'Slug Identifier'}</Label>
                                    <Input
                                        dir="ltr"
                                        className="mt-1 font-mono text-xs"
                                        placeholder="e.g. vip-merchant"
                                        value={data.slug}
                                        onChange={(e) => setData('slug', e.target.value)}
                                        required
                                    />
                                    {errors.slug && <p className="text-red-500 text-xs mt-1">{errors.slug}</p>}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <div>
                                        <Label>{isRtl ? 'شهري (USD $)' : 'Monthly (USD $)'}</Label>
                                        <Input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            className="mt-1"
                                            value={data.price_monthly}
                                            onChange={(e) => setData('price_monthly', e.target.value === '' ? 0 : Number(e.target.value))}
                                            required
                                        />
                                        {errors.price_monthly && <p className="text-red-500 text-xs mt-1">{errors.price_monthly}</p>}
                                    </div>
                                    <div>
                                        <Label>{isRtl ? 'سنوي (USD $)' : 'Yearly (USD $)'}</Label>
                                        <Input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            className="mt-1"
                                            value={data.price_yearly}
                                            onChange={(e) => setData('price_yearly', e.target.value === '' ? 0 : Number(e.target.value))}
                                            required
                                        />
                                        {errors.price_yearly && <p className="text-red-500 text-xs mt-1">{errors.price_yearly}</p>}
                                    </div>
                                    <div>
                                        <Label>{isRtl ? 'نسبة العمولة %' : 'Commission %'}</Label>
                                        <Input
                                            type="number"
                                            min="0"
                                            max="100"
                                            step="0.5"
                                            className="mt-1"
                                            value={data.commission_rate}
                                            onChange={(e) => setData('commission_rate', e.target.value === '' ? 0 : Number(e.target.value))}
                                            required
                                        />
                                        {errors.commission_rate && <p className="text-red-500 text-xs mt-1">{errors.commission_rate}</p>}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <Label>{isRtl ? 'دورة الصرف (بالأيام)' : 'Payout Interval (Days)'}</Label>
                                        <Input
                                            type="number"
                                            min="1"
                                            className="mt-1"
                                            value={data.payout_frequency_days}
                                            onChange={(e) => setData('payout_frequency_days', e.target.value === '' ? 1 : Number(e.target.value))}
                                            required
                                        />
                                        {errors.payout_frequency_days && <p className="text-red-500 text-xs mt-1">{errors.payout_frequency_days}</p>}
                                    </div>
                                    <div>
                                        <Label>{isRtl ? 'حد المنتجات المعروضة' : 'Product Listing Limit'}</Label>
                                        <Input
                                            type="number"
                                            min="1"
                                            className="mt-1"
                                            placeholder={isRtl ? 'فارغ = غير محدود' : 'Empty = Unlimited'}
                                            value={data.max_products ?? ''}
                                            onChange={(e) => setData('max_products', e.target.value ? Number(e.target.value) : null)}
                                        />
                                        {errors.max_products && <p className="text-red-500 text-xs mt-1">{errors.max_products}</p>}
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-4 pt-2">
                                    <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={data.has_verified_badge}
                                            onChange={(e) => setData('has_verified_badge', e.target.checked)}
                                        />
                                        {isRtl ? 'منح شارة التحقق الموثقة' : 'Grant Verified Badge'}
                                    </label>
                                    <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={data.has_priority_placement}
                                            onChange={(e) => setData('has_priority_placement', e.target.checked)}
                                        />
                                        {isRtl ? 'أولوية في نتائج البحث' : 'Priority Search Ranking'}
                                    </label>
                                </div>

                                <DialogFooter className="pt-2 gap-2">
                                    <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)} disabled={processing}>
                                        {isRtl ? 'إلغاء' : 'Cancel'}
                                    </Button>
                                    <Button type="submit" disabled={processing}>
                                        {processing
                                            ? (isRtl ? 'جاري الإنشاء...' : 'Creating...')
                                            : (isRtl ? 'إنشاء الخطة' : 'Create Tier')}
                                    </Button>
                                </DialogFooter>
                            </form>
                    </DialogContent>
                </Dialog>
            </div>
        </PanelLayout>
    );
}
