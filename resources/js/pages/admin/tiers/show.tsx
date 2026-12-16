import React, { useEffect, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { translatePaymentMethod, translateStatus } from '@/lib/labels';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
    Crown,
    ArrowLeft,
    ArrowRight,
    Users,
    DollarSign,
    Percent,
    Calendar,
    Clock,
    ShieldCheck,
    Zap,
    BarChart3,
    Check,
    X,
    Pencil,
    Store as StoreIcon,
    Search,
    ExternalLink,
    Mail,
    Phone,
    Package,
    AlertCircle,
    Receipt,
    Layers,
    CheckCircle2,
    CalendarDays,
} from 'lucide-react';
import { toast } from 'sonner';

interface StoreItem {
    id: number;
    name: { en: string; ar: string } | string;
    slug: string;
    logo?: string | null;
    status: string;
    is_verified?: boolean;
    tier_subscribed_at?: string | null;
    tier_expires_at?: string | null;
    commission_rate?: number | string;
    products_count?: number;
    user?: {
        id: number;
        name: string;
        email: string;
        phone?: string | null;
        avatar?: string | null;
    } | null;
}

interface SubscriptionItem {
    id: number;
    store_id: number;
    vendor_tier_id: number;
    amount_paid: number | string;
    billing_cycle: string;
    payment_method: string;
    status: string;
    starts_at?: string | null;
    ends_at?: string | null;
    created_at: string;
    store?: {
        id: number;
        name: { en: string; ar: string } | string;
        slug: string;
        logo?: string | null;
        user?: {
            id: number;
            name: string;
            email: string;
        } | null;
    } | null;
}

interface TierDetail {
    id: number;
    name: { en: string; ar: string } | string;
    slug: string;
    description?: { en?: string; ar?: string } | string | null;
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
    is_active: boolean;
    created_at: string;
    updated_at: string;
    stores_count?: number;
}

interface AdminTierShowProps {
    tier: TierDetail;
    stores: StoreItem[];
    subscriptions: SubscriptionItem[];
    stats: {
        total_stores: number;
        active_stores: number;
        total_revenue: number;
        active_mrr: number;
    };
}

