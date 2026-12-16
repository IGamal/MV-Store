import { useState } from 'react';
import { Head, Link, useForm, router } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    MapPin,
    Plus,
    Edit2,
    Trash2,
    Check,
    CheckCircle2,
    Phone,
    Globe,
    Building2,
    ChevronRight,
    ChevronLeft,
} from 'lucide-react';

interface AddressData {
    id: number;
    user_id: number;
    type: 'shipping' | 'billing';
    full_name: string;
    phone: string;
    country: string;
    city: string;
    district?: string | null;
    street_address: string;
    postal_code?: string | null;
    is_default: boolean;
    created_at: string;
}

interface AddressesProps {
    addresses: AddressData[];
}

export default function AddressesIndex({ addresses = [] }: AddressesProps) {
    const { t, isRtl } = useLocale();
    const ArrowIcon = isRtl ? ChevronLeft : ChevronRight;

    // Modal state
    const [modalOpen, setModalOpen] = useState(false);
    const [editingAddress, setEditingAddress] = useState<AddressData | null>(null);

    // Delete modal state
    const [deleteId, setDeleteId] = useState<number | null>(null);
    const [settingDefaultId, setSettingDefaultId] = useState<number | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const form = useForm({
        type: 'shipping' as 'shipping' | 'billing',
        full_name: '',
        phone: '',
        country: 'United States',
        city: '',
        district: '',
        street_address: '',
        postal_code: '',
        is_default: false,
    });

    const openCreateModal = () => {
        setEditingAddress(null);
        form.clearErrors();
        form.setData({
            type: 'shipping',
            full_name: '',
            phone: '',
            country: 'United States',
            city: '',
            district: '',
            street_address: '',
            postal_code: '',
            is_default: addresses.length === 0,
        });
        setModalOpen(true);
    };

    const openEditModal = (addr: AddressData) => {
        setEditingAddress(addr);
        form.clearErrors();
        form.setData({
            type: addr.type,
            full_name: addr.full_name,
            phone: addr.phone,
            country: addr.country,
            city: addr.city,
            district: addr.district || '',
            street_address: addr.street_address,
            postal_code: addr.postal_code || '',
            is_default: addr.is_default,
        });
        setModalOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingAddress) {
            form.put(`/addresses/${editingAddress.id}`, {
                onSuccess: (page: any) => {
                    if (!page?.props?.flash?.error) setModalOpen(false);
                },
                onError: () => toast.error(isRtl ? 'يرجى التحقق من الحقول المدخلة.' : 'Please check the address fields.'),
            });
        } else {
            form.post('/addresses', {
                onSuccess: (page: any) => {
                    if (!page?.props?.flash?.error) setModalOpen(false);
                },
                onError: () => toast.error(isRtl ? 'يرجى التحقق من الحقول المدخلة.' : 'Please check the address fields.'),
            });
        }
    };

    const handleSetDefault = (id: number) => {
        if (settingDefaultId !== null) return;
        setSettingDefaultId(id);
        router.patch(
            `/addresses/${id}/default`,
            {},
            {
                preserveScroll: true,
                onError: () => toast.error(isRtl ? 'تعذّر تعيين العنوان كافتراضي.' : 'Failed to update default address.'),
                onFinish: () => setSettingDefaultId(null),
            }
        );
    };

    const handleDelete = () => {
        if (!deleteId || isDeleting) return;
        setIsDeleting(true);
        router.delete(`/addresses/${deleteId}`, {
            preserveScroll: true,
            onSuccess: () => setDeleteId(null),
            onError: () => toast.error(isRtl ? 'تعذّر حذف العنوان.' : 'Failed to delete address.'),
            onFinish: () => setIsDeleting(false),
        });
    };

    return (
        <StorefrontLayout>
            <Head title={`${t('addresses.title')} | MV-Store`} />

            {/* Breadcrumb Navigation */}
            <nav className="bg-muted/30 border-b border-border/60 py-3.5 text-xs">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center gap-2 text-muted-foreground">
                    <Link href="/" className="hover:text-foreground transition-colors font-medium">
                        {t('nav.home')}
                    </Link>
                    <ArrowIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
                    <span className="font-semibold text-foreground">{t('addresses.title')}</span>
                </div>
            </nav>

            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-border/60">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2.5">
                            <MapPin className="size-7 text-primary" />
                            <span>{t('addresses.title')}</span>
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {t('addresses.subtitle')}
                        </p>
                    </div>

                    <Button onClick={openCreateModal} className="rounded-full gap-2 text-xs font-semibold shadow-xs cursor-pointer">
                        <Plus className="size-4" />
                        <span>{t('addresses.add_new')}</span>
                    </Button>
                </div>

                {/* Addresses Grid or Empty State */}
                {addresses.length === 0 ? (
                    <div className="mt-10 rounded-3xl border border-dashed border-border/80 bg-card p-12 text-center shadow-xs">
                        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-4">
                            <MapPin className="size-8" />
                        </div>
                        <h3 className="text-lg font-bold text-foreground">
                            {t('addresses.empty')}
                        </h3>
                        <p className="mt-2 text-sm text-muted-foreground max-w-md mx-auto">
                            {t('addresses.empty_desc')}
                        </p>
                        <div className="mt-6">
                            <Button onClick={openCreateModal} className="rounded-full gap-2 px-6 shadow-sm cursor-pointer">
                                <Plus className="size-4" />
                                <span>{t('addresses.add_new')}</span>
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {addresses.map((addr) => (
                            <div
                                key={addr.id}
                                className={`rounded-2xl border bg-card p-6 shadow-xs flex flex-col justify-between transition-all hover:shadow-md ${
                                    addr.is_default
                                        ? 'border-emerald-500/50 ring-1 ring-emerald-500/20'
                                        : 'border-border/80'
                                }`}
                            >
                                <div>
                                    {/* Top Badges */}
                                    <div className="flex items-center justify-between gap-2 mb-4">
                                        <div className="flex items-center gap-2">
                                            <Badge
                                                variant="outline"
                                                className="capitalize text-[11px] font-semibold bg-muted/50 border-border/80"
                                            >
                                                {addr.type === 'shipping'
                                                    ? t('addresses.type_shipping')
                                                    : t('addresses.type_billing')}
                                            </Badge>
                                            {addr.is_default && (
                                                <Badge
                                                    variant="outline"
                                                    className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 gap-1 text-[11px] font-bold"
                                                >
                                                    <CheckCircle2 className="size-3" />
                                                    <span>{t('addresses.default_badge')}</span>
                                                </Badge>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-1">
                                            <button
                                                type="button"
                                                onClick={() => openEditModal(addr)}
                                                className="p-2 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors cursor-pointer"
                                                title={t('addresses.edit')}
                                                aria-label={t('addresses.edit')}
                                            >
                                                <Edit2 className="size-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setDeleteId(addr.id)}
                                                className="p-2 text-muted-foreground hover:text-red-600 rounded-lg hover:bg-red-500/10 transition-colors cursor-pointer"
                                                title={t('addresses.delete')}
                                                aria-label={t('addresses.delete')}
                                            >
                                                <Trash2 className="size-4" />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Address Details */}
                                    <h3 className="font-bold text-foreground text-base mb-1">
                                        {addr.full_name}
                                    </h3>

                                    <div className="space-y-1 text-xs text-muted-foreground">
                                        <p className="flex items-center gap-2">
                                            <Phone className="size-3.5 text-muted-foreground/70 shrink-0" />
                                            <span dir="ltr">{addr.phone}</span>
                                        </p>
                                        <p className="mt-2 text-foreground/90 font-medium leading-relaxed">
                                            {addr.street_address}
                                        </p>
                                        <p className="flex items-center gap-1.5">
                                            <Building2 className="size-3.5 text-muted-foreground/70 shrink-0" />
                                            <span>
                                                {[addr.district, addr.city].filter(Boolean).join(', ')}
                                            </span>
                                        </p>
                                        <p className="flex items-center gap-1.5">
                                            <Globe className="size-3.5 text-muted-foreground/70 shrink-0" />
                                            <span>{addr.country}</span>
                                            {addr.postal_code && (
                                                <span className="font-mono text-muted-foreground">
                                                    ({addr.postal_code})
                                                </span>
                                            )}
                                        </p>
                                    </div>
                                </div>

                                {/* Set as default action */}
                                {!addr.is_default && (
                                    <div className="mt-5 pt-4 border-t border-border/60">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            disabled={settingDefaultId === addr.id}
                                            onClick={() => handleSetDefault(addr.id)}
                                            className="w-full justify-center text-xs text-muted-foreground hover:text-foreground rounded-xl gap-1.5 h-8 cursor-pointer"
                                        >
                                            <Check className="size-3.5" />
                                            <span>{t('addresses.set_default')}</span>
                                        </Button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Create / Edit Modal Dialog */}
            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="sm:max-w-lg rounded-3xl p-6 bg-card border-border/80">
                    <DialogHeader>
                        <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                            <MapPin className="size-5 text-primary" />
                            <span>
                                {editingAddress ? t('addresses.edit') : t('addresses.add_new')}
                            </span>
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground">
                            {t('addresses.subtitle')}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4 py-2">
                        {/* Address Type */}
                        <div>
                            <Label className="text-xs font-semibold text-foreground mb-1.5 block">
                                {isRtl ? 'نوع العنوان' : 'Address Type'}
                            </Label>
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={() => form.setData('type', 'shipping')}
                                    className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                                        form.data.type === 'shipping'
                                            ? 'border-primary bg-primary/10 text-primary'
                                            : 'border-border/70 text-muted-foreground hover:border-border'
                                    }`}
                                >
                                    {t('addresses.type_shipping')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => form.setData('type', 'billing')}
                                    className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                                        form.data.type === 'billing'
                                            ? 'border-primary bg-primary/10 text-primary'
                                            : 'border-border/70 text-muted-foreground hover:border-border'
                                    }`}
                                >
                                    {t('addresses.type_billing')}
                                </button>
                            </div>
                            {form.errors.type && (
                                <p className="text-[11px] text-red-500 mt-1">{form.errors.type}</p>
                            )}
                        </div>

                        {/* Full Name & Phone */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <Label className="text-xs font-semibold text-foreground mb-1 block">
                                    {t('addresses.full_name')} *
                                </Label>
                                <Input
                                    value={form.data.full_name}
                                    onChange={(e) => form.setData('full_name', e.target.value)}
                                    placeholder={isRtl ? 'مثال: محمد أحمد' : 'e.g. John Doe'}
                                    required
                                    className="h-9 text-xs rounded-xl"
                                />
                                {form.errors.full_name && (
                                    <p className="text-[11px] text-red-500 mt-1">
                                        {form.errors.full_name}
                                    </p>
                                )}
                            </div>

                            <div>
                                <Label className="text-xs font-semibold text-foreground mb-1 block">
                                    {t('addresses.phone')} *
                                </Label>
                                <Input
                                    type="tel"
                                    dir="ltr"
                                    value={form.data.phone}
                                    onChange={(e) => form.setData('phone', e.target.value)}
                                    placeholder={isRtl ? '+966 50 123 4567' : '+1 555-0199'}
                                    required
                                    className="h-9 text-xs rounded-xl"
                                />
                                {form.errors.phone && (
                                    <p className="text-[11px] text-red-500 mt-1">
                                        {form.errors.phone}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Street Address */}
                        <div>
                            <Label className="text-xs font-semibold text-foreground mb-1 block">
                                {t('addresses.street')} *
                            </Label>
                            <Textarea
                                value={form.data.street_address}
                                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                                    form.setData('street_address', e.target.value)
                                }
                                placeholder={isRtl ? 'شارع الملك فهد، مبنى 40' : '123 Market St, Suite 400'}
                                required
                                rows={2}
                                className="text-xs rounded-xl"
                            />
                            {form.errors.street_address && (
                                <p className="text-[11px] text-red-500 mt-1">
                                    {form.errors.street_address}
                                </p>
                            )}
                        </div>

                        {/* City & District */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <Label className="text-xs font-semibold text-foreground mb-1 block">
                                    {t('addresses.city')} *
                                </Label>
                                <Input
                                    value={form.data.city}
                                    onChange={(e) => form.setData('city', e.target.value)}
                                    placeholder={isRtl ? 'الرياض' : 'New York'}
                                    required
                                    className="h-9 text-xs rounded-xl"
                                />
                                {form.errors.city && (
                                    <p className="text-[11px] text-red-500 mt-1">{form.errors.city}</p>
                                )}
                            </div>

                            <div>
                                <Label className="text-xs font-semibold text-foreground mb-1 block">
                                    {t('addresses.district')}
                                </Label>
                                <Input
                                    value={form.data.district}
                                    onChange={(e) => form.setData('district', e.target.value)}
                                    placeholder={isRtl ? 'العليا' : 'Manhattan'}
                                    className="h-9 text-xs rounded-xl"
                                />
                                {form.errors.district && (
                                    <p className="text-[11px] text-red-500 mt-1">{form.errors.district}</p>
                                )}
                            </div>
                        </div>

                        {/* Country & Postal Code */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <Label className="text-xs font-semibold text-foreground mb-1 block">
                                    {t('addresses.country')} *
                                </Label>
                                <Input
                                    value={form.data.country}
                                    onChange={(e) => form.setData('country', e.target.value)}
                                    placeholder={isRtl ? 'المملكة العربية السعودية' : 'United States'}
                                    required
                                    className="h-9 text-xs rounded-xl"
                                />
                                {form.errors.country && (
                                    <p className="text-[11px] text-red-500 mt-1">{form.errors.country}</p>
                                )}
                            </div>

                            <div>
                                <Label className="text-xs font-semibold text-foreground mb-1 block">
                                    {t('addresses.postal_code')}
                                </Label>
                                <Input
                                    value={form.data.postal_code}
                                    onChange={(e) => form.setData('postal_code', e.target.value)}
                                    placeholder={isRtl ? '12211' : '10001'}
                                    className="h-9 text-xs rounded-xl"
                                />
                                {form.errors.postal_code && (
                                    <p className="text-[11px] text-red-500 mt-1">{form.errors.postal_code}</p>
                                )}
                            </div>
                        </div>

                        {/* Is Default Checkbox */}
                        <div className="flex items-center gap-2 pt-2">
                            <input
                                type="checkbox"
                                id="is_default"
                                checked={form.data.is_default}
                                disabled={Boolean(editingAddress?.is_default)}
                                onChange={(e) => form.setData('is_default', e.target.checked)}
                                className="size-4 rounded text-primary focus:ring-primary border-border/80 cursor-pointer disabled:opacity-60"
                            />
                            <Label
                                htmlFor="is_default"
                                className="text-xs font-medium text-foreground cursor-pointer"
                            >
                                {t('addresses.make_default')}
                            </Label>
                        </div>
                        {form.errors.is_default && (
                            <p className="text-[11px] text-red-500">{form.errors.is_default}</p>
                        )}

                        <DialogFooter className="pt-4 gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setModalOpen(false)}
                                className="rounded-xl text-xs"
                            >
                                {t('action.cancel')}
                            </Button>
                            <Button
                                type="submit"
                                disabled={form.processing}
                                className="rounded-xl text-xs font-semibold shadow-xs"
                            >
                                {editingAddress ? t('action.save') : t('addresses.add_new')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
                <DialogContent className="sm:max-w-md rounded-3xl p-6 bg-card border-border/80">
                    <DialogHeader>
                        <DialogTitle className="text-base font-bold text-foreground">
                            {t('addresses.delete')}
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground mt-2">
                            {t('addresses.delete_confirm')}
                        </DialogDescription>
                    </DialogHeader>

                    <DialogFooter className="mt-4 gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDeleteId(null)}
                            className="rounded-xl text-xs"
                        >
                            {t('action.cancel')}
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={isDeleting}
                            onClick={handleDelete}
                            className="rounded-xl text-xs font-semibold"
                        >
                            {isDeleting ? (isRtl ? 'جاري الحذف...' : 'Deleting...') : t('addresses.delete')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </StorefrontLayout>
    );
}
