import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { PaginationBar } from '@/components/pagination-bar';
import { Button } from '@/components/ui/button';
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
    Sparkles,
    MousePointerClick,
    Eye,
    DollarSign,
    Play,
    Pause,
    Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

interface CampaignItem {
    id: number;
    campaign_name: string;
    placement: string;
    daily_budget: number | string;
    total_budget: number | string;
    spent_amount: number | string;
    cpc_bid: number | string;
    impressions: number;
    clicks: number;
    status: string;
    created_at: string;
    store?: {
        id: number;
        name: { en: string; ar: string } | string;
        slug: string;
    } | null;
    product?: {
        id: number;
        name: { en: string; ar: string } | string;
        slug: string;
        price: number | string;
        thumbnail?: string | null;
    } | null;
}

interface AdminAdsProps {
    campaigns: {
        data: CampaignItem[];
        current_page?: number;
        last_page?: number;
        total?: number;
        links: Array<{ url: string | null; label: string; active: boolean }>;
    };
    metrics: {
        total_ad_revenue: number | string;
        total_clicks: number;
        total_impressions: number;
        active_campaigns: number;
    };
}

export default function AdminAdsIndex({ campaigns, metrics }: AdminAdsProps) {
    const { resolveBilingual, isRtl } = useLocale();
    const { format } = useCurrency();
    const [togglingId, setTogglingId] = useState<number | null>(null);
    const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const handleToggleStatus = (id: number) => {
        if (togglingId === id) return;
        setTogglingId(id);
        router.patch(`/admin/ads/${id}/toggle-status`, {}, {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    toast.success(isRtl ? 'تم تحديث حالة الحملة الإعلانية.' : 'Ad campaign status updated.');
                }
            },
            onError: () => toast.error(isRtl ? 'فشل تحديث حالة الحملة الإعلانية.' : 'Failed to update ad campaign status.'),
            onFinish: () => setTogglingId(null),
        });
    };

    const confirmDelete = () => {
        if (!deleteTargetId || isDeleting) return;
        setIsDeleting(true);
        router.delete(`/admin/ads/${deleteTargetId}`, {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    toast.success(isRtl ? 'تم حذف الحملة الإعلانية.' : 'Campaign removed.');
                }
                setDeleteTargetId(null);
            },
            onError: () => toast.error(isRtl ? 'فشل حذف الحملة الإعلانية.' : 'Failed to remove ad campaign.'),
            onFinish: () => setIsDeleting(false),
        });
    };

    return (
        <PanelLayout variant="admin" title={isRtl ? 'الحملات الإعلانية الممولة' : 'Promoted & Sponsored Ad Campaigns'}>
            <Head title={isRtl ? 'الإعلانات الممولة - لوحة الإدارة' : 'Sponsored Ads - Admin Portal'} />

            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-bold flex items-center gap-2">
                        <Sparkles className="w-6 h-6 text-amber-500" />
                        {isRtl ? 'إعلانات المنصة الممولة وتحقيق الدخل' : 'Marketplace Sponsored Ads Monetization'}
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        {isRtl
                            ? 'متابعة حملات الدفع بالنقرة (PPC) للتجار، ونسب النقر إلى الظهور، وإجمالي عوائد الإعلانات.'
                            : 'Monitor vendor PPC campaigns, click-through rates, and total marketplace advertising revenue.'}
                    </p>
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-4 bg-card border rounded-xl shadow-sm flex items-center gap-3">
                        <div className="p-3 bg-amber-500/10 text-amber-600 rounded-lg">
                            <DollarSign className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground font-medium">
                                {isRtl ? 'إجمالي عوائد الإعلانات' : 'Total Ad Revenue'}
                            </div>
                            <div className="text-xl font-bold text-emerald-600">{format(metrics.total_ad_revenue)}</div>
                        </div>
                    </div>

                    <div className="p-4 bg-card border rounded-xl shadow-sm flex items-center gap-3">
                        <div className="p-3 bg-blue-500/10 text-blue-600 rounded-lg">
                            <Sparkles className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground font-medium">
                                {isRtl ? 'الحملات النشطة' : 'Active Campaigns'}
                            </div>
                            <div className="text-xl font-bold">{metrics.active_campaigns}</div>
                        </div>
                    </div>

                    <div className="p-4 bg-card border rounded-xl shadow-sm flex items-center gap-3">
                        <div className="p-3 bg-emerald-500/10 text-emerald-600 rounded-lg">
                            <MousePointerClick className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground font-medium">
                                {isRtl ? 'إجمالي النقرات المدفوعة' : 'Total Paid Clicks'}
                            </div>
                            <div className="text-xl font-bold">{Number(metrics.total_clicks).toLocaleString()}</div>
                        </div>
                    </div>

                    <div className="p-4 bg-card border rounded-xl shadow-sm flex items-center gap-3">
                        <div className="p-3 bg-purple-500/10 text-purple-600 rounded-lg">
                            <Eye className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground font-medium">
                                {isRtl ? 'مرات الظهور' : 'Ad Impressions'}
                            </div>
                            <div className="text-xl font-bold">{Number(metrics.total_impressions).toLocaleString()}</div>
                        </div>
                    </div>
                </div>

                {/* Campaigns Table */}
                <div className="bg-card border rounded-xl shadow-sm overflow-hidden">
                    <div className="p-4 border-b">
                        <h2 className="font-semibold text-base">
                            {isRtl ? 'جميع حملات إعلانات التجار' : 'All Vendor Ad Campaigns'}
                        </h2>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-start">
                            <thead className="bg-muted/50 text-xs uppercase font-semibold text-muted-foreground">
                                <tr>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'متجر التاجر' : 'Vendor Store'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'المنتج والحملة' : 'Product & Campaign'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'سعر النقرة (CPC)' : 'CPC Bid'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'الظهور / النقرات' : 'Impressions / Clicks'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'العوائد المحققة' : 'Revenue Generated'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'الحالة' : 'Status'}</th>
                                    <th className="py-3 px-4 text-end">{isRtl ? 'الإجراءات' : 'Actions'}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {campaigns.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-8 text-center text-muted-foreground">
                                            {isRtl ? 'لا توجد حملات إعلانية حالياً.' : 'No ad campaigns found.'}
                                        </td>
                                    </tr>
                                ) : (
                                    campaigns.data.map((c) => (
                                        <tr key={c.id} className="hover:bg-muted/30">
                                            <td className="py-3 px-4 font-semibold">
                                                {c.store ? resolveBilingual(c.store.name) : (isRtl ? 'متجر' : 'Store')}
                                            </td>
                                            <td className="py-3 px-4">
                                                <div className="font-medium">{c.campaign_name}</div>
                                                <div className="text-xs text-muted-foreground">
                                                    {c.product ? resolveBilingual(c.product.name) : (isRtl ? 'منتج' : 'Product')}
                                                </div>
                                            </td>
                                            <td className="py-3 px-4 font-mono font-medium">
                                                {format(c.cpc_bid)}
                                            </td>
                                            <td className="py-3 px-4 text-xs">
                                                <div>{c.impressions.toLocaleString()} {isRtl ? 'مشاهدة' : 'views'}</div>
                                                <div className="font-semibold text-primary">{c.clicks.toLocaleString()} {isRtl ? 'نقرة' : 'clicks'}</div>
                                            </td>
                                            <td className="py-3 px-4 font-bold text-emerald-600">
                                                {format(c.spent_amount)}
                                            </td>
                                            <td className="py-3 px-4">
                                                <Badge
                                                    className={
                                                        c.status === 'active'
                                                            ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                                                            : 'bg-muted text-muted-foreground'
                                                    }
                                                >
                                                    {c.status === 'active'
                                                        ? (isRtl ? 'نشط' : 'Active')
                                                        : c.status === 'paused'
                                                        ? (isRtl ? 'متوقف مؤقتاً' : 'Paused')
                                                        : c.status === 'completed'
                                                        ? (isRtl ? 'مكتمل' : 'Completed')
                                                        : (isRtl ? 'منتهي' : c.status)}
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
                                                            title={c.status === 'active' ? (isRtl ? 'إيقاف مؤقت' : 'Pause') : (isRtl ? 'تشغيل' : 'Resume')}
                                                            aria-label={c.status === 'active' ? (isRtl ? 'إيقاف مؤقت' : 'Pause') : (isRtl ? 'تشغيل' : 'Resume')}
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
                                                        onClick={() => setDeleteTargetId(c.id)}
                                                        title={isRtl ? 'حذف' : 'Delete'}
                                                        aria-label={isRtl ? 'حذف' : 'Delete'}
                                                    >
                                                        <Trash2 className="w-4 h-4 text-destructive" />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                    <PaginationBar data={campaigns} itemLabel={{ en: 'campaigns', ar: 'حملة' }} />
                </div>
            </div>

            <Dialog open={deleteTargetId !== null} onOpenChange={(open) => { if (!open && !isDeleting) setDeleteTargetId(null); }}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{isRtl ? 'حذف الحملة الإعلانية' : 'Delete Ad Campaign'}</DialogTitle>
                        <DialogDescription>
                            {isRtl ? 'هل أنت متأكد من حذف هذه الحملة الإعلانية نهائياً؟' : 'Are you sure you want to permanently delete this ad campaign?'}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button type="button" variant="outline" onClick={() => setDeleteTargetId(null)} disabled={isDeleting}>
                            {isRtl ? 'إلغاء' : 'Cancel'}
                        </Button>
                        <Button type="button" variant="destructive" onClick={confirmDelete} disabled={isDeleting}>
                            {isDeleting ? (isRtl ? 'جاري الحذف...' : 'Deleting...') : (isRtl ? 'تأكيد الحذف' : 'Delete')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </PanelLayout>
    );
}