export default function AdminTierShow({ tier, stores = [], subscriptions = [], stats }: AdminTierShowProps) {
    const { resolveBilingual, isRtl } = useLocale();
    const { format } = useCurrency();
    const BackIcon = isRtl ? ArrowRight : ArrowLeft;

    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isToggling, setIsToggling] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'expired' | 'approved' | 'pending'>('all');
    const [activeTab, setActiveTab] = useState<'stores' | 'subscriptions'>('stores');

    // Extract names and descriptions for edit form
    const nameEn = typeof tier.name === 'object' && tier.name ? tier.name.en : String(tier.name || '');
    const nameAr = typeof tier.name === 'object' && tier.name ? tier.name.ar : String(tier.name || '');

    const descEn = typeof tier.description === 'object' && tier.description ? tier.description.en || '' : '';
    const descAr = typeof tier.description === 'object' && tier.description ? tier.description.ar || '' : '';

    const editForm = useForm({
        name_en: nameEn,
        name_ar: nameAr,
        description_en: descEn,
        description_ar: descAr,
        price_monthly: Number(tier.price_monthly),
        price_yearly: Number(tier.price_yearly),
        commission_rate: Number(tier.commission_rate),
        max_products: tier.max_products !== null ? Number(tier.max_products) : null,
        payout_frequency_days: Number(tier.payout_frequency_days),
        has_verified_badge: Boolean(tier.has_verified_badge),
        has_priority_placement: Boolean(tier.has_priority_placement),
        has_advanced_analytics: Boolean(tier.has_advanced_analytics),
        badge_color: tier.badge_color || 'blue',
        is_active: Boolean(tier.is_active),
    });

    useEffect(() => {
        editForm.setData({
            name_en: nameEn,
            name_ar: nameAr,
            description_en: descEn,
            description_ar: descAr,
            price_monthly: Number(tier.price_monthly),
            price_yearly: Number(tier.price_yearly),
            commission_rate: Number(tier.commission_rate),
            max_products: tier.max_products !== null ? Number(tier.max_products) : null,
            payout_frequency_days: Number(tier.payout_frequency_days),
            has_verified_badge: Boolean(tier.has_verified_badge),
            has_priority_placement: Boolean(tier.has_priority_placement),
            has_advanced_analytics: Boolean(tier.has_advanced_analytics),
            badge_color: tier.badge_color || 'blue',
            is_active: Boolean(tier.is_active),
        });
    }, [tier]);

    const handleUpdateTier = (e: React.FormEvent) => {
        e.preventDefault();
        editForm.put(`/admin/tiers/${tier.id}`, {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    toast.success(isRtl ? 'تم تحديث باقة اشتراك البائع بنجاح!' : 'Vendor subscription plan updated successfully!');
                    setIsEditModalOpen(false);
                }
            },
            onError: () => {
                toast.error(isRtl ? 'فشل تحديث الخطة. يرجى مراجعة الأخطاء.' : 'Failed to update plan. Please review errors.');
            },
        });
    };

    const handleToggleStatus = () => {
        if (isToggling) return;
        const wasActive = tier.is_active;
        setIsToggling(true);
        router.patch(`/admin/tiers/${tier.id}/toggle-status`, {}, {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    toast.success(
                        wasActive
                            ? (isRtl ? 'تم إلغاء تفعيل الخطة.' : 'Plan has been deactivated.')
                            : (isRtl ? 'تم تفعيل الخطة بنجاح.' : 'Plan has been activated.')
                    );
                }
            },
            onError: () => toast.error(isRtl ? 'فشل تحديث حالة الخطة.' : 'Failed to toggle plan status.'),
            onFinish: () => setIsToggling(false),
        });
    };

    // Filter subscribed stores
    const filteredStores = stores.filter((s) => {
        const storeName = resolveBilingual(s.name).toLowerCase();
        const vendorName = (s.user?.name || '').toLowerCase();
        const vendorEmail = (s.user?.email || '').toLowerCase();
        const q = searchQuery.toLowerCase().trim();

        const matchesSearch = !q || storeName.includes(q) || vendorName.includes(q) || vendorEmail.includes(q) || s.slug.includes(q);

        if (!matchesSearch) return false;

        const isExpired = s.tier_expires_at ? new Date(s.tier_expires_at).getTime() < Date.now() : false;

        if (statusFilter === 'active') {
            return !isExpired;
        }
        if (statusFilter === 'expired') {
            return isExpired;
        }
        if (statusFilter === 'approved') {
            return s.status === 'approved';
        }
        if (statusFilter === 'pending') {
            return s.status === 'pending';
        }

        return true;
    });

    const yearlySavings = tier.price_monthly && tier.price_yearly
        ? Math.max(0, Math.round((1 - (Number(tier.price_yearly) / (Number(tier.price_monthly) * 12))) * 100))
        : 0;

    const planTitle = resolveBilingual(tier.name);

    return (
        <PanelLayout variant="admin" title={`${isRtl ? 'تفاصيل الخطة: ' : 'Plan Details: '} ${planTitle}`}>
            <Head title={`${isRtl ? 'تفاصيل الباقة - ' : 'Tier Details - '} ${planTitle}`} />

            <div className="space-y-6 max-w-7xl mx-auto pb-12">
                {/* Back button and breadcrumb */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Link
                            href="/admin/tiers"
                            className="inline-flex items-center gap-1.5 font-medium hover:text-foreground transition-colors"
                        >
                            <BackIcon className="w-4 h-4" />
                            <span>{isRtl ? 'باقات اشتراكات البائعين' : 'Vendor Subscription Tiers'}</span>
                        </Link>
                        <span>/</span>
                        <span className="text-foreground font-semibold truncate max-w-xs">{planTitle}</span>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setIsEditModalOpen(true)}
                            className="flex items-center gap-1.5"
                        >
                            <Pencil className="w-3.5 h-3.5" />
                            {isRtl ? 'تعديل الخطة' : 'Edit Plan'}
                        </Button>

                        <Button
                            variant={tier.is_active ? 'outline' : 'default'}
                            size="sm"
                            onClick={handleToggleStatus}
                            className={tier.is_active ? 'text-amber-600 hover:text-amber-700' : 'bg-emerald-600 hover:bg-emerald-700 text-white'}
                        >
                            {tier.is_active ? (isRtl ? 'تعطيل الخطة' : 'Disable Plan') : (isRtl ? 'تفعيل الخطة' : 'Activate Plan')}
                        </Button>
                    </div>
                </div>

                {/* Main Plan Header Banner */}
                <div className="bg-card border rounded-2xl p-6 shadow-sm relative overflow-hidden">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                        <div className="flex items-start gap-4">
                            <div className={`p-4 rounded-2xl flex items-center justify-center shrink-0 shadow-inner ${
                                tier.badge_color === 'amber'
                                    ? 'bg-amber-500/15 text-amber-600 border border-amber-500/30'
                                    : tier.badge_color === 'emerald'
                                    ? 'bg-emerald-500/15 text-emerald-600 border border-emerald-500/30'
                                    : tier.badge_color === 'purple'
                                    ? 'bg-purple-500/15 text-purple-600 border border-purple-500/30'
                                    : 'bg-blue-500/15 text-blue-600 border border-blue-500/30'
                            }`}>
                                <Crown className="w-8 h-8" />
                            </div>

                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h1 className="text-2xl font-bold tracking-tight text-foreground">
                                        {planTitle}
                                    </h1>

                                    {typeof tier.name === 'object' && tier.name?.ar && tier.name?.en && (
                                        <Badge variant="outline" className="text-xs font-normal">
                                            {isRtl ? tier.name.en : tier.name.ar}
                                        </Badge>
                                    )}

                                    {tier.is_active ? (
                                        <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-xs">
                                            {isRtl ? 'خطة نشطة' : 'Active Tier'}
                                        </Badge>
                                    ) : (
                                        <Badge variant="outline" className="text-muted-foreground text-xs">
                                            {isRtl ? 'معطلة' : 'Disabled'}
                                        </Badge>
                                    )}

                                    {tier.has_verified_badge && (
                                        <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20 gap-1 text-xs">
                                            <ShieldCheck className="w-3 h-3" />
                                            {isRtl ? 'ميزة تاجر موثق' : 'Verified Merchant Perk'}
                                        </Badge>
                                    )}
                                </div>

                                <p className="text-sm text-muted-foreground">
                                    {isRtl ? 'المعرّف الفريد: ' : 'Unique identifier: '}
                                    <span className="font-mono text-foreground font-medium">{tier.slug}</span>
                                    <span className="mx-2">•</span>
                                    {isRtl ? 'تاريخ الإنشاء: ' : 'Created on: '}
                                    {new Date(tier.created_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')}
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap md:flex-col md:items-end justify-between md:justify-center border-t md:border-t-0 pt-4 md:pt-0 gap-1 text-start sm:text-end">
                            <div>
                                <span className="text-3xl font-extrabold text-foreground">
                                    {format(tier.price_monthly)}
                                </span>
                                <span className="text-sm text-muted-foreground font-medium"> / {isRtl ? 'شهرياً' : 'month'}</span>
                            </div>
                            <div className="text-xs text-muted-foreground">
                                {isRtl ? `أو ${format(tier.price_yearly)} سنوياً` : `or ${format(tier.price_yearly)} billed yearly`}
                                {yearlySavings > 0 && (
                                    <span className="text-emerald-600 font-semibold ms-1">
                                        ({isRtl ? `وفر ${yearlySavings}%` : `Save ${yearlySavings}%`})
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Metric KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-4 bg-card border rounded-xl shadow-xs flex items-center gap-3.5">
                        <div className="p-3 bg-blue-500/10 text-blue-600 rounded-xl">
                            <Users className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground font-medium">
                                {isRtl ? 'البائعون المشتركون' : 'Subscribed Vendors'}
                            </div>
                            <div className="text-2xl font-bold text-foreground">
                                {stats.total_stores} <span className="text-xs font-normal text-muted-foreground">{isRtl ? 'متجر' : 'stores'}</span>
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                                {isRtl ? `${stats.active_stores} نشط حالياً` : `${stats.active_stores} currently active`}
                            </div>
                        </div>
                    </div>

                    <div className="p-4 bg-card border rounded-xl shadow-xs flex items-center gap-3.5">
                        <div className="p-3 bg-emerald-500/10 text-emerald-600 rounded-xl">
                            <DollarSign className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground font-medium">
                                {isRtl ? 'الإيراد الشهري المتكرر' : 'Monthly Recurring Revenue'}
                            </div>
                            <div className="text-2xl font-bold text-emerald-600">
                                {format(stats.active_mrr)}
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                                {isRtl ? `إجمالي المحصل: ${format(stats.total_revenue)}` : `Total collected: ${format(stats.total_revenue)}`}
                            </div>
                        </div>
                    </div>

                    <div className="p-4 bg-card border rounded-xl shadow-xs flex items-center gap-3.5">
                        <div className="p-3 bg-amber-500/10 text-amber-600 rounded-xl">
                            <Percent className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground font-medium">
                                {isRtl ? 'عمولة المنصة' : 'Platform Commission'}
                            </div>
                            <div className="text-2xl font-bold text-amber-600">
                                {Number(tier.commission_rate).toFixed(1)}%
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                                {isRtl ? 'تجاوز النسبة الافتراضية للمتجر' : 'Base marketplace rate override'}
                            </div>
                        </div>
                    </div>

                    <div className="p-4 bg-card border rounded-xl shadow-xs flex items-center gap-3.5">
                        <div className="p-3 bg-indigo-500/10 text-indigo-600 rounded-xl">
                            <Calendar className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground font-medium">
                                {isRtl ? 'دورة الصرف' : 'Payout Frequency'}
                            </div>
                            <div className="text-2xl font-bold text-foreground">
                                {tier.payout_frequency_days} <span className="text-xs font-normal text-muted-foreground">{isRtl ? 'أيام' : 'days'}</span>
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                                {tier.max_products
                                    ? (isRtl ? `حد أقصى ${tier.max_products} منتج` : `${tier.max_products} products limit`)
                                    : (isRtl ? 'كتالوج غير محدود' : 'Unlimited catalog limit')}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Plan Specifications & Entitlements Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left: Detailed Configuration */}
                    <div className="lg:col-span-2 bg-card border rounded-2xl p-6 shadow-xs space-y-6">
                        <div className="flex items-center justify-between border-b pb-4">
                            <div>
                                <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
                                    <Layers className="w-4 h-4 text-primary" />
                                    {isRtl ? 'مواصفات ومزايا الخطة' : 'Plan Specifications & Benefits'}
                                </h2>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    {isRtl
                                        ? 'القواعد التشغيلية، حدود المنتجات المعروضة، والامتيازات الحصرية للبائعين في هذه الخطة.'
                                        : 'Operational rules, listing allowances, and exclusive merchant perks configured for this tier.'}
                                </p>
                            </div>
                            <Badge variant="outline" className="font-mono text-xs">
                                ID #{tier.id}
                            </Badge>
                        </div>

                        {/* Description */}
                        <div>
                            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                                {isRtl ? 'وصف الخطة' : 'Plan Description'}
                            </h3>
                            <div className="bg-muted/30 border rounded-xl p-4 text-sm space-y-2">
                                {descEn || descAr ? (
                                    <>
                                        {descEn && <p className="text-foreground">{descEn}</p>}
                                        {descAr && <p className="text-foreground/80 font-arabic text-start">{descAr}</p>}
                                    </>
                                ) : (
                                    <p className="text-muted-foreground italic text-xs">
                                        {isRtl ? 'لم يتم تكوين وصف مخصص لخطة الاشتراك هذه.' : 'No custom description has been configured for this membership plan.'}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Rules table / items */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="p-4 bg-muted/20 border rounded-xl space-y-1">
                                <span className="text-xs text-muted-foreground font-medium">{isRtl ? 'نسبة العمولة' : 'Commission Rate'}</span>
                                <div className="text-lg font-bold text-emerald-600">
                                    {Number(tier.commission_rate).toFixed(2)}% {isRtl ? 'لكل عملية' : 'per transaction'}
                                </div>
                                <p className="text-[11px] text-muted-foreground">
                                    {isRtl ? 'يتم تطبيق هذه النسبة طوال فترة الاشتراك النشط للمتجر.' : 'Standard store commission is superseded while vendor has an active subscription.'}
                                </p>
                            </div>

                            <div className="p-4 bg-muted/20 border rounded-xl space-y-1">
                                <span className="text-xs text-muted-foreground font-medium">{isRtl ? 'حد المنتجات المعروضة' : 'Product Listing Limit'}</span>
                                <div className="text-lg font-bold text-foreground">
                                    {tier.max_products ? `${tier.max_products} ${isRtl ? 'منتج كحد أقصى' : 'Products Maximum'}` : (isRtl ? 'كتالوج غير محدود' : 'Unlimited Catalog')}
                                </div>
                                <p className="text-[11px] text-muted-foreground">
                                    {tier.max_products
                                        ? (isRtl ? 'لا يمكن للبائع نشر منتجات نشطة أكثر من هذا الحد.' : 'Vendor cannot publish more active products than this quota.')
                                        : (isRtl ? 'لا يوجد حد أقصى لحجم كتالوج المنتجات.' : 'No boundary on product catalog size.')}
                                </p>
                            </div>

                            <div className="p-4 bg-muted/20 border rounded-xl space-y-1">
                                <span className="text-xs text-muted-foreground font-medium">{isRtl ? 'دورة الصرف والتحويل' : 'Disbursement Cycle'}</span>
                                <div className="text-lg font-bold text-foreground">
                                    {isRtl ? `كل ${tier.payout_frequency_days} يوم` : `Every ${tier.payout_frequency_days} Days`}
                                </div>
                                <p className="text-[11px] text-muted-foreground">
                                    {isRtl ? 'يتم إطلاق وصرف رصيد أرباح البائع في هذه الدورة المنتظمة.' : 'Vendor payout balance is released on this regular interval.'}
                                </p>
                            </div>

                            <div className="p-4 bg-muted/20 border rounded-xl space-y-1">
                                <span className="text-xs text-muted-foreground font-medium">{isRtl ? 'سمة شارة التوثيق' : 'Badge Visual Theme'}</span>
                                <div className="text-lg font-bold capitalize flex items-center gap-2">
                                    <span className={`size-3 rounded-full ${
                                        tier.badge_color === 'amber' ? 'bg-amber-500' :
                                        tier.badge_color === 'emerald' ? 'bg-emerald-500' :
                                        tier.badge_color === 'purple' ? 'bg-purple-500' :
                                        'bg-blue-500'
                                    }`} />
                                    <span>{tier.badge_color || 'Blue'} {isRtl ? 'السمة' : 'Theme'}</span>
                                </div>
                                <p className="text-[11px] text-muted-foreground">
                                    {isRtl ? 'اللون المميز المطبق على شارات التجار عبر صفحات المتجر.' : 'Accent color applied to merchant badges across the storefront.'}
                                </p>
                            </div>
                        </div>

                        {/* Feature Privileges */}
                        <div>
                            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                                {isRtl ? 'ميزات وامتيازات المنصة' : 'Platform Privileges & Features'}
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div className={`p-3.5 rounded-xl border flex items-center gap-3 ${
                                    tier.has_verified_badge
                                        ? 'bg-blue-500/5 border-blue-500/20 text-foreground'
                                        : 'bg-muted/20 border-border text-muted-foreground opacity-60'
                                }`}>
                                    <div className={`p-2 rounded-lg ${tier.has_verified_badge ? 'bg-blue-500/10 text-blue-600' : 'bg-muted text-muted-foreground'}`}>
                                        <ShieldCheck className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <div className="text-xs font-bold">{isRtl ? 'شارة التوثيق' : 'Verified Badge'}</div>
                                        <div className="text-[11px] text-muted-foreground">
                                            {tier.has_verified_badge ? (isRtl ? 'ممنوحة للمتجر' : 'Granted to store') : (isRtl ? 'غير مشمولة' : 'Not included')}
                                        </div>
                                    </div>
                                </div>

                                <div className={`p-3.5 rounded-xl border flex items-center gap-3 ${
                                    tier.has_priority_placement
                                        ? 'bg-amber-500/5 border-amber-500/20 text-foreground'
                                        : 'bg-muted/20 border-border text-muted-foreground opacity-60'
                                }`}>
                                    <div className={`p-2 rounded-lg ${tier.has_priority_placement ? 'bg-amber-500/10 text-amber-600' : 'bg-muted text-muted-foreground'}`}>
                                        <Zap className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <div className="text-xs font-bold">{isRtl ? 'الأولوية في العرض' : 'Priority Placement'}</div>
                                        <div className="text-[11px] text-muted-foreground">
                                            {tier.has_priority_placement ? (isRtl ? 'ترتيب أعلى في البحث' : 'Higher search rank') : (isRtl ? 'غير مشمولة' : 'Not included')}
                                        </div>
                                    </div>
                                </div>

                                <div className={`p-3.5 rounded-xl border flex items-center gap-3 ${
                                    tier.has_advanced_analytics
                                        ? 'bg-emerald-500/5 border-emerald-500/20 text-foreground'
                                        : 'bg-muted/20 border-border text-muted-foreground opacity-60'
                                }`}>
                                    <div className={`p-2 rounded-lg ${tier.has_advanced_analytics ? 'bg-emerald-500/10 text-emerald-600' : 'bg-muted text-muted-foreground'}`}>
                                        <BarChart3 className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <div className="text-xs font-bold">{isRtl ? 'تحليلات متقدمة' : 'Advanced Analytics'}</div>
                                        <div className="text-[11px] text-muted-foreground">
                                            {tier.has_advanced_analytics ? (isRtl ? 'وصول كامل للتقارير' : 'Full portal access') : (isRtl ? 'غير مشمولة' : 'Not included')}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right: Quick Plan Summary & Audit Info */}
                    <div className="bg-card border rounded-2xl p-6 shadow-xs space-y-6">
                        <div className="border-b pb-4">
                            <h2 className="text-base font-semibold text-foreground">
                                {isRtl ? 'حالة وبيانات الخطة' : 'Tier Status & Audit'}
                            </h2>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                {isRtl ? 'دورة الحياة وبيانات الاشتراك الإدارية.' : 'Lifecycle and subscription metadata.'}
                            </p>
                        </div>

                        <div className="space-y-4 text-xs">
                            <div className="flex justify-between items-center py-1.5 border-b">
                                <span className="text-muted-foreground">{isRtl ? 'حالة توفر الخطة:' : 'Plan Availability:'}</span>
                                {tier.is_active ? (
                                    <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                                        {isRtl ? 'متاحة للبائعين' : 'Open for Vendors'}
                                    </Badge>
                                ) : (
                                    <Badge variant="outline" className="text-muted-foreground">
                                        {isRtl ? 'مخفية / معطلة' : 'Hidden / Disabled'}
                                    </Badge>
                                )}
                            </div>

                            <div className="flex justify-between items-center py-1.5 border-b">
                                <span className="text-muted-foreground">{isRtl ? 'الرسوم الشهرية:' : 'Monthly Fee:'}</span>
                                <span className="font-semibold text-foreground font-mono">
                                    ${Number(tier.price_monthly).toFixed(2)}
                                </span>
                            </div>

                            <div className="flex justify-between items-center py-1.5 border-b">
                                <span className="text-muted-foreground">{isRtl ? 'الرسوم السنوية:' : 'Annual Fee:'}</span>
                                <span className="font-semibold text-foreground font-mono">
                                    ${Number(tier.price_yearly).toFixed(2)}
                                </span>
                            </div>

                            <div className="flex justify-between items-center py-1.5 border-b">
                                <span className="text-muted-foreground">{isRtl ? 'إجمالي البائعين المسجلين:' : 'Total Enrolled Vendors:'}</span>
                                <span className="font-bold text-foreground">
                                    {stores.length}
                                </span>
                            </div>

                            <div className="flex justify-between items-center py-1.5 border-b">
                                <span className="text-muted-foreground">{isRtl ? 'فواتير الدفع:' : 'Payment Invoices:'}</span>
                                <span className="font-bold text-foreground">
                                    {subscriptions.length} {isRtl ? 'سجل' : 'records'}
                                </span>
                            </div>

                            <div className="flex justify-between items-center py-1.5 border-b">
                                <span className="text-muted-foreground">{isRtl ? 'تاريخ الإنشاء:' : 'Date Created:'}</span>
                                <span className="font-mono text-muted-foreground">
                                    {new Date(tier.created_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')}
                                </span>
                            </div>

                            <div className="flex justify-between items-center py-1.5">
                                <span className="text-muted-foreground">{isRtl ? 'آخر تحديث:' : 'Last Updated:'}</span>
                                <span className="font-mono text-muted-foreground">
                                    {new Date(tier.updated_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')}
                                </span>
                            </div>
                        </div>

                        <div className="pt-2">
                            <Button
                                variant="outline"
                                className="w-full text-xs"
                                onClick={() => setIsEditModalOpen(true)}
                            >
                                <Pencil className="w-3.5 h-3.5 me-1.5" />
                                {isRtl ? 'تعديل إعدادات الخطة' : 'Modify Plan Parameters'}
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Subscribed Vendors & Subscriptions Section */}
                <div className="bg-card border rounded-2xl shadow-xs overflow-hidden">
                    <div className="p-5 border-b flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <div className="flex items-center gap-3">
                                <h2 className="text-lg font-bold text-foreground">
                                    {isRtl ? `البائعون المشتركون في ${planTitle}` : `Vendors Subscribed to ${planTitle}`}
                                </h2>
                                <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">
                                    {stores.length} {isRtl ? 'إجمالي' : 'Total'}
                                </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                {isRtl ? 'قائمة بمتاجر التجار المسجلة أو المشتركة حالياً في هذه الخطة.' : 'List of merchant stores actively assigned or subscribed to this plan.'}
                            </p>
                        </div>

                        {/* Tab Switcher */}
                        <div className="flex items-center bg-muted/60 p-1 rounded-xl text-xs font-medium">
                            <button
                                type="button"
                                onClick={() => setActiveTab('stores')}
                                className={`px-3 py-1.5 rounded-lg transition-all ${
                                    activeTab === 'stores'
                                        ? 'bg-card text-foreground shadow-2xs font-bold'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {isRtl ? `المتاجر المشتركة (${stores.length})` : `Subscribed Vendors (${stores.length})`}
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('subscriptions')}
                                className={`px-3 py-1.5 rounded-lg transition-all ${
                                    activeTab === 'subscriptions'
                                        ? 'bg-card text-foreground shadow-2xs font-bold'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {isRtl ? `سجل المدفوعات (${subscriptions.length})` : `Payment History (${subscriptions.length})`}
                            </button>
                        </div>
                    </div>

                    {activeTab === 'stores' ? (
                        <div>
                            {/* Search and Filters toolbar */}
                            <div className="p-4 border-b bg-muted/15 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                                <div className="relative flex-1 max-w-sm">
                                    <Search className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        placeholder={isRtl ? 'ابحث باسم التاجر، المتجر، أو البريد...' : 'Search vendor or store name, email...'}
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="ps-9 h-9 text-xs"
                                    />
                                </div>

                                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                                    <Button
                                        size="sm"
                                        variant={statusFilter === 'all' ? 'default' : 'outline'}
                                        className="h-8 text-xs"
                                        onClick={() => setStatusFilter('all')}
                                    >
                                        {isRtl ? `الكل (${stores.length})` : `All (${stores.length})`}
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant={statusFilter === 'active' ? 'default' : 'outline'}
                                        className="h-8 text-xs"
                                        onClick={() => setStatusFilter('active')}
                                    >
                                        {isRtl ? 'النشط' : 'Active'} ({stores.filter((s) => !s.tier_expires_at || new Date(s.tier_expires_at).getTime() >= Date.now()).length})
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant={statusFilter === 'expired' ? 'default' : 'outline'}
                                        className="h-8 text-xs"
                                        onClick={() => setStatusFilter('expired')}
                                    >
                                        {isRtl ? 'المنتهي' : 'Expired'} ({stores.filter((s) => s.tier_expires_at && new Date(s.tier_expires_at).getTime() < Date.now()).length})
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant={statusFilter === 'approved' ? 'default' : 'outline'}
                                        className="h-8 text-xs"
                                        onClick={() => setStatusFilter('approved')}
                                    >
                                        {isRtl ? 'المعتمدة' : 'Approved Stores'}
                                    </Button>
                                </div>
                            </div>

                            {/* Subscribed Stores Table */}
                            {filteredStores.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm text-start">
                                        <thead className="bg-muted/40 text-xs uppercase font-semibold text-muted-foreground">
                                            <tr>
                                                <th className="py-3 px-4 text-start">{isRtl ? 'المتجر' : 'Store'}</th>
                                                <th className="py-3 px-4 text-start">{isRtl ? 'البائع / المالك' : 'Vendor / Owner'}</th>
                                                <th className="py-3 px-4 text-start">{isRtl ? 'حالة المتجر' : 'Store Status'}</th>
                                                <th className="py-3 px-4 text-start">{isRtl ? 'فترة الاشتراك' : 'Subscription Period'}</th>
                                                <th className="py-3 px-4 text-start">{isRtl ? 'المنتجات' : 'Products'}</th>
                                                <th className="py-3 px-4 text-end">{isRtl ? 'إجراءات' : 'Actions'}</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {filteredStores.map((store) => {
                                                const sTitle = resolveBilingual(store.name);
                                                const isExpired = store.tier_expires_at ? new Date(store.tier_expires_at).getTime() < Date.now() : false;
                                                const daysRemaining = store.tier_expires_at
                                                    ? Math.ceil((new Date(store.tier_expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                                                    : null;

                                                return (
                                                    <tr key={store.id} className="hover:bg-muted/30">
                                                        {/* Store info */}
                                                        <td className="py-3.5 px-4 text-start">
                                                            <div className="flex items-center gap-3">
                                                                {store.logo ? (
                                                                    <img
                                                                        src={store.logo}
                                                                        alt={sTitle}
                                                                        className="w-10 h-10 rounded-xl object-cover border bg-muted"
                                                                    />
                                                                ) : (
                                                                    <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary border flex items-center justify-center font-bold text-sm">
                                                                        {sTitle.charAt(0).toUpperCase()}
                                                                    </div>
                                                                )}
                                                                <div>
                                                                    <Link
                                                                        href={`/admin/stores/${store.id}`}
                                                                        className="font-bold text-foreground hover:text-primary transition-colors flex items-center gap-1.5"
                                                                    >
                                                                        <span>{sTitle}</span>
                                                                        {store.is_verified && (
                                                                            <ShieldCheck className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                                                                        )}
                                                                    </Link>
                                                                    <div className="text-xs text-muted-foreground font-mono">
                                                                        /{store.slug}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </td>

                                                        {/* Vendor Contact */}
                                                        <td className="py-3.5 px-4 text-xs text-start">
                                                            {store.user ? (
                                                                <div className="space-y-0.5">
                                                                    <div className="font-semibold text-foreground">
                                                                        {store.user.name}
                                                                    </div>
                                                                    <a
                                                                        href={`mailto:${store.user.email}`}
                                                                        className="text-muted-foreground hover:text-primary transition-colors flex items-center gap-1"
                                                                    >
                                                                        <Mail className="w-3 h-3" />
                                                                        {store.user.email}
                                                                    </a>
                                                                    {store.user.phone && (
                                                                        <div className="text-muted-foreground flex items-center gap-1">
                                                                            <Phone className="w-3 h-3" />
                                                                            <span dir="ltr" className="inline-block">{store.user.phone}</span>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            ) : (
                                                                <span className="text-muted-foreground italic">{isRtl ? 'لا يوجد مالك مرتبط' : 'No owner linked'}</span>
                                                            )}
                                                        </td>

                                                        {/* Store Status */}
                                                        <td className="py-3.5 px-4 text-start">
                                                            <Badge
                                                                variant={store.status === 'approved' ? 'default' : 'outline'}
                                                                className={`text-[11px] capitalize ${
                                                                    store.status === 'approved'
                                                                        ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                                                                        : store.status === 'pending'
                                                                        ? 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                                                                        : 'bg-red-500/10 text-red-600 border-red-500/20'
                                                                }`}
                                                            >
                                                                {translateStatus(store.status, isRtl)}
                                                            </Badge>
                                                        </td>

                                                        {/* Subscription Dates & Status */}
                                                        <td className="py-3.5 px-4 text-xs text-start">
                                                            <div className="space-y-1">
                                                                {isExpired ? (
                                                                    <Badge variant="outline" className="bg-red-500/10 text-red-600 border-red-500/20 text-[10px] font-semibold">
                                                                        {isRtl ? 'منتهي الصلاحية' : 'Expired'}
                                                                    </Badge>
                                                                ) : daysRemaining !== null && daysRemaining <= 7 ? (
                                                                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20 text-[10px] font-semibold">
                                                                        {isRtl ? `ينتهي خلال ${daysRemaining} أيام` : `Expires in ${daysRemaining} days`}
                                                                    </Badge>
                                                                ) : (
                                                                    <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px] font-semibold">
                                                                        {isRtl ? 'خطة نشطة' : 'Active Plan'}
                                                                    </Badge>
                                                                )}

                                                                <div className="text-muted-foreground font-mono text-[11px]">
                                                                    {store.tier_subscribed_at ? (
                                                                        <span>{isRtl ? 'تاريخ البدء: ' : 'Subscribed: '}{new Date(store.tier_subscribed_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')}</span>
                                                                    ) : (
                                                                        <span>{isRtl ? 'عضوية دائمة' : 'Permanent membership'}</span>
                                                                    )}
                                                                </div>

                                                                {store.tier_expires_at && (
                                                                    <div className="text-muted-foreground font-mono text-[11px]">
                                                                        {isRtl ? 'تاريخ التجديد/الانتهاء: ' : 'Renews/Expires: '}{new Date(store.tier_expires_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </td>

                                                        {/* Products count */}
                                                        <td className="py-3.5 px-4 text-xs font-semibold text-foreground text-start">
                                                            <div className="flex items-center gap-1.5">
                                                                <Package className="w-3.5 h-3.5 text-muted-foreground" />
                                                                <span>{store.products_count ?? 0}</span>
                                                            </div>
                                                        </td>

                                                        {/* Actions */}
                                                        <td className="py-3.5 px-4 text-end">
                                                            <div className="flex items-center justify-end gap-1.5">
                                                                <Button asChild size="sm" variant="outline" className="h-7 text-xs">
                                                                    <Link href={`/admin/stores/${store.id}`}>
                                                                        {isRtl ? 'عرض المتجر' : 'View Store'}
                                                                    </Link>
                                                                </Button>
                                                                <a
                                                                    href={`/stores/${store.slug}`}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="p-1.5 text-muted-foreground hover:text-foreground rounded-md hover:bg-muted"
                                                                    title={isRtl ? 'فتح واجهة المتجر' : 'Open Storefront'}
                                                                >
                                                                    <ExternalLink className="w-3.5 h-3.5" />
                                                                </a>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="p-12 text-center space-y-3">
                                    <div className="mx-auto w-12 h-12 rounded-2xl bg-muted flex items-center justify-center text-muted-foreground">
                                        <StoreIcon className="w-6 h-6" />
                                    </div>
                                    <h3 className="font-semibold text-base text-foreground">
                                        {searchQuery || statusFilter !== 'all'
                                            ? (isRtl ? 'لا يوجد بائعون يطابقون بحثك' : 'No vendors match your search')
                                            : (isRtl ? 'لا يوجد بائعون مشتركون حالياً' : 'No vendors currently subscribed')}
                                    </h3>
                                    <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                                        {searchQuery || statusFilter !== 'all'
                                            ? (isRtl ? 'حاول تغيير معايير البحث أو تصفير الفلاتر.' : 'Try clearing the search query or changing the filter options.')
                                            : (isRtl ? `عندما يقوم التجار بالترقية أو الاشتراك في "${planTitle}"، ستظهر متاجرهم هنا.` : `When sellers upgrade or enroll in the "${planTitle}" tier, their stores will appear in this list.`)}
                                    </p>
                                    {(searchQuery || statusFilter !== 'all') && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => {
                                                setSearchQuery('');
                                                setStatusFilter('all');
                                            }}
                                            className="text-xs"
                                        >
                                            {isRtl ? 'إعادة ضبط الفلاتر' : 'Reset Filters'}
                                        </Button>
                                    )}
                                </div>
                            )}
                        </div>
                    ) : (
                        /* Subscriptions Payment History Tab */
                        <div>
                            {subscriptions.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm text-start">
                                        <thead className="bg-muted/40 text-xs uppercase font-semibold text-muted-foreground">
                                            <tr>
                                                <th className="py-3 px-4 text-start">{isRtl ? 'رقم الفاتورة' : 'Invoice #'}</th>
                                                <th className="py-3 px-4 text-start">{isRtl ? 'المتجر' : 'Store'}</th>
                                                <th className="py-3 px-4 text-start">{isRtl ? 'المبلغ المدفوع' : 'Amount Paid'}</th>
                                                <th className="py-3 px-4 text-start">{isRtl ? 'دورة الفاتورة' : 'Billing Cycle'}</th>
                                                <th className="py-3 px-4 text-start">{isRtl ? 'طريقة الدفع' : 'Payment Method'}</th>
                                                <th className="py-3 px-4 text-start">{isRtl ? 'الحالة' : 'Status'}</th>
                                                <th className="py-3 px-4 text-start">{isRtl ? 'فترة الصلاحية' : 'Validity Period'}</th>
                                                <th className="py-3 px-4 text-end">{isRtl ? 'التاريخ' : 'Date'}</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {subscriptions.map((sub) => {
                                                const sName = sub.store?.name ? resolveBilingual(sub.store.name) : (isRtl ? 'متجر غير معروف' : 'Unknown Store');
                                                return (
                                                    <tr key={sub.id} className="hover:bg-muted/30">
                                                        <td className="py-3 px-4 font-mono font-medium text-xs text-muted-foreground text-start">
                                                            #SUB-{sub.id}
                                                        </td>
                                                        <td className="py-3 px-4 text-start">
                                                            {sub.store ? (
                                                                <Link
                                                                    href={`/admin/stores/${sub.store_id}`}
                                                                    className="font-semibold text-foreground hover:text-primary transition-colors hover:underline text-xs"
                                                                >
                                                                    {sName}
                                                                </Link>
                                                            ) : (
                                                                <span className="text-xs text-muted-foreground">{isRtl ? `متجر #${sub.store_id}` : `Store #${sub.store_id}`}</span>
                                                            )}
                                                        </td>
                                                        <td className="py-3 px-4 font-bold text-emerald-600 font-mono text-xs text-start">
                                                            {format(sub.amount_paid)}
                                                        </td>
                                                        <td className="py-3 px-4 text-start">
                                                            <Badge variant="outline" className="capitalize text-[11px]">
                                                                {sub.billing_cycle === 'monthly' ? (isRtl ? 'شهري' : 'Monthly') : (isRtl ? 'سنوي' : 'Yearly')}
                                                            </Badge>
                                                        </td>
                                                        <td className="py-3 px-4 text-xs capitalize text-muted-foreground text-start">
                                                            {sub.payment_method === 'store_balance'
                                                                ? (isRtl ? 'رصيد المتجر' : 'Store Balance')
                                                                : translatePaymentMethod(sub.payment_method, isRtl)}
                                                        </td>
                                                        <td className="py-3 px-4 text-start">
                                                            <Badge
                                                                className={`text-[11px] capitalize ${
                                                                    sub.status === 'active'
                                                                        ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                                                                        : 'bg-muted text-muted-foreground'
                                                                }`}
                                                            >
                                                                {sub.status === 'active' ? (isRtl ? 'نشط' : 'Active') : sub.status}
                                                            </Badge>
                                                        </td>
                                                        <td className="py-3 px-4 text-xs font-mono text-muted-foreground text-start">
                                                            {sub.starts_at && sub.ends_at ? (
                                                                <span>
                                                                    {new Date(sub.starts_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')} → {new Date(sub.ends_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')}
                                                                </span>
                                                            ) : (
                                                                '—'
                                                            )}
                                                        </td>
                                                        <td className="py-3 px-4 text-end text-xs font-mono text-muted-foreground">
                                                            {new Date(sub.created_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="p-12 text-center space-y-3">
                                    <div className="mx-auto w-12 h-12 rounded-2xl bg-muted flex items-center justify-center text-muted-foreground">
                                        <Receipt className="w-6 h-6" />
                                    </div>
                                    <h3 className="font-semibold text-base text-foreground">
                                        {isRtl ? 'لا توجد مدفوعات اشتراك مسجلة حتى الآن' : 'No subscription payments recorded yet'}
                                    </h3>
                                    <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                                        {isRtl
                                            ? 'عندما يدفع البائعون رسوم الاشتراك لهذه الخطة، ستظهر سجلات الفواتير هنا.'
                                            : 'When vendors pay membership fees for this plan, the invoice transaction logs will be listed here.'}
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Edit Tier Modal Dialog */}
                <Dialog open={isEditModalOpen} onOpenChange={(open) => { if (!open && !editForm.processing) setIsEditModalOpen(false); }}>
                    <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <Crown className="w-5 h-5 text-amber-500" />
                                <span>{isRtl ? `تعديل باقة الاشتراك: ${planTitle}` : `Edit Subscription Plan: ${planTitle}`}</span>
                            </DialogTitle>
                            <DialogDescription className="text-xs">
                                {isRtl
                                    ? 'تعديل الأسعار، نسبة العمولة، حد المنتجات، جدول الصرف، والمزايا المضمنة.'
                                    : 'Adjust pricing, commission rate, catalog limit, disbursement schedule, and included perks.'}
                            </DialogDescription>
                        </DialogHeader>

                        <form onSubmit={handleUpdateTier} className="space-y-4 text-sm pt-2">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <Label className="text-xs">{isRtl ? 'اسم الخطة (بالإنجليزية)' : 'Plan Name (English)'}</Label>
                                    <Input
                                        className="mt-1"
                                        value={editForm.data.name_en}
                                        onChange={(e) => editForm.setData('name_en', e.target.value)}
                                        required
                                    />
                                    {editForm.errors.name_en && (
                                        <p className="text-red-500 text-xs mt-1">{editForm.errors.name_en}</p>
                                    )}
                                </div>
                                <div>
                                    <Label className="text-xs">{isRtl ? 'اسم الخطة (بالعربية)' : 'Plan Name (Arabic)'}</Label>
                                    <Input
                                        className="mt-1 text-start font-arabic"
                                        value={editForm.data.name_ar}
                                        onChange={(e) => editForm.setData('name_ar', e.target.value)}
                                        required
                                    />
                                    {editForm.errors.name_ar && (
                                        <p className="text-red-500 text-xs mt-1">{editForm.errors.name_ar}</p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <Label className="text-xs">{isRtl ? 'الوصف (بالإنجليزية)' : 'Description (English)'}</Label>
                                    <Textarea
                                        className="mt-1 text-xs"
                                        rows={2}
                                        value={editForm.data.description_en}
                                        onChange={(e) => editForm.setData('description_en', e.target.value)}
                                    />
                                </div>
                                <div>
                                    <Label className="text-xs">{isRtl ? 'الوصف (بالعربية)' : 'Description (Arabic)'}</Label>
                                    <Textarea
                                        className="mt-1 text-xs text-start font-arabic"
                                        rows={2}
                                        value={editForm.data.description_ar}
                                        onChange={(e) => editForm.setData('description_ar', e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                    <Label className="text-xs">{isRtl ? 'السعر الشهري (USD $)' : 'Monthly Price (USD $)'}</Label>
                                    <Input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        className="mt-1"
                                        value={editForm.data.price_monthly}
                                        onChange={(e) => editForm.setData('price_monthly', e.target.value === '' ? 0 : Number(e.target.value))}
                                        required
                                    />
                                    {editForm.errors.price_monthly && (
                                        <p className="text-red-500 text-xs mt-1">{editForm.errors.price_monthly}</p>
                                    )}
                                </div>

                                <div>
                                    <Label className="text-xs">{isRtl ? 'السعر السنوي (USD $)' : 'Yearly Price (USD $)'}</Label>
                                    <Input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        className="mt-1"
                                        value={editForm.data.price_yearly}
                                        onChange={(e) => editForm.setData('price_yearly', e.target.value === '' ? 0 : Number(e.target.value))}
                                        required
                                    />
                                    {editForm.errors.price_yearly && (
                                        <p className="text-red-500 text-xs mt-1">{editForm.errors.price_yearly}</p>
                                    )}
                                </div>

                                <div>
                                    <Label className="text-xs">{isRtl ? 'نسبة العمولة (%)' : 'Commission Rate (%)'}</Label>
                                    <Input
                                        type="number"
                                        min="0"
                                        max="100"
                                        step="0.1"
                                        className="mt-1"
                                        value={editForm.data.commission_rate}
                                        onChange={(e) => editForm.setData('commission_rate', e.target.value === '' ? 0 : Number(e.target.value))}
                                        required
                                    />
                                    {editForm.errors.commission_rate && (
                                        <p className="text-red-500 text-xs mt-1">{editForm.errors.commission_rate}</p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                    <Label className="text-xs">{isRtl ? 'دورة الصرف (بالأيام)' : 'Payout Schedule (Days)'}</Label>
                                    <Input
                                        type="number"
                                        min="1"
                                        className="mt-1"
                                        value={editForm.data.payout_frequency_days}
                                        onChange={(e) => editForm.setData('payout_frequency_days', e.target.value === '' ? 1 : Number(e.target.value))}
                                        required
                                    />
                                    {editForm.errors.payout_frequency_days && (
                                        <p className="text-red-500 text-xs mt-1">{editForm.errors.payout_frequency_days}</p>
                                    )}
                                </div>

                                <div>
                                    <Label className="text-xs">{isRtl ? 'حد المنتجات المعروضة' : 'Max Products Limit'}</Label>
                                    <Input
                                        type="number"
                                        min="1"
                                        className="mt-1"
                                        placeholder={isRtl ? 'فارغ = غير محدود' : 'Empty = Unlimited'}
                                        value={editForm.data.max_products ?? ''}
                                        onChange={(e) => editForm.setData('max_products', e.target.value ? Number(e.target.value) : null)}
                                    />
                                    {editForm.errors.max_products && (
                                        <p className="text-red-500 text-xs mt-1">{editForm.errors.max_products}</p>
                                    )}
                                </div>

                                <div>
                                    <Label className="text-xs">{isRtl ? 'لون سمة الشارة' : 'Badge Color Theme'}</Label>
                                    <select
                                        className="w-full mt-1 h-9 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                        value={editForm.data.badge_color}
                                        onChange={(e) => editForm.setData('badge_color', e.target.value)}
                                    >
                                        <option value="blue">{isRtl ? 'أزرق (افتراضي)' : 'Blue (Default)'}</option>
                                        <option value="amber">{isRtl ? 'ذهبي / كهرماني' : 'Amber / Gold'}</option>
                                        <option value="emerald">{isRtl ? 'أخضر زمردي' : 'Emerald / Green'}</option>
                                        <option value="purple">{isRtl ? 'بنفسجي' : 'Purple / Violet'}</option>
                                    </select>
                                </div>
                            </div>

                            <div className="pt-2 border-t space-y-3">
                                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                                    {isRtl ? 'امتيازات التاجر' : 'Merchant Privileges'}
                                </span>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <label className="flex items-center gap-2 text-xs font-medium cursor-pointer p-2 rounded-lg border bg-muted/20">
                                        <input
                                            type="checkbox"
                                            checked={editForm.data.has_verified_badge}
                                            onChange={(e) => editForm.setData('has_verified_badge', e.target.checked)}
                                            className="rounded border-input text-primary"
                                        />
                                        <span>{isRtl ? 'منح شارة تاجر موثق' : 'Grant Verified Merchant Badge'}</span>
                                    </label>

                                    <label className="flex items-center gap-2 text-xs font-medium cursor-pointer p-2 rounded-lg border bg-muted/20">
                                        <input
                                            type="checkbox"
                                            checked={editForm.data.has_priority_placement}
                                            onChange={(e) => editForm.setData('has_priority_placement', e.target.checked)}
                                            className="rounded border-input text-primary"
                                        />
                                        <span>{isRtl ? 'أولوية في نتائج البحث' : 'Priority Search Placement'}</span>
                                    </label>

                                    <label className="flex items-center gap-2 text-xs font-medium cursor-pointer p-2 rounded-lg border bg-muted/20">
                                        <input
                                            type="checkbox"
                                            checked={editForm.data.has_advanced_analytics}
                                            onChange={(e) => editForm.setData('has_advanced_analytics', e.target.checked)}
                                            className="rounded border-input text-primary"
                                        />
                                        <span>{isRtl ? 'وصول للتحليلات المتقدمة' : 'Advanced Analytics Access'}</span>
                                    </label>

                                    <label className="flex items-center gap-2 text-xs font-medium cursor-pointer p-2 rounded-lg border bg-muted/20">
                                        <input
                                            type="checkbox"
                                            checked={editForm.data.is_active}
                                            onChange={(e) => editForm.setData('is_active', e.target.checked)}
                                            className="rounded border-input text-primary"
                                        />
                                        <span>{isRtl ? 'الخطة نشطة ومتاحة للاشتراك' : 'Plan Active & Subscribable'}</span>
                                    </label>
                                </div>
                            </div>

                            <DialogFooter className="pt-4 border-t gap-2 sm:gap-0">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setIsEditModalOpen(false)}
                                >
                                    {isRtl ? 'إلغاء' : 'Cancel'}
                                </Button>
                                <Button type="submit" disabled={editForm.processing}>
                                    {editForm.processing ? (isRtl ? 'جاري الحفظ...' : 'Saving...') : (isRtl ? 'حفظ تعديلات الخطة' : 'Save Plan Changes')}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>
        </PanelLayout>
    );
}
