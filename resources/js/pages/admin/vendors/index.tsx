import { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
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
import { UserPlus, Users, Store, Mail, Phone } from 'lucide-react';
import { toast } from 'sonner';

interface VendorItem {
    id: number;
    name: string;
    email: string;
    phone?: string | null;
    is_active: boolean;
    created_at: string;
    orders_count: number;
    store?: {
        id: number;
        name: { en: string; ar: string };
        status: string;
        balance: string;
    } | null;
}

export default function AdminVendors({ vendors = [] }: { vendors: VendorItem[] }) {
    const { t, resolveBilingual, isRtl } = useLocale();
    const { format } = useCurrency();
    const [modalOpen, setModalOpen] = useState(false);

    const { sortedItems, sortKey, sortDirection, handleSort } = useTableSort<VendorItem>(vendors, {
        defaultKey: 'created_at',
        defaultDirection: 'desc',
        selectors: {
            created_at: (v) => (v.created_at ? new Date(v.created_at).getTime() : v.id),
            'store.name': (v) => (v.store ? resolveBilingual(v.store.name) : ''),
            'store.balance': (v) => (v.store ? Number(v.store.balance) : 0),
            'store.status': (v) => v.store?.status ?? '',
        },
    });

    const form = useForm({
        name: '',
        email: '',
        phone: '',
        password: '',
        store_name_en: '',
        store_name_ar: '',
        commission_rate: 10.0,
    });

    const openCreate = () => {
        form.reset();
        form.clearErrors();
        setModalOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/admin/vendors', {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (!page?.props?.flash?.error) {
                    setModalOpen(false);
                    form.reset();
                    toast.success(isRtl ? 'تمت إضافة التاجر والمتجر بنجاح.' : 'Vendor account created successfully.');
                }
            },
            onError: () => toast.error(isRtl ? 'فشل إنشاء حساب التاجر. يرجى مراجعة الحقول.' : 'Failed to create vendor. Please review fields.'),
        });
    };

    return (
        <PanelLayout variant="admin" title={isRtl ? 'إدارة التجار' : 'Vendors Management'}>
            <Head title={isRtl ? 'التجار - لوحة الإدارة' : 'Vendors - Admin Console'} />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <Users className="size-6 text-primary" />
                            <span>{t('panel.vendors')}</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            {isRtl
                                ? 'إدارة جميع حسابات التجار المستقلين وإضافة بائعين ومتاجر جديدة.'
                                : 'Manage all independent vendor accounts and onboard new seller merchants.'}
                        </p>
                    </div>

                    <Button onClick={openCreate} className="gap-1.5 font-semibold shadow-xs cursor-pointer">
                        <UserPlus className="size-4" />
                        <span>{t('action.add_vendor')}</span>
                    </Button>
                </div>

                {/* Table */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-start">
                            <thead className="bg-muted/50 border-b border-border/70 text-muted-foreground font-semibold uppercase tracking-wider text-[11px]">
                                <tr>
                                    <SortableHeader
                                        sortKey="name"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        {isRtl ? 'حساب التاجر' : 'Vendor Merchant'}
                                    </SortableHeader>
                                    <SortableHeader
                                        sortKey="email"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        {isRtl ? 'معلومات الاتصال' : 'Contact Info'}
                                    </SortableHeader>
                                    <SortableHeader
                                        sortKey="store.name"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        {isRtl ? 'المتجر المرتبط' : 'Assigned Store'}
                                    </SortableHeader>
                                    <SortableHeader
                                        sortKey="store.balance"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        {isRtl ? 'رصيد المتجر' : 'Store Balance'}
                                    </SortableHeader>
                                    <SortableHeader
                                        sortKey="store.status"
                                        currentKey={sortKey}
                                        currentDirection={sortDirection}
                                        onSort={handleSort}
                                    >
                                        {isRtl ? 'حالة المتجر' : 'Store Status'}
                                    </SortableHeader>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {sortedItems.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="py-8 text-center text-muted-foreground">
                                            {isRtl ? 'لم يتم إنشاء أي حسابات تجار حتى الآن.' : 'No vendor accounts created yet.'}
                                        </td>
                                    </tr>
                                ) : (
                                    sortedItems.map((v) => (
                                        <tr key={v.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-3 px-4 font-semibold text-foreground">
                                                <div className="flex items-center gap-2.5">
                                                    <div className="size-8 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-xs">
                                                        {v.name.charAt(0)}
                                                    </div>
                                                    <div>
                                                        <div>{v.name}</div>
                                                        <div className="text-[11px] text-muted-foreground font-normal">
                                                            {isRtl ? 'المعرّف #' : 'ID #'}{v.id}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3 px-4">
                                                <div className="flex flex-col gap-0.5 text-muted-foreground">
                                                    <span className="flex items-center gap-1.5">
                                                        <Mail className="size-3 text-primary" />
                                                        <span>{v.email}</span>
                                                    </span>
                                                    {v.phone && (
                                                        <span className="flex items-center gap-1.5 text-[11px]">
                                                            <Phone className="size-3" />
                                                            <span dir="ltr" className="inline-block">{v.phone}</span>
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-3 px-4">
                                                {v.store ? (
                                                    <span className="font-semibold text-foreground flex items-center gap-1.5">
                                                        <Store className="size-3.5 text-primary" />
                                                        <span>{resolveBilingual(v.store.name, isRtl ? 'متجر' : 'Store')}</span>
                                                    </span>
                                                ) : (
                                                    <span className="text-muted-foreground">{isRtl ? 'لا يوجد متجر مرتبط' : 'No store linked'}</span>
                                                )}
                                            </td>
                                            <td className="py-3 px-4 font-bold text-foreground">
                                                {v.store ? format(v.store.balance) : format(0)}
                                            </td>
                                            <td className="py-3 px-4">
                                                <span
                                                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                                                        v.store?.status === 'approved'
                                                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                                            : v.store?.status === 'suspended' || v.store?.status === 'blocked' || v.store?.status === 'rejected'
                                                            ? 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
                                                            : v.store?.status === 'pending'
                                                            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                                            : 'bg-muted text-muted-foreground border border-border'
                                                    }`}
                                                >
                                                    {v.store?.status === 'approved'
                                                        ? (isRtl ? 'معتمد' : 'Approved')
                                                        : v.store?.status === 'suspended' || v.store?.status === 'blocked'
                                                        ? (isRtl ? 'موقوف' : 'Suspended')
                                                        : v.store?.status === 'rejected'
                                                        ? (isRtl ? 'مرفوض' : 'Rejected')
                                                        : v.store?.status === 'pending'
                                                        ? (isRtl ? 'قيد المراجعة' : 'Pending Review')
                                                        : (isRtl ? 'بدون متجر' : 'No Store')}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Create Vendor & Store Modal */}
            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>{t('action.add_vendor')}</DialogTitle>
                        <DialogDescription>
                            {isRtl
                                ? 'إنشاء حساب تاجر جديد إلى جانب متجره المبدئي ثنائي اللغة.'
                                : 'Create a new vendor seller account along with their initial bilingual storefront.'}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="v_name">{t('auth.name')}</Label>
                                <Input
                                    id="v_name"
                                    value={form.data.name}
                                    onChange={(e) => form.setData('name', e.target.value)}
                                    placeholder={isRtl ? 'مثال: طارق منصور' : 'e.g. Tariq Mansoor'}
                                    required
                                />
                                {form.errors.name && (
                                    <p className="text-[11px] text-destructive">{form.errors.name}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="v_email">{t('auth.email')}</Label>
                                <Input
                                    id="v_email"
                                    type="email"
                                    value={form.data.email}
                                    onChange={(e) => form.setData('email', e.target.value)}
                                    placeholder="vendor@example.com"
                                    required
                                />
                                {form.errors.email && (
                                    <p className="text-[11px] text-destructive">{form.errors.email}</p>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="v_phone">{isRtl ? 'رقم الهاتف (اختياري)' : 'Phone Number (Optional)'}</Label>
                                <Input
                                    id="v_phone"
                                    type="tel"
                                    dir="ltr"
                                    value={form.data.phone}
                                    onChange={(e) => form.setData('phone', e.target.value)}
                                    placeholder="+966500000000"
                                />
                                {form.errors.phone && (
                                    <p className="text-[11px] text-destructive">{form.errors.phone}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="v_password">{t('auth.password')}</Label>
                                <Input
                                    id="v_password"
                                    type="password"
                                    value={form.data.password}
                                    onChange={(e) => form.setData('password', e.target.value)}
                                    placeholder="••••••••"
                                    required
                                />
                                {form.errors.password && (
                                    <p className="text-[11px] text-destructive">{form.errors.password}</p>
                                )}
                            </div>
                        </div>

                        <div className="pt-2 border-t border-border">
                            <div className="text-xs font-semibold uppercase text-muted-foreground mb-3">
                                {isRtl ? 'بيانات المتجر المبدئية (ثنائية اللغة)' : 'Initial Store Information (Bilingual)'}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="st_name_en">{isRtl ? 'اسم المتجر (بالإنجليزية)' : 'Store Title (English)'}</Label>
                                    <Input
                                        id="st_name_en"
                                        value={form.data.store_name_en}
                                        onChange={(e) => form.setData('store_name_en', e.target.value)}
                                        placeholder="e.g. Apex Electronics"
                                        required
                                    />
                                    {form.errors.store_name_en && (
                                        <p className="text-[11px] text-destructive">{form.errors.store_name_en}</p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="st_name_ar">{isRtl ? 'اسم المتجر (بالعربية)' : 'Store Title (Arabic)'}</Label>
                                    <Input
                                        id="st_name_ar"
                                        dir="rtl"
                                        value={form.data.store_name_ar}
                                        onChange={(e) => form.setData('store_name_ar', e.target.value)}
                                        placeholder="مثال: إلكترونيات القمة"
                                        required
                                    />
                                    {form.errors.store_name_ar && (
                                        <p className="text-[11px] text-destructive">{form.errors.store_name_ar}</p>
                                    )}
                                </div>
                            </div>
                        </div>

                        <DialogFooter className="pt-2">
                            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                                {t('action.cancel')}
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {t('action.save')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </PanelLayout>
    );
}
