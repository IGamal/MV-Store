import React, { useMemo, useState } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { PaginationBar } from '@/components/pagination-bar';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
    Sparkles,
    MousePointerClick,
    Eye,
    TrendingUp,
    DollarSign,
    Play,
    Pause,
    Trash2,
    Plus,
    Package,
} from 'lucide-react';
import { toast } from 'sonner';

interface ProductItem {
    id: number;
    store_id: number;
    name: { en: string; ar: string } | string;
    price: number | string;
    thumbnail?: string | null;
}

interface StoreItem {
    id: number;
    name: { en: string; ar: string } | string;
    slug: string;
    balance: number | string;
}

interface CampaignItem {
    id: number;
    store_id: number;
    product_id: number;
    campaign_name: string;
    placement: string;
    daily_budget: number | string;
    total_budget: number | string;
    spent_amount: number | string;
    cpc_bid: number | string;
    impressions: number;
    clicks: number;
    status: 'active' | 'paused' | 'completed' | 'depleted';
    starts_at?: string;
    ends_at?: string;
    product?: ProductItem;
    store?: StoreItem;
}

interface VendorAdsIndexProps {
    campaigns: {
        data: CampaignItem[];
        links: any[];
    };
    products: ProductItem[];
    stores: StoreItem[];
    metrics: {
        total_impressions: number;
        total_clicks: number;
        total_spend: number | string;
        avg_ctr: number;
        active_campaigns_count: number;
    };
}

