import React, { useState } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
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
import { ImageUploadField } from '@/components/image-upload-field';
import {
    ImageIcon,
    Plus,
    Trash2,
    ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';

interface BannerItem {
    id: number;
    title: { en: string; ar: string } | string;
    subtitle?: { en: string; ar: string } | string | null;
    image: string;
    link?: string | null;
    position: string;
    order: number;
    is_active: boolean;
}

interface AdminBannersProps {
    banners: BannerItem[];
}

export default function AdminBanners({ banners = [] }: AdminBannersProps) {
    const { resolveBilingual, isRtl } = useLocale();
    const [createModal, setCreateModal] = useState(false);
    const [togglingId, setTogglingId] = useState<number | null>(null);
    const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const form = useForm({
        title_en: '',
        title_ar: '',
        subtitle_en: '',
        subtitle_ar: '',
        image: '',
        link: '',
        position: 'hero',
        order: 0,
    });

    const openCreate = () => {
        form.reset();
        form.clearErrors();
        setCreateModal(true);
    };

    const formatPositionLabel = (pos: string) => {
        switch (pos) {
            case 'hero':
                return isRtl ? 'الرئيسي الأعلى (Hero)' : 'Hero Top Slider';
            case 'promo_strip':
                return isRtl ? 'شريط ترويجي' : 'Promotional Strip';
            case 'sidebar':
                return isRtl ? 'الشريط الجانبي' : 'Sidebar Feature';
            default:
                return pos;
        }
    };

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.data.image) {
            toast.error(isRtl ? 'يرجى تحميل أو تحديد صورة للبانر.' : 'Please upload or provide an image for the banner.');
            return;
        }

        form.post('/admin/banners', {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    setCreateModal(false);
                    form.reset();
                    form.clearErrors();
                    toast.success(isRtl ? 'تمت إضافة البانر الترويجي بنجاح.' : 'Banner added successfully.');
                }
            },
            onError: () => {
                toast.error(isRtl ? 'فشل حفظ البانر. يرجى مراجعة الحقول.' : 'Failed to save banner. Please check fields.');
            },
        });
    };

    const toggleStatus = (id: number) => {
        if (togglingId === id) return;
        setTogglingId(id);
        router.patch(`/admin/banners/${id}/toggle-status`, {}, {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    toast.success(isRtl ? 'تم تحديث حالة البانر.' : 'Banner status updated.');
                }
            },
            onError: () => toast.error(isRtl ? 'فشل تحديث حالة البانر.' : 'Failed to update banner status.'),
            onFinish: () => setTogglingId(null),
        });
    };

    const confirmDelete = () => {
        if (!deleteTargetId || isDeleting) return;
        setIsDeleting(true);
        router.delete(`/admin/banners/${deleteTargetId}`, {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    toast.success(isRtl ? 'تم حذف البانر بنجاح.' : 'Banner deleted successfully.');
                }
                setDeleteTargetId(null);
            },
            onError: () => toast.error(isRtl ? 'فشل حذف البانر.' : 'Failed to delete banner.'),
            onFinish: () => setIsDeleting(false),
        });
    };

    return (
        <PanelLayout variant="admin" title={isRtl ? 'إدارة البانرات الترويجية' : 'Banner CMS'}>
            <Head title={isRtl ? 'البانرات الترويجية - لوحة الإدارة' : 'Promotional Banners - Admin Console'} />

            <div className="space-y-6 max-w-6xl mx-auto pb-12">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <ImageIcon className="size-6 text-primary" />
                            <span>{isRtl ? 'بانرات الصفحة الرئيسية والحملات الترويجية' : 'Homepage & Promotional Banners'}</span>
                        </h1>
                        <p className="text-xs text-muted-foreground mt-1">
                            {isRtl
                                ? 'إدارة بانرات الواجهة الرئيسية، والأشرطة الترويجية، وسلايدر العروض الترويجية.'
                                : 'Manage storefront hero banners, promotional strips, and call-to-action sliders.'}
                        </p>
                    </div>

                    <Button type="button" onClick={openCreate} size="sm" className="gap-1.5 font-bold shadow-xs">
                        <Plus className="size-4" />
                        <span>{isRtl ? 'إضافة بانر جديد' : 'Add New Banner'}</span>
                    </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {banners.length === 0 ? (
                        <div className="col-span-full py-16 text-center text-muted-foreground bg-card rounded-2xl border border-border/70 p-6">
                            {isRtl ? 'لا توجد بانرات مضافة حالياً. انقر على إضافة بانر جديد للبدء.' : 'No banners configured. Click Add New Banner to create one.'}
                        </div>
                    ) : (
                        banners.map((b) => {
                            const title = typeof b.title === 'object' ? resolveBilingual(b.title) : b.title;
                            const subtitle = b.subtitle
                                ? (typeof b.subtitle === 'object' ? resolveBilingual(b.subtitle) : b.subtitle)
                                : '';

                            return (
                                <div
                                    key={b.id}
                                    className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs flex flex-col justify-between"
                                >
                                    <div className="relative aspect-video bg-muted overflow-hidden">
                                        <img src={b.image} alt={title} className="size-full object-cover" />
                                        <div className="absolute top-2 start-2">
                                            <Badge variant="outline" className="bg-black/60 text-white border-none text-[10px]">
                                                {formatPositionLabel(b.position)}
                                            </Badge>
                                        </div>
                                    </div>

                                    <div className="p-4 space-y-2">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <h3 className="font-bold text-sm text-foreground truncate">{title}</h3>
                                                {subtitle && (
                                                    <p className="text-xs text-muted-foreground truncate mt-0.5">{subtitle}</p>
                                                )}
                                            </div>
                                            <button
                                                type="button"
                                                disabled={togglingId === b.id}
                                                onClick={() => toggleStatus(b.id)}
                                                className="cursor-pointer shrink-0 disabled:opacity-50"
                                                title={isRtl ? 'تبديل حالة العرض' : 'Toggle status'}
                                            >
                                                {b.is_active ? (
                                                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px]">
                                                        {isRtl ? 'نشط' : 'Active'}
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="outline" className="bg-muted text-muted-foreground text-[10px]">
                                                        {isRtl ? 'مخفي' : 'Hidden'}
                                                    </Badge>
                                                )}
                                            </button>
                                        </div>

                                        {b.link && (
                                            <a
                                                href={b.link}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                dir="ltr"
                                                className="text-[11px] text-primary hover:underline flex items-center gap-1 min-w-0"
                                            >
                                                <span className="truncate">{b.link}</span>
                                                <ExternalLink className="size-3 shrink-0" />
                                            </a>
                                        )}

                                        <div className="flex items-center justify-between pt-2 border-t border-border/40 text-[11px] text-muted-foreground">
                                            <span>{isRtl ? `ترتيب العرض: #${b.order}` : `Display Order: #${b.order}`}</span>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="ghost"
                                                className="h-8 w-8 p-0 text-red-500 hover:text-red-700"
                                                onClick={() => setDeleteTargetId(b.id)}
                                                title={isRtl ? 'حذف البانر' : 'Delete Banner'}
                                                aria-label={isRtl ? 'حذف البانر' : 'Delete Banner'}
                                            >
                                                <Trash2 className="size-3.5" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>

            {/* Create Banner Modal */}
            <Dialog open={createModal} onOpenChange={(open) => { if (!open && !form.processing) setCreateModal(false); }}>
                <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <ImageIcon className="size-5 text-primary" />
                            <span>{isRtl ? 'إضافة بانر ترويجي جديد' : 'Add Banner'}</span>
                        </DialogTitle>
                        <DialogDescription>
                            {isRtl ? 'أدخل بيانات البانر الترويجي واختر موضعه في المتجر.' : 'Configure the promotional banner details and placement.'}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleCreate} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <Label className="text-xs">{isRtl ? 'العنوان (بالإنجليزية)' : 'Title (English)'}</Label>
                                <Input
                                    value={form.data.title_en}
                                    onChange={(e) => form.setData('title_en', e.target.value)}
                                    placeholder="e.g. Summer Tech Festival"
                                    required
                                    className="text-xs"
                                />
                                {form.errors.title_en && <p className="text-[11px] text-destructive">{form.errors.title_en}</p>}
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs">{isRtl ? 'العنوان (بالعربية)' : 'Title (Arabic)'}</Label>
                                <Input
                                    dir="rtl"
                                    value={form.data.title_ar}
                                    onChange={(e) => form.setData('title_ar', e.target.value)}
                                    placeholder="مثال: مهرجان الصيف التقني"
                                    required
                                    className="text-xs text-start"
                                />
                                {form.errors.title_ar && <p className="text-[11px] text-destructive">{form.errors.title_ar}</p>}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <Label className="text-xs">{isRtl ? 'العنوان الفرعي (بالإنجليزية - اختياري)' : 'Subtitle (English - Optional)'}</Label>
                                <Input
                                    value={form.data.subtitle_en}
                                    onChange={(e) => form.setData('subtitle_en', e.target.value)}
                                    placeholder="e.g. Up to 40% off selected gear"
                                    className="text-xs"
                                />
                                {form.errors.subtitle_en && <p className="text-[11px] text-destructive">{form.errors.subtitle_en}</p>}
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs">{isRtl ? 'العنوان الفرعي (بالعربية - اختياري)' : 'Subtitle (Arabic - Optional)'}</Label>
                                <Input
                                    dir="rtl"
                                    value={form.data.subtitle_ar}
                                    onChange={(e) => form.setData('subtitle_ar', e.target.value)}
                                    placeholder="مثال: خصومات تصل إلى ٤٠٪"
                                    className="text-xs text-start"
                                />
                                {form.errors.subtitle_ar && <p className="text-[11px] text-destructive">{form.errors.subtitle_ar}</p>}
                            </div>
                        </div>

                        <div className="space-y-1">
                            <ImageUploadField
                                id="banner_img"
                                label={isRtl ? 'صورة البانر' : 'Banner Image URL / File'}
                                value={form.data.image}
                                onChange={(url) => form.setData('image', url)}
                                folder="banners"
                                aspect="banner"
                                error={form.errors.image}
                                required
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="space-y-1 sm:col-span-1">
                                <Label className="text-xs">{isRtl ? 'الرابط الموجه (اختياري)' : 'Link (Optional)'}</Label>
                                <Input
                                    dir="ltr"
                                    value={form.data.link}
                                    onChange={(e) => form.setData('link', e.target.value)}
                                    placeholder="/categories/smartphones"
                                    className="text-xs"
                                />
                                {form.errors.link && <p className="text-[11px] text-destructive">{form.errors.link}</p>}
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs">{isRtl ? 'موضع العرض' : 'Placement'}</Label>
                                <select
                                    value={form.data.position}
                                    onChange={(e) => form.setData('position', e.target.value)}
                                    className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-xs"
                                >
                                    <option value="hero">{isRtl ? 'سلايدر الواجهة الرئيسي' : 'Hero Top Slider'}</option>
                                    <option value="promo_strip">{isRtl ? 'شريط ترويجي عرضي' : 'Promotional Strip'}</option>
                                    <option value="sidebar">{isRtl ? 'مساحة جانبية' : 'Sidebar Feature'}</option>
                                </select>
                                {form.errors.position && <p className="text-[11px] text-destructive">{form.errors.position}</p>}
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs">{isRtl ? 'ترتيب العرض' : 'Display Order'}</Label>
                                <Input
                                    type="number"
                                    min="0"
                                    value={form.data.order}
                                    onChange={(e) => form.setData('order', e.target.value === '' ? 0 : Number(e.target.value))}
                                    className="text-xs"
                                />
                                {form.errors.order && <p className="text-[11px] text-destructive">{form.errors.order}</p>}
                            </div>
                        </div>

                        <DialogFooter className="gap-2 pt-2">
                            <Button type="button" variant="outline" size="sm" onClick={() => setCreateModal(false)} disabled={form.processing}>
                                {isRtl ? 'إلغاء' : 'Cancel'}
                            </Button>
                            <Button type="submit" size="sm" disabled={form.processing} className="font-bold">
                                {form.processing ? (isRtl ? 'جاري الحفظ...' : 'Saving...') : (isRtl ? 'حفظ البانر' : 'Save Banner')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete Banner Confirmation */}
            <Dialog open={deleteTargetId !== null} onOpenChange={(open) => { if (!open && !isDeleting) setDeleteTargetId(null); }}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{isRtl ? 'حذف البانر الترويجي' : 'Delete Banner'}</DialogTitle>
                        <DialogDescription>
                            {isRtl ? 'هل أنت متأكد من حذف هذا البانر نهائياً؟' : 'Are you sure you want to permanently delete this banner?'}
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
