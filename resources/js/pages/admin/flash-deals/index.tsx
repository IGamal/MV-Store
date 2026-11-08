import React, { useState } from 'react';
import { Head, useForm, router, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Flame,
    Plus,
    Trash2,
    CheckCircle2,
    XCircle,
    Clock,
    Zap,
    Package,
} from 'lucide-react';
import { toast } from 'sonner';

interface FlashDealItem {
    id: number;
    title: { en: string; ar: string } | string;
    slug: string;
    discount_percentage: string | number;
    starts_at: string;
    ends_at: string;
    is_active: boolean;
    products_count: number;
}

interface AdminFlashDealsProps {
    flashDeals: FlashDealItem[];
    products: Array<{
        id: number;
        name: { en: string; ar: string } | string;
        price: string | number;
        thumbnail?: string | null;
    }>;
}

export default function AdminFlashDeals({ flashDeals = [], products = [] }: AdminFlashDealsProps) {
    const { resolveBilingual } = useLocale();
    const [createModal, setCreateModal] = useState(false);

    const form = useForm({
        title_en: '',
        title_ar: '',
        discount_percentage: '20',
        starts_at: new Date().toISOString().slice(0, 16),
        ends_at: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 16),
        product_ids: [] as number[],
    });

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        if (form.data.product_ids.length === 0) {
            toast.error('Select at least one product for this flash deal.');
            return;
        }

        form.post('/admin/flash-deals', {
            preserveScroll: true,
            onSuccess: () => {
                setCreateModal(false);
                form.reset();
                toast.success('Flash deal created successfully.');
            },
        });
    };

    const toggleStatus = (id: number) => {
        router.patch(`/admin/flash-deals/${id}/toggle-status`, {}, { preserveScroll: true });
    };

    const handleDelete = (id: number) => {
        if (!confirm('Are you sure you want to delete this flash deal?')) return;
        router.delete(`/admin/flash-deals/${id}`, { preserveScroll: true });
    };

    const toggleProductSelection = (id: number) => {
        const current = [...form.data.product_ids];
        const idx = current.indexOf(id);
        if (idx > -1) {
            current.splice(idx, 1);
        } else {
            current.push(id);
        }
        form.setData('product_ids', current);
    };

    return (
        <PanelLayout variant="admin" title="Flash Deals">
            <Head title="Flash Deals - Admin Console" />

            <div className="space-y-6 max-w-6xl mx-auto pb-12">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <Flame className="size-6 text-red-500" />
                            <span>Flash Deals & Timed Promotions</span>
                        </h1>
                        <p className="text-xs text-muted-foreground mt-1">
                            Configure limited-time flash discount events across multiple vendors with live countdown clocks.
                        </p>
                    </div>

                    <Button onClick={() => setCreateModal(true)} size="sm" className="gap-1.5 font-bold shadow-xs">
                        <Plus className="size-4" />
                        <span>Create Flash Deal</span>
                    </Button>
                </div>

                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <table className="w-full text-xs text-start">
                        <thead className="bg-muted/40 border-b border-border/60 text-muted-foreground font-semibold uppercase text-[11px]">
                            <tr>
                                <th className="py-3 px-4 text-start">Event Title</th>
                                <th className="py-3 px-4 text-center">Discount</th>
                                <th className="py-3 px-4 text-center">Catalog Items</th>
                                <th className="py-3 px-4 text-center">Active Window</th>
                                <th className="py-3 px-4 text-center">Status</th>
                                <th className="py-3 px-4 text-end">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {flashDeals.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="py-12 text-center text-muted-foreground">
                                        No flash deals configured yet. Click Create Flash Deal to launch one.
                                    </td>
                                </tr>
                            ) : (
                                flashDeals.map((deal) => {
                                    const title = typeof deal.title === 'object' ? resolveBilingual(deal.title) : deal.title;

                                    return (
                                        <tr key={deal.id} className="hover:bg-muted/20 transition-colors">
                                            <td className="py-3.5 px-4 font-bold text-foreground">
                                                {title}
                                            </td>
                                            <td className="py-3.5 px-4 text-center font-extrabold text-red-600">
                                                {Number(deal.discount_percentage)}% OFF
                                            </td>
                                            <td className="py-3.5 px-4 text-center font-bold">
                                                {deal.products_count} items
                                            </td>
                                            <td className="py-3.5 px-4 text-center text-muted-foreground text-[11px]">
                                                {new Date(deal.starts_at).toLocaleDateString()} – {new Date(deal.ends_at).toLocaleDateString()}
                                            </td>
                                            <td className="py-3.5 px-4 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() => toggleStatus(deal.id)}
                                                    className="cursor-pointer"
                                                >
                                                    {deal.is_active ? (
                                                        <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-bold">
                                                            Active
                                                        </Badge>
                                                    ) : (
                                                        <Badge variant="outline" className="bg-muted text-muted-foreground">
                                                            Inactive
                                                        </Badge>
                                                    )}
                                                </button>
                                            </td>
                                            <td className="py-3.5 px-4 text-end">
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className="h-7 text-xs text-red-500 hover:text-red-700"
                                                    onClick={() => handleDelete(deal.id)}
                                                >
                                                    <Trash2 className="size-3.5" />
                                                </Button>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Create Flash Deal Modal */}
            {createModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
                    <div className="bg-card w-full max-w-xl rounded-2xl border border-border shadow-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center gap-2 border-b border-border/60 pb-3">
                            <Flame className="size-5 text-red-500" />
                            <h2 className="text-base font-bold text-foreground">Launch New Flash Deal</h2>
                        </div>

                        <form onSubmit={handleCreate} className="space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <Label className="text-xs">Title (English)</Label>
                                    <Input
                                        value={form.data.title_en}
                                        onChange={(e) => form.setData('title_en', e.target.value)}
                                        placeholder="e.g. Mega Weekend Flash Sale"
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
                                        placeholder="مثال: تخفيضات عطلة نهاية الأسبوع"
                                        required
                                        className="text-xs"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-3">
                                <div className="space-y-1">
                                    <Label className="text-xs">Discount %</Label>
                                    <Input
                                        type="number"
                                        min="1"
                                        max="90"
                                        value={form.data.discount_percentage}
                                        onChange={(e) => form.setData('discount_percentage', e.target.value)}
                                        required
                                        className="text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">Starts At</Label>
                                    <Input
                                        type="datetime-local"
                                        value={form.data.starts_at}
                                        onChange={(e) => form.setData('starts_at', e.target.value)}
                                        required
                                        className="text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">Ends At</Label>
                                    <Input
                                        type="datetime-local"
                                        value={form.data.ends_at}
                                        onChange={(e) => form.setData('ends_at', e.target.value)}
                                        required
                                        className="text-xs"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label className="text-xs">Included Products ({form.data.product_ids.length} selected)</Label>
                                <div className="max-h-48 overflow-y-auto border border-border/60 rounded-xl p-2 divide-y divide-border/40 text-xs">
                                    {products.map((p) => {
                                        const isChecked = form.data.product_ids.includes(p.id);
                                        const pName = typeof p.name === 'object' ? resolveBilingual(p.name) : p.name;

                                        return (
                                            <label
                                                key={p.id}
                                                className="flex items-center gap-2 p-2 hover:bg-muted/40 cursor-pointer rounded-lg"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={isChecked}
                                                    onChange={() => toggleProductSelection(p.id)}
                                                    className="rounded border-input text-primary focus:ring-primary size-4"
                                                />
                                                <span className="font-semibold text-foreground flex-1 truncate">{pName}</span>
                                                <span className="font-mono text-muted-foreground">${Number(p.price).toFixed(2)}</span>
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <Button type="button" variant="outline" size="sm" onClick={() => setCreateModal(false)}>
                                    Cancel
                                </Button>
                                <Button type="submit" size="sm" disabled={form.processing} className="font-bold">
                                    {form.processing ? 'Creating...' : 'Launch Flash Deal'}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </PanelLayout>
    );
}