export default function VendorAdsIndex({
    campaigns,
    products,
    stores,
    metrics,
}: VendorAdsIndexProps) {
    const { resolveBilingual, isRtl } = useLocale();
    const { format } = useCurrency();
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [deleteId, setDeleteId] = useState<number | null>(null);
    const [togglingId, setTogglingId] = useState<number | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        store_id: stores[0]?.id || '',
        product_id: products.find((p) => !stores[0] || p.store_id === stores[0].id)?.id || products[0]?.id || '',
        campaign_name: '',
        placement: 'all',
        daily_budget: 10,
        total_budget: 50,
        cpc_bid: 0.50,
        starts_at: new Date().toISOString().split('T')[0],
        ends_at: '',
    });

    const filteredProducts = useMemo(() => {
        if (!data.store_id) return products;
        return products.filter((p) => Number(p.store_id) === Number(data.store_id));
    }, [products, data.store_id]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!data.product_id) {
            toast.error(isRtl ? 'يرجى اختيار منتج صالح لهذا المتجر.' : 'Please select a valid product for this store.');
            return;
        }
        post('/vendor/ads', {
            preserveScroll: true,
            onSuccess: (p: any) => {
                if (!p?.props?.flash?.error) {
                    toast.success(isRtl ? 'تم إطلاق الحملة الترويجية بنجاح!' : 'Promoted campaign launched successfully!');
                    setShowCreateModal(false);
                    reset();
                }
            },
            onError: () => {
                toast.error(isRtl ? 'تعذر إنشاء الحملة. يرجى التحقق من المدخلات.' : 'Failed to create campaign. Please check inputs.');
            },
        });
    };

    const handleToggleStatus = (id: number) => {
        if (togglingId !== null) return;
        setTogglingId(id);
        router.patch(`/vendor/ads/${id}/toggle-status`, {}, {
            preserveScroll: true,
            onSuccess: (p: any) => {
                if (!p?.props?.flash?.error) {
                    toast.success(isRtl ? 'تم تحديث حالة الحملة.' : 'Campaign status updated.');
                }
            },
            onError: () => toast.error(isRtl ? 'تعذّر تحديث حالة الحملة.' : 'Failed to update campaign status.'),
            onFinish: () => setTogglingId(null),
        });
    };

    const confirmDelete = () => {
        if (!deleteId || isDeleting) return;
        setIsDeleting(true);
        router.delete(`/vendor/ads/${deleteId}`, {
            preserveScroll: true,
            onSuccess: (p: any) => {
                setDeleteId(null);
                if (!p?.props?.flash?.error) {
                    toast.success(isRtl ? 'تم حذف الحملة الإعلانية.' : 'Campaign deleted.');
                }
            },
            onError: () => toast.error(isRtl ? 'تعذّر حذف الحملة.' : 'Failed to delete campaign.'),
            onFinish: () => setIsDeleting(false),
        });
    };

    const getPlacementLabel = (p: string) => {
        switch (p) {
            case 'search': return isRtl ? 'نتائج البحث' : 'Search';
            case 'category': return isRtl ? 'صفحات الأقسام' : 'Category';
            case 'home': return isRtl ? 'الصفحة الرئيسية' : 'Homepage';
            case 'all':
            default:
                return isRtl ? 'جميع المواضع' : 'All Placements';
        }
    };

    return (
        <PanelLayout variant="vendor" title={isRtl ? 'إعلانات المنتجات الممولة' : 'Promoted / Sponsored Product Ads'}>
            <Head title={isRtl ? 'الإعلانات الممولة - بوابة التاجر' : 'Sponsored Ads - Vendor Portal'} />

            <div className="space-y-6">
                {/* Header & Create CTA */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h1 className="text-2xl font-bold flex items-center gap-2">
                            <Sparkles className="w-6 h-6 text-amber-500" />
                            {isRtl ? 'المنتجات الممولة والإعلانات الترويجية' : 'Promoted Products & Sponsored Ads'}
                        </h1>
                        <p className="text-sm text-muted-foreground mt-1">
                            {isRtl
                                ? 'عزز ظهور منتجاتك في أعلى نتائج البحث وتصنيفات الأقسام بإعلانات الدفع لكل نقرة (PPC).'
                                : 'Boost your products to the top of search results and category listings with pay-per-click ads.'}
                        </p>
                    </div>

                    <Button onClick={() => setShowCreateModal(true)} className="flex items-center gap-2">
                        <Plus className="w-4 h-4" />
                        <span>{isRtl ? 'إنشاء حملة جديدة' : 'Create New Campaign'}</span>
                    </Button>
                </div>

                {/* KPI Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    <div className="p-4 bg-card border rounded-xl shadow-sm flex items-center gap-3">
                        <div className="p-3 bg-amber-500/10 text-amber-600 rounded-lg">
                            <Sparkles className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground font-medium">{isRtl ? 'الإعلانات النشطة' : 'Active Ads'}</div>
                            <div className="text-xl font-bold">{metrics.active_campaigns_count}</div>
                        </div>
                    </div>

                    <div className="p-4 bg-card border rounded-xl shadow-sm flex items-center gap-3">
                        <div className="p-3 bg-blue-500/10 text-blue-600 rounded-lg">
                            <Eye className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground font-medium">{isRtl ? 'مرات الظهور' : 'Impressions'}</div>
                            <div className="text-xl font-bold">{Number(metrics.total_impressions).toLocaleString()}</div>
                        </div>
                    </div>

                    <div className="p-4 bg-card border rounded-xl shadow-sm flex items-center gap-3">
                        <div className="p-3 bg-emerald-500/10 text-emerald-600 rounded-lg">
                            <MousePointerClick className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground font-medium">{isRtl ? 'النقرات' : 'Clicks'}</div>
                            <div className="text-xl font-bold">{Number(metrics.total_clicks).toLocaleString()}</div>
                        </div>
                    </div>

                    <div className="p-4 bg-card border rounded-xl shadow-sm flex items-center gap-3">
                        <div className="p-3 bg-purple-500/10 text-purple-600 rounded-lg">
                            <TrendingUp className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground font-medium">{isRtl ? 'متوسط نسبة النقر' : 'Average CTR'}</div>
                            <div className="text-xl font-bold">{metrics.avg_ctr}%</div>
                        </div>
                    </div>

                    <div className="p-4 bg-card border rounded-xl shadow-sm flex items-center gap-3">
                        <div className="p-3 bg-rose-500/10 text-rose-600 rounded-lg">
                            <DollarSign className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground font-medium">{isRtl ? 'الإنفاق الإعلاني' : 'Ad Spend'}</div>
                            <div className="text-xl font-bold">{format(metrics.total_spend)}</div>
                        </div>
                    </div>
                </div>

                {/* Campaigns List */}
                <div className="bg-card border rounded-xl shadow-sm overflow-hidden">
                    <div className="p-4 border-b flex justify-between items-center">
                        <h2 className="font-semibold text-base">{isRtl ? 'قائمة الحملات الإعلانية' : 'Campaigns List'}</h2>
                        <span className="text-xs text-muted-foreground">
                            {campaigns.data.length} {isRtl ? 'حملة' : 'campaigns'}
                        </span>
                    </div>

                    {campaigns.data.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">
                            <Sparkles className="w-10 h-10 mx-auto mb-3 opacity-30 text-amber-500" />
                            <p className="font-medium">{isRtl ? 'لا توجد حملات إعلانية حالياً' : 'No ad campaigns yet'}</p>
                            <p className="text-xs mt-1">
                                {isRtl
                                    ? 'ابدأ بترويج منتجاتك الأكثر مبيعاً لزيادة مبيعات وزيارات متجرك.'
                                    : 'Start promoting your bestselling products to increase store sales.'}
                            </p>
                            <Button onClick={() => setShowCreateModal(true)} variant="outline" className="mt-4">
                                {isRtl ? 'إطلاق أول إعلان ممول' : 'Launch Your First Ad'}
                            </Button>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-start">
                                <thead className="bg-muted/50 text-xs uppercase font-semibold text-muted-foreground">
                                    <tr>
                                        <th className="py-3 px-4 text-start">{isRtl ? 'الحملة والمنتج' : 'Campaign & Product'}</th>
                                        <th className="py-3 px-4 text-start">{isRtl ? 'موضع الظهور' : 'Placement'}</th>
                                        <th className="py-3 px-4 text-start">{isRtl ? 'الميزانية / المنفق' : 'Budget / Spent'}</th>
                                        <th className="py-3 px-4 text-start">{isRtl ? 'سعر النقرة (CPC)' : 'CPC Bid'}</th>
                                        <th className="py-3 px-4 text-start">{isRtl ? 'الظهور' : 'Impressions'}</th>
                                        <th className="py-3 px-4 text-start">{isRtl ? 'النقرات (نسبة النقر)' : 'Clicks (CTR)'}</th>
                                        <th className="py-3 px-4 text-start">{isRtl ? 'الحالة' : 'Status'}</th>
                                        <th className="py-3 px-4 text-end">{isRtl ? 'الإجراءات' : 'Actions'}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {campaigns.data.map((c) => {
                                        const spent = Number(c.spent_amount);
                                        const total = Number(c.total_budget);
                                        const progress = total > 0 ? Math.min(100, Math.round((spent / total) * 100)) : 0;
                                        const ctr = c.impressions > 0 ? ((c.clicks / c.impressions) * 100).toFixed(1) : '0.0';

                                        return (
                                            <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                                                <td className="py-3 px-4">
                                                    <div className="flex items-center gap-3">
                                                        {c.product?.thumbnail ? (
                                                            <img
                                                                src={c.product.thumbnail}
                                                                alt=""
                                                                className="w-10 h-10 rounded-md object-cover border"
                                                            />
                                                        ) : (
                                                            <div className="w-10 h-10 rounded-md bg-muted flex items-center justify-center">
                                                                <Package className="w-5 h-5 opacity-40" />
                                                            </div>
                                                        )}
                                                        <div>
                                                            <div className="font-semibold text-foreground">{c.campaign_name}</div>
                                                            <div className="text-xs text-muted-foreground">
                                                                {c.product ? resolveBilingual(c.product.name) : (isRtl ? 'منتج' : 'Product')}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="py-3 px-4">
                                                    <Badge variant="outline" className="text-xs">
                                                        {getPlacementLabel(c.placement)}
                                                    </Badge>
                                                </td>

                                                <td className="py-3 px-4">
                                                    <div className="flex items-center justify-between text-xs mb-1">
                                                        <span>{format(spent)}</span>
                                                        <span className="text-muted-foreground">{format(total)}</span>
                                                    </div>
                                                    <div className="w-24 bg-muted h-1.5 rounded-full overflow-hidden">
                                                        <div
                                                            className="bg-amber-500 h-full rounded-full"
                                                            style={{ width: `${progress}%` }}
                                                        />
                                                    </div>
                                                </td>

                                                <td className="py-3 px-4 font-mono font-medium">
                                                    {format(c.cpc_bid)}
                                                </td>

                                                <td className="py-3 px-4">
                                                    {c.impressions.toLocaleString()}
                                                </td>

                                                <td className="py-3 px-4">
                                                    <div className="font-semibold">{c.clicks.toLocaleString()}</div>
                                                    <div className="text-xs text-muted-foreground">{ctr}% {isRtl ? 'نسبة نقر' : 'CTR'}</div>
                                                </td>

                                                <td className="py-3 px-4">
                                                    <Badge
                                                        className={
                                                            c.status === 'active'
                                                                ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                                                                : c.status === 'paused'
                                                                ? 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                                                                : 'bg-muted text-muted-foreground'
                                                        }
                                                    >
                                                        {c.status === 'active'
                                                            ? (isRtl ? 'نشط' : 'Active')
                                                            : c.status === 'paused'
                                                            ? (isRtl ? 'متوقف مؤقتاً' : 'Paused')
                                                            : c.status === 'completed'
                                                            ? (isRtl ? 'مكتمل' : 'Completed')
                                                            : (isRtl ? 'استنفد الرصيد' : 'Depleted')}
                                                    </Badge>
                                                </td>

                                                <td className="py-3 px-4 text-end">
                                                    <div className="flex items-center justify-end gap-2">
                                                        {(c.status === 'active' || c.status === 'paused') && (
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="ghost"
                                                                disabled={togglingId === c.id}
                                                                onClick={() => handleToggleStatus(c.id)}
                                                                aria-label={c.status === 'active' ? (isRtl ? 'إيقاف مؤقت' : 'Pause Campaign') : (isRtl ? 'تشغيل الحملة' : 'Resume Campaign')}
                                                                title={c.status === 'active' ? (isRtl ? 'إيقاف مؤقت' : 'Pause Campaign') : (isRtl ? 'تشغيل الحملة' : 'Resume Campaign')}
                                                            >
                                                                {c.status === 'active' ? (
                                                                    <Pause className="w-4 h-4 text-amber-600" />
                                                                ) : (
                                                                    <Play className="w-4 h-4 text-emerald-600" />
                                                                )}
                                                            </Button>
                                                        )}

                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="ghost"
                                                            onClick={() => setDeleteId(c.id)}
                                                            aria-label={isRtl ? 'حذف الحملة' : 'Delete Campaign'}
                                                            title={isRtl ? 'حذف الحملة' : 'Delete Campaign'}
                                                        >
                                                            <Trash2 className="w-4 h-4 text-destructive" />
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                    {campaigns.links && campaigns.links.length > 3 && (
                        <div className="px-4 pb-4 border-t border-border/60">
                            <PaginationBar links={campaigns.links} />
                        </div>
                    )}
                </div>

                {/* Create Campaign Modal */}
                {showCreateModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                        <div className="bg-card border rounded-xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-6 shadow-xl relative animate-in fade-in zoom-in-95">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-bold text-lg flex items-center gap-2">
                                    <Sparkles className="w-5 h-5 text-amber-500" />
                                    <span>{isRtl ? 'إطلاق حملة إعلانية ممولة جديدة' : 'Launch Sponsored Product Ad'}</span>
                                </h3>
                                <button
                                    type="button"
                                    onClick={() => setShowCreateModal(false)}
                                    className="text-muted-foreground hover:text-foreground text-sm p-1 rounded-md cursor-pointer"
                                    aria-label={isRtl ? 'إغلاق' : 'Close'}
                                >
                                    ✕
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div>
                                    <Label>{isRtl ? 'اختر المتجر' : 'Select Store'}</Label>
                                    <select
                                        className="w-full mt-1.5 h-10 px-3 rounded-md border bg-background text-sm"
                                        value={data.store_id}
                                        onChange={(e) => {
                                            const nextStoreId = Number(e.target.value);
                                            const firstMatching = products.find((p) => Number(p.store_id) === nextStoreId);
                                            setData((prev) => ({
                                                ...prev,
                                                store_id: nextStoreId,
                                                product_id: firstMatching ? firstMatching.id : '',
                                            }));
                                        }}
                                    >
                                        {stores.map((s) => (
                                            <option key={s.id} value={s.id}>
                                                {resolveBilingual(s.name)} ({isRtl ? 'الرصيد:' : 'Balance:'} {format(s.balance)})
                                            </option>
                                        ))}
                                    </select>
                                    {errors.store_id && <p className="text-xs text-destructive mt-1">{errors.store_id}</p>}
                                </div>

                                <div>
                                    <Label>{isRtl ? 'اختر المنتج للترويج' : 'Select Product to Promote'}</Label>
                                    <select
                                        className="w-full mt-1.5 h-10 px-3 rounded-md border bg-background text-sm"
                                        value={data.product_id}
                                        onChange={(e) => setData('product_id', Number(e.target.value))}
                                        required
                                    >
                                        {filteredProducts.length === 0 ? (
                                            <option value="">{isRtl ? 'لا توجد منتجات منشورة في هذا المتجر' : 'No products in this store'}</option>
                                        ) : (
                                            filteredProducts.map((p) => (
                                                <option key={p.id} value={p.id}>
                                                    {resolveBilingual(p.name)} - {format(p.price)}
                                                </option>
                                            ))
                                        )}
                                    </select>
                                    {errors.product_id && <p className="text-xs text-destructive mt-1">{errors.product_id}</p>}
                                </div>

                                <div>
                                    <Label>{isRtl ? 'اسم الحملة' : 'Campaign Name'}</Label>
                                    <Input
                                        className="mt-1.5"
                                        placeholder={isRtl ? 'مثال: عروض الصيف الأكثر طلباً' : 'e.g. Summer Best Seller Promo'}
                                        value={data.campaign_name}
                                        onChange={(e) => setData('campaign_name', e.target.value)}
                                        required
                                    />
                                    {errors.campaign_name && <p className="text-xs text-destructive mt-1">{errors.campaign_name}</p>}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <Label>{isRtl ? 'الميزانية اليومية ($)' : 'Daily Budget ($)'}</Label>
                                        <Input
                                            type="number"
                                            step="0.5"
                                            min="1"
                                            className="mt-1.5"
                                            value={data.daily_budget}
                                            onChange={(e) => setData('daily_budget', Number(e.target.value))}
                                            required
                                        />
                                        {errors.daily_budget && <p className="text-xs text-destructive mt-1">{errors.daily_budget}</p>}
                                    </div>
                                    <div>
                                        <Label>{isRtl ? 'إجمالي الميزانية ($)' : 'Total Budget ($)'}</Label>
                                        <Input
                                            type="number"
                                            step="1"
                                            min="5"
                                            className="mt-1.5"
                                            value={data.total_budget}
                                            onChange={(e) => setData('total_budget', Number(e.target.value))}
                                            required
                                        />
                                        {errors.total_budget && <p className="text-xs text-destructive mt-1">{errors.total_budget}</p>}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <Label>{isRtl ? 'سعر النقرة ($ / نقرة)' : 'CPC Bid ($ / click)'}</Label>
                                        <Input
                                            type="number"
                                            step="0.05"
                                            min="0.10"
                                            className="mt-1.5"
                                            value={data.cpc_bid}
                                            onChange={(e) => setData('cpc_bid', Number(e.target.value))}
                                            required
                                        />
                                        {errors.cpc_bid && <p className="text-xs text-destructive mt-1">{errors.cpc_bid}</p>}
                                    </div>
                                    <div>
                                        <Label>{isRtl ? 'موضع الظهور' : 'Placement'}</Label>
                                        <select
                                            className="w-full mt-1.5 h-10 px-3 rounded-md border bg-background text-sm"
                                            value={data.placement}
                                            onChange={(e) => setData('placement', e.target.value)}
                                        >
                                            <option value="all">{isRtl ? 'جميع المواضع (موصى به)' : 'All Placements (Recommended)'}</option>
                                            <option value="search">{isRtl ? 'نتائج البحث فقط' : 'Search Results Only'}</option>
                                            <option value="category">{isRtl ? 'صفحات الأقسام فقط' : 'Category Pages Only'}</option>
                                            <option value="home">{isRtl ? 'الصفحة الرئيسية فقط' : 'Homepage Featured Only'}</option>
                                        </select>
                                        {errors.placement && <p className="text-xs text-destructive mt-1">{errors.placement}</p>}
                                    </div>
                                </div>

                                <div className="pt-2 flex justify-end gap-2">
                                    <Button type="button" variant="outline" onClick={() => { clearErrors(); setShowCreateModal(false); }}>
                                        {isRtl ? 'إلغاء' : 'Cancel'}
                                    </Button>
                                    <Button type="submit" disabled={processing || filteredProducts.length === 0}>
                                        {processing
                                            ? (isRtl ? 'جاري الإطلاق...' : 'Launching...')
                                            : (isRtl ? 'إطلاق الحملة' : 'Launch Campaign')}
                                    </Button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                <Dialog open={deleteId !== null} onOpenChange={(open) => !open && !isDeleting && setDeleteId(null)}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>{isRtl ? 'حذف الحملة الإعلانية' : 'Delete Campaign'}</DialogTitle>
                            <DialogDescription className="text-xs">
                                {isRtl ? 'هل أنت متأكد من حذف هذه الحملة الإعلانية؟' : 'Are you sure you want to delete this campaign?'}
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter className="gap-2">
                            <Button type="button" variant="outline" disabled={isDeleting} onClick={() => setDeleteId(null)}>
                                {isRtl ? 'إلغاء' : 'Cancel'}
                            </Button>
                            <Button type="button" variant="destructive" disabled={isDeleting} onClick={confirmDelete}>
                                {isDeleting ? (isRtl ? 'جاري الحذف...' : 'Deleting...') : (isRtl ? 'حذف' : 'Delete')}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </PanelLayout>
    );
}
