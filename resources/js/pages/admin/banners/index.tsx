import React, { useState } from 'react';
import { Head, useForm, router, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ImageUploadField } from '@/components/image-upload-field';
import {
    ImageIcon,
    Plus,
    Trash2,
    CheckCircle2,
    XCircle,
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
    const { resolveBilingual } = useLocale();
    const [createModal, setCreateModal] = useState(false);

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

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.data.image) {
            toast.error('Please upload or provide an image for the banner.');
            return;
        }

        form.post('/admin/banners', {
            preserveScroll: true,
            onSuccess: () => {
                setCreateModal(false);
                form.reset();
                toast.success('Banner added successfully.');
            },
        });
    };

    const toggleStatus = (id: number) => {
        router.patch(`/admin/banners/${id}/toggle-status`, {}, { preserveScroll: true });
    };

    const handleDelete = (id: number) => {
        if (!confirm('Are you sure you want to delete this banner?')) return;
        router.delete(`/admin/banners/${id}`, { preserveScroll: true });
    };

    return (
        <PanelLayout variant="admin" title="Banner CMS">
            <Head title="Promotional Banners - Admin Console" />

            <div className="space-y-6 max-w-6xl mx-auto pb-12">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <ImageIcon className="size-6 text-primary" />
                            <span>Homepage & Promotional Banners</span>
                        </h1>
                        <p className="text-xs text-muted-foreground mt-1">
                            Manage storefront hero banners, promotional strips, and call-to-action sliders.
                        </p>
                    </div>

                    <Button onClick={() => setCreateModal(true)} size="sm" className="gap-1.5 font-bold shadow-xs">
                        <Plus className="size-4" />
                        <span>Add New Banner</span>
                    </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {banners.length === 0 ? (
                        <div className="col-span-2 py-16 text-center text-muted-foreground bg-card rounded-2xl border border-border/70 p-6">
                            No banners configured. Click Add New Banner to create one.
                        </div>
                    ) : (
                        banners.map((b) => {
                            const title = typeof b.title === 'object' ? resolveBilingual(b.title) : b.title;

                            return (
                                <div
                                    key={b.id}
                                    className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs flex flex-col justify-between"
                                >
                                    <div className="relative aspect-video bg-muted overflow-hidden">
                                        <img src={b.image} alt={title} className="size-full object-cover" />
                                        <div className="absolute top-2 start-2">
                                            <Badge variant="outline" className="bg-black/60 text-white border-none uppercase text-[10px]">
                                                {b.position}
                                            </Badge>
                                        </div>
                                    </div>

                                    <div className="p-4 space-y-2">
                                        <div className="flex items-center justify-between">
                                            <h3 className="font-bold text-sm text-foreground">{title}</h3>
                                            <button
                                                type="button"
                                                onClick={() => toggleStatus(b.id)}
                                                className="cursor-pointer"
                                            >
                                                {b.is_active ? (
                                                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px]">
                                                        Active
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="outline" className="bg-muted text-muted-foreground text-[10px]">
                                                        Hidden
                                                    </Badge>
                                                )}
                                            </button>
                                        </div>

                                        {b.link && (
                                            <a
                                                href={b.link}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-[11px] text-primary hover:underline flex items-center gap-1"
                                            >
                                                <span>{b.link}</span>
                                                <ExternalLink className="size-3" />
                                            </a>
                                        )}

                                        <div className="flex items-center justify-between pt-2 border-t border-border/40 text-[11px] text-muted-foreground">
                                            <span>Display Order: #{b.order}</span>
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                className="h-7 text-xs text-red-500 hover:text-red-700"
                                                onClick={() => handleDelete(b.id)}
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
            {createModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
                    <div className="bg-card w-full max-w-lg rounded-2xl border border-border shadow-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center gap-2 border-b border-border/60 pb-3">
                            <ImageIcon className="size-5 text-primary" />
                            <h2 className="text-base font-bold text-foreground">Add Banner</h2>
                        </div>

                        <form onSubmit={handleCreate} className="space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <Label className="text-xs">Title (English)</Label>
                                    <Input
                                        value={form.data.title_en}
                                        onChange={(e) => form.setData('title_en', e.target.value)}
                                        placeholder="e.g. Summer Tech Festival"
                                        required
                                        className="text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">Title (Arabic)</Label>
                                    <Input
                                        dir="rtl"
                                        value={form.data.title_ar}
                                        onChange={(e) => form.setData('title_ar', e.target.value)}
                                        placeholder="مثال: مهرجان الصيف التقني"
                                        required
                                        className="text-xs"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <ImageUploadField
                                    id="banner_img"
                                    label="Banner Image URL / File"
                                    value={form.data.image}
                                    onChange={(url) => form.setData('image', url)}
                                    folder="banners"
                                    aspect="banner"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <Label className="text-xs">Link (Optional)</Label>
                                    <Input
                                        value={form.data.link}
                                        onChange={(e) => form.setData('link', e.target.value)}
                                        placeholder="/categories/smartphones"
                                        className="text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">Placement</Label>
                                    <select
                                        value={form.data.position}
                                        onChange={(e) => form.setData('position', e.target.value)}
                                        className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-xs"
                                    >
                                        <option value="hero">Hero Top Slider</option>
                                        <option value="promo_strip">Promotional Strip</option>
                                        <option value="sidebar">Sidebar Feature</option>
                                    </select>
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <Button type="button" variant="outline" size="sm" onClick={() => setCreateModal(false)}>
                                    Cancel
                                </Button>
                                <Button type="submit" size="sm" disabled={form.processing} className="font-bold">
                                    {form.processing ? 'Saving...' : 'Save Banner'}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </PanelLayout>
    );
}
