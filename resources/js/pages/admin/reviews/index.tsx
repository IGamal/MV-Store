import { useState } from 'react';
import { Head, router, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useTableSort } from '@/hooks/use-table-sort';
import { SortableHeader } from '@/components/ui/sortable-header';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Star,
    CheckCircle2,
    Clock,
    Trash2,
    ExternalLink,
    Filter,
} from 'lucide-react';
import { toast } from 'sonner';

interface ReviewItem {
    id: number;
    user_id: number;
    product_id: number;
    rating: number;
    comment: string;
    is_approved: boolean;
    created_at: string;
    user?: {
        id: number;
        name: string;
        email: string;
        avatar?: string | null;
    };
    product?: {
        id: number;
        name: Record<string, string>;
        slug: string;
        thumbnail?: string | null;
    };
}

interface AdminReviewsProps {
    reviews: ReviewItem[];
    pendingCount: number;
}

export default function AdminReviews({ reviews = [], pendingCount = 0 }: AdminReviewsProps) {
    const { t, resolveBilingual, isRtl } = useLocale();
    const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved'>('all');
    const [togglingId, setTogglingId] = useState<number | null>(null);
    const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    // Filter reviews first
    const filteredReviews = reviews.filter((r) => {
        if (filterStatus === 'pending') return !r.is_approved;
        if (filterStatus === 'approved') return r.is_approved;
        return true;
    });

    const { sortedItems, sortKey, sortDirection, handleSort } = useTableSort<ReviewItem>(
        filteredReviews,
        {
            defaultKey: 'created_at',
            defaultDirection: 'desc',
            selectors: {
                'product.name': (r) => (r.product ? resolveBilingual(r.product.name) : ''),
                'user.name': (r) => r.user?.name ?? '',
                is_approved: (r) => (r.is_approved ? 1 : 0),
            },
        }
    );

    const toggleApproval = (id: number) => {
        if (togglingId === id) return;
        setTogglingId(id);
        router.patch(`/admin/reviews/${id}/toggle-approval`, {}, {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    toast.success(isRtl ? 'تم تحديث حالة التقييم.' : 'Review approval status updated.');
                }
            },
            onError: () => toast.error(isRtl ? 'فشل تحديث حالة التقييم.' : 'Failed to update review approval.'),
            onFinish: () => setTogglingId(null),
        });
    };

    const confirmDelete = () => {
        if (!deleteTargetId || isDeleting) return;
        setIsDeleting(true);
        router.delete(`/admin/reviews/${deleteTargetId}`, {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    toast.success(isRtl ? 'تم حذف التقييم بنجاح.' : 'Review deleted successfully.');
                }
                setDeleteTargetId(null);
            },
            onError: () => toast.error(isRtl ? 'فشل حذف التقييم.' : 'Failed to delete review.'),
            onFinish: () => setIsDeleting(false),
        });
    };

    return (
        <PanelLayout variant="admin" title={isRtl ? 'مراجعة تقييمات العملاء' : 'Customer Reviews Moderation'}>
            <Head title={isRtl ? 'التقييمات - لوحة الإدارة' : 'Reviews - Admin Console'} />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <Star className="size-6 text-amber-500 fill-amber-500" />
                            <span>{t('panel.reviews')}</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            {isRtl
                                ? 'مراجعة ملاحظات وتقييمات العملاء والموافقة عليها قبل ظهورها على صفحة المنتج العامة.'
                                : 'Moderate and approve customer feedback before it appears on the public product storefront.'}
                        </p>
                    </div>

                    {pendingCount > 0 && (
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-xs font-bold">
                            <Clock className="size-4" />
                            <span>{isRtl ? `${pendingCount} تقييم(ات) بانتظار الموافقة` : `${pendingCount} review(s) pending approval`}</span>
                        </div>
                    )}
                </div>

                {/* Filter Tabs */}
                <div className="flex items-center gap-1.5 bg-muted/60 p-1 rounded-xl border border-border/70 text-xs w-fit">
                    <button
                        type="button"
                        onClick={() => setFilterStatus('all')}
                        className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                            filterStatus === 'all'
                                ? 'bg-card text-foreground shadow-xs'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        {isRtl ? `الكل (${reviews.length})` : `All (${reviews.length})`}
                    </button>
                    <button
                        type="button"
                        onClick={() => setFilterStatus('pending')}
                        className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                            filterStatus === 'pending'
                                ? 'bg-card text-foreground shadow-xs'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        {isRtl ? `قيد المراجعة (${reviews.filter((r) => !r.is_approved).length})` : `Pending (${reviews.filter((r) => !r.is_approved).length})`}
                    </button>
                    <button
                        type="button"
                        onClick={() => setFilterStatus('approved')}
                        className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                            filterStatus === 'approved'
                                ? 'bg-card text-foreground shadow-xs'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        {isRtl ? `المعتمدة (${reviews.filter((r) => r.is_approved).length})` : `Approved (${reviews.filter((r) => r.is_approved).length})`}
                    </button>
                </div>

                {/* Table */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-start">
                            <thead className="bg-muted/50 border-b border-border/70 text-muted-foreground font-semibold uppercase tracking-wider text-[11px]">
                                <tr>
                                    <SortableHeader
                                        sortKey="product.name"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        {isRtl ? 'المنتج' : 'Product'}
                                    </SortableHeader>
                                    <SortableHeader
                                        sortKey="user.name"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        {isRtl ? 'العميل' : 'Customer'}
                                    </SortableHeader>
                                    <SortableHeader
                                        sortKey="rating"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        {isRtl ? 'التقييم' : 'Rating'}
                                    </SortableHeader>
                                    <th className="py-3.5 px-4 text-start">{isRtl ? 'تعليق التقييم' : 'Review Comment'}</th>
                                    <SortableHeader
                                        sortKey="is_approved"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        {isRtl ? 'الحالة' : 'Status'}
                                    </SortableHeader>
                                    <SortableHeader
                                        sortKey="created_at"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        {isRtl ? 'التاريخ' : 'Date'}
                                    </SortableHeader>
                                    <th className="py-3.5 px-4 text-end">{t('action.actions')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {sortedItems.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-8 text-center text-muted-foreground">
                                            {isRtl ? 'لا توجد تقييمات عملاء في هذه التصفية.' : 'No customer reviews found in this filter.'}
                                        </td>
                                    </tr>
                                ) : (
                                    sortedItems.map((r) => (
                                        <tr key={r.id} className="hover:bg-muted/30 transition-colors">
                                            {/* Product */}
                                            <td className="py-3 px-4 font-semibold text-foreground">
                                                {r.product ? (
                                                    <Link
                                                        href={`/admin/products/${r.product.id}`}
                                                        className="hover:underline text-primary inline-flex items-center gap-1.5"
                                                    >
                                                        <span>{resolveBilingual(r.product.name, isRtl ? 'منتج' : 'Product')}</span>
                                                        <ExternalLink className="size-3 shrink-0" />
                                                    </Link>
                                                ) : (
                                                    '—'
                                                )}
                                            </td>

                                            {/* Customer */}
                                            <td className="py-3 px-4">
                                                <div>
                                                    <span className="font-semibold text-foreground">
                                                        {r.user?.name}
                                                    </span>
                                                    <div className="text-[11px] text-muted-foreground">
                                                        {r.user?.email}
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Rating */}
                                            <td className="py-3 px-4">
                                                <div className="flex items-center gap-1 text-amber-500">
                                                    {Array.from({ length: 5 }).map((_, i) => (
                                                        <Star
                                                            key={i}
                                                            className={`size-3.5 ${
                                                                i < r.rating
                                                                    ? 'fill-current text-amber-500'
                                                                    : 'text-muted-foreground/30'
                                                            }`}
                                                        />
                                                    ))}
                                                    <span className="font-bold text-foreground ms-1">
                                                        {r.rating}.0
                                                    </span>
                                                </div>
                                            </td>

                                            {/* Comment */}
                                            <td className="py-3 px-4 text-foreground text-xs whitespace-pre-wrap leading-relaxed max-w-xl">
                                                "{r.comment}"
                                            </td>

                                            {/* Status Badge */}
                                            <td className="py-3 px-4">
                                                <span
                                                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                                        r.is_approved
                                                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                                            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                                    }`}
                                                >
                                                    {r.is_approved ? (
                                                        <>
                                                            <CheckCircle2 className="size-3" />
                                                            <span>{isRtl ? 'معتمد' : 'Approved'}</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Clock className="size-3" />
                                                            <span>{isRtl ? 'قيد المراجعة' : 'Pending'}</span>
                                                        </>
                                                    )}
                                                </span>
                                            </td>

                                            {/* Date */}
                                            <td className="py-3 px-4 text-muted-foreground whitespace-nowrap text-[11px]">
                                                {new Date(r.created_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')}
                                            </td>

                                            {/* Actions */}
                                            <td className="py-3 px-4 text-end">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="outline"
                                                        disabled={togglingId === r.id}
                                                        onClick={() => toggleApproval(r.id)}
                                                        className={`h-8 text-xs font-semibold cursor-pointer ${
                                                            r.is_approved
                                                                ? 'border-amber-500/40 text-amber-600 hover:bg-amber-500/10'
                                                                : 'border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/10'
                                                        }`}
                                                    >
                                                        {r.is_approved ? t('review.unapprove') : t('review.approve')}
                                                    </Button>

                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() => setDeleteTargetId(r.id)}
                                                        className="h-8 w-8 p-0 hover:bg-destructive/10 text-destructive cursor-pointer"
                                                        title={isRtl ? 'حذف التقييم' : 'Delete Review'}
                                                        aria-label={isRtl ? 'حذف التقييم' : 'Delete Review'}
                                                    >
                                                        <Trash2 className="size-3.5" />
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
            </div>

            <Dialog open={deleteTargetId !== null} onOpenChange={(open) => { if (!open && !isDeleting) setDeleteTargetId(null); }}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{isRtl ? 'حذف تقييم العميل' : 'Delete Customer Review'}</DialogTitle>
                        <DialogDescription>
                            {isRtl ? 'هل تريد بالتأكيد حذف تقييم العميل نهائياً؟' : 'Permanently delete this customer review?'}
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
