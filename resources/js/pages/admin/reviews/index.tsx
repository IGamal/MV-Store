import { useState } from 'react';
import { Head, router, useForm, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useTableSort } from '@/hooks/use-table-sort';
import { SortableHeader } from '@/components/ui/sortable-header';
import { Button } from '@/components/ui/button';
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
    Star,
    CheckCircle2,
    Clock,
    Trash2,
    Edit2,
    ExternalLink,
    Filter,
} from 'lucide-react';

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
    const { t, resolveBilingual } = useLocale();
    const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved'>('all');
    const [editingReview, setEditingReview] = useState<ReviewItem | null>(null);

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

    const editForm = useForm({
        rating: 5,
        comment: '',
        is_approved: true,
    });

    const openEdit = (review: ReviewItem) => {
        setEditingReview(review);
        editForm.setData({
            rating: review.rating,
            comment: review.comment,
            is_approved: review.is_approved,
        });
    };

    const handleUpdate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingReview) return;

        editForm.put(`/admin/reviews/${editingReview.id}`, {
            onSuccess: () => setEditingReview(null),
        });
    };

    const toggleApproval = (id: number) => {
        router.patch(`/admin/reviews/${id}/toggle-approval`);
    };

    const handleDelete = (id: number) => {
        if (confirm('Permanently delete this customer review?')) {
            router.delete(`/admin/reviews/${id}`);
        }
    };

    return (
        <PanelLayout variant="admin" title="Customer Reviews Moderation">
            <Head title="Reviews - Admin Console" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <Star className="size-6 text-amber-500 fill-amber-500" />
                            <span>{t('panel.reviews')}</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            Moderate and approve customer feedback before it appears on the public product storefront.
                        </p>
                    </div>

                    {pendingCount > 0 && (
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-xs font-bold">
                            <Clock className="size-4" />
                            <span>{pendingCount} review(s) pending approval</span>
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
                        All ({reviews.length})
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
                        Pending ({reviews.filter((r) => !r.is_approved).length})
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
                        Approved ({reviews.filter((r) => r.is_approved).length})
                    </button>
                </div>

                {/* Table */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                            <thead className="bg-muted/50 border-b border-border/70 text-muted-foreground font-semibold uppercase tracking-wider">
                                <tr>
                                    <SortableHeader
                                        sortKey="product.name"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        Product
                                    </SortableHeader>
                                    <SortableHeader
                                        sortKey="user.name"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        Customer
                                    </SortableHeader>
                                    <SortableHeader
                                        sortKey="rating"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        Rating
                                    </SortableHeader>
                                    <th className="py-3.5 px-4">Review Comment</th>
                                    <SortableHeader
                                        sortKey="is_approved"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        Status
                                    </SortableHeader>
                                    <SortableHeader
                                        sortKey="created_at"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        Date
                                    </SortableHeader>
                                    <th className="py-3.5 px-4 text-end">{t('action.actions')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {sortedItems.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-8 text-center text-muted-foreground">
                                            No customer reviews found in this filter.
                                        </td>
                                    </tr>
                                ) : (
                                    sortedItems.map((r) => (
                                        <tr key={r.id} className="hover:bg-muted/30 transition-colors">
                                            {/* Product */}
                                            <td className="py-3 px-4 font-semibold text-foreground">
                                                {r.product ? (
                                                    <Link
                                                        href={`/products/${r.product.slug}`}
                                                        className="hover:underline text-primary inline-flex items-center gap-1.5"
                                                    >
                                                        <span>{resolveBilingual(r.product.name, 'Product')}</span>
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
                                            <td className="py-3 px-4 text-muted-foreground max-w-xs sm:max-w-md">
                                                <p className="line-clamp-2 text-foreground font-normal">
                                                    "{r.comment}"
                                                </p>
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
                                                            <span>Approved</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Clock className="size-3" />
                                                            <span>Pending</span>
                                                        </>
                                                    )}
                                                </span>
                                            </td>

                                            {/* Date */}
                                            <td className="py-3 px-4 text-muted-foreground whitespace-nowrap text-[11px]">
                                                {new Date(r.created_at).toLocaleDateString()}
                                            </td>

                                            {/* Actions */}
                                            <td className="py-3 px-4 text-end">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() => toggleApproval(r.id)}
                                                        className={`h-7 text-xs ${
                                                            r.is_approved
                                                                ? 'border-amber-500/40 text-amber-600 hover:bg-amber-500/10'
                                                                : 'border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/10'
                                                        }`}
                                                    >
                                                        {r.is_approved ? t('review.unapprove') : t('review.approve')}
                                                    </Button>

                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() => openEdit(r)}
                                                        className="h-7 w-7 p-0"
                                                        title="Edit Review"
                                                    >
                                                        <Edit2 className="size-3.5 text-muted-foreground" />
                                                    </Button>

                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() => handleDelete(r.id)}
                                                        className="h-7 w-7 p-0 hover:bg-destructive/10 text-destructive"
                                                        title="Delete Review"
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

            {/* Edit Review Dialog */}
            <Dialog open={!!editingReview} onOpenChange={(open) => !open && setEditingReview(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Edit Review Moderation</DialogTitle>
                        <DialogDescription>
                            Edit customer feedback content or update approval status.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleUpdate} className="space-y-4 py-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="edit-rating">Star Rating (1 - 5)</Label>
                            <Input
                                id="edit-rating"
                                type="number"
                                min={1}
                                max={5}
                                value={editForm.data.rating}
                                onChange={(e) => editForm.setData('rating', Number(e.target.value))}
                                required
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="edit-comment">Comment</Label>
                            <textarea
                                id="edit-comment"
                                rows={4}
                                value={editForm.data.comment}
                                onChange={(e) => editForm.setData('comment', e.target.value)}
                                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                required
                            />
                        </div>

                        <div className="flex items-center gap-2 pt-2">
                            <input
                                id="edit-approved"
                                type="checkbox"
                                checked={editForm.data.is_approved}
                                onChange={(e) => editForm.setData('is_approved', e.target.checked)}
                                className="rounded border-input text-primary focus:ring-primary"
                            />
                            <Label htmlFor="edit-approved" className="cursor-pointer">
                                Mark as Approved (Visible to the public)
                            </Label>
                        </div>

                        <DialogFooter className="pt-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setEditingReview(null)}
                            >
                                {t('action.cancel')}
                            </Button>
                            <Button type="submit" disabled={editForm.processing}>
                                {t('action.save')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </PanelLayout>
    );
}
