import { useState, useEffect } from 'react';
import { Head, useForm, router, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ImageUploadField } from '@/components/image-upload-field';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Store as StoreIcon,
    Plus,
    Edit2,
    Trash2,
    Save,
    ExternalLink,
    Mail,
    Phone,
    MapPin,
    Package,
    DollarSign,
    CheckCircle2,
    Clock,
    AlertCircle,
    Loader2,
} from 'lucide-react';
import { toast } from 'sonner';

interface StoreData {
    id: number;
    name: { en: string; ar: string };
    slug: string;
    description?: { en: string; ar: string };
    email?: string | null;
    phone?: string | null;
    address?: string | null;
    logo?: string | null;
    banner?: string | null;
    status: string;
    commission_rate: string | number;
    balance: string | number;
    flat_shipping_rate?: string | number;
    free_shipping_threshold?: string | number | null;
    products_count?: number;
    created_at?: string;
}

interface VendorStoreProps {
    stores: StoreData[];
    store?: StoreData | null;
}

export default function VendorStoreIndex({ stores = [], store }: VendorStoreProps) {
    const { t, resolveBilingual, isRtl } = useLocale();
    const { format } = useCurrency();
    const [createModalOpen, setCreateModalOpen] = useState(false);
    const [editingStore, setEditingStore] = useState<StoreData | null>(null);
    const [deletingStore, setDeletingStore] = useState<StoreData | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            if (params.get('action') === 'create') {
                setCreateModalOpen(true);
            }
        }
    }, []);

    const sortedStores = [...stores].sort((a, b) => {
        const timeA = a.created_at ? new Date(a.created_at).getTime() : a.id;
        const timeB = b.created_at ? new Date(b.created_at).getTime() : b.id;
        return timeB - timeA;
    });

    // Form for creating a new store
    const createForm = useForm({
        name_en: '',
        name_ar: '',
        slug: '',
        description_en: '',
        description_ar: '',
        email: '',
        phone: '',
        address: '',
        logo: '',
        banner: '',
        flat_shipping_rate: '0.00',
        free_shipping_threshold: '',
    });

    // Form for editing an existing store
    const editForm = useForm({
        name_en: '',
        name_ar: '',
        description_en: '',
        description_ar: '',
        email: '',
        phone: '',
        address: '',
        logo: '',
        banner: '',
        flat_shipping_rate: '0.00',
        free_shipping_threshold: '',
    });

    const openEditModal = (targetStore: StoreData) => {
        setEditingStore(targetStore);
        editForm.clearErrors();
        editForm.setData({
            name_en: targetStore.name?.en || '',
            name_ar: targetStore.name?.ar || '',
            description_en: targetStore.description?.en || '',
            description_ar: targetStore.description?.ar || '',
            email: targetStore.email || '',
            phone: targetStore.phone || '',
            address: targetStore.address || '',
            logo: targetStore.logo || '',
            banner: targetStore.banner || '',
            flat_shipping_rate: targetStore.flat_shipping_rate !== undefined ? String(targetStore.flat_shipping_rate) : '0.00',
            free_shipping_threshold: targetStore.free_shipping_threshold !== null && targetStore.free_shipping_threshold !== undefined ? String(targetStore.free_shipping_threshold) : '',
        });
    };

    const handleCreateSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        createForm.post('/vendor/stores', {
            onSuccess: (p: any) => {
                if (!p?.props?.flash?.error) {
                    setCreateModalOpen(false);
                    createForm.reset();
                }
            },
            onError: () => toast.error(isRtl ? 'يرجى التحقق من بيانات المتجر.' : 'Please verify the storefront details.'),
        });
    };

    const handleEditSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingStore) return;
        editForm.put(`/vendor/stores/${editingStore.id}`, {
            onSuccess: (p: any) => {
                if (!p?.props?.flash?.error) {
                    setEditingStore(null);
                }
            },
            onError: () => toast.error(isRtl ? 'يرجى التحقق من بيانات المتجر.' : 'Please verify the storefront details.'),
        });
    };

    const handleDeleteStore = (targetStore: StoreData) => {
        setDeletingStore(targetStore);
    };

    const confirmDeleteStore = () => {
        if (!deletingStore || isDeleting) return;
        setIsDeleting(true);
        router.delete(`/vendor/stores/${deletingStore.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setDeletingStore(null);
            },
            onError: (err) => {
                const msg = Object.values(err)[0] as string;
                if (msg) toast.error(msg);
            },
            onFinish: () => {
                setIsDeleting(false);
                setDeletingStore(null);
            },
        });
    };

    const statusLabels: Record<string, { en: string; ar: string }> = {
        approved: { en: 'Approved', ar: 'معتمد' },
        pending: { en: 'Pending Review', ar: 'قيد المراجعة' },
        rejected: { en: 'Rejected', ar: 'مرفوض' },
        suspended: { en: 'Suspended', ar: 'موقوف' },
    };

    return (
        <PanelLayout variant="vendor" title={isRtl ? 'إدارة المتاجر' : 'Manage Storefronts'}>
            <Head title={isRtl ? 'متاجري - بوابة التاجر' : 'My Stores - Vendor Portal'} />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <StoreIcon className="size-6 text-primary" />
                            <span>{isRtl ? 'متاجري' : 'My Storefronts'}</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            {isRtl
                                ? 'أنشئ وأدر واجهات متاجر متعددة لحسابك كتاجر. خصص المنتجات لمتاجر معينة بسهولة.'
                                : 'Create and manage multiple storefronts for your vendor account. Assign products to specific stores.'}
                        </p>
                    </div>

                    <Button
                        type="button"
                        onClick={() => {
                            createForm.reset();
                            setCreateModalOpen(true);
                        }}
                        className="gap-2 font-bold rounded-xl shadow-xs self-start sm:self-auto cursor-pointer"
                    >
                        <Plus className="size-4" />
                        <span>{isRtl ? 'إضافة متجر جديد' : 'Add New Storefront'}</span>
                    </Button>
                </div>

                {/* Stores Grid */}
                {stores.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-border/80 bg-card p-12 text-center">
                        <StoreIcon className="size-12 text-muted-foreground/40 mx-auto mb-3" />
                        <h3 className="text-lg font-bold text-foreground">
                            {isRtl ? 'لا توجد متاجر مُنشأة' : 'No storefronts created'}
                        </h3>
                        <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1 mb-4">
                            {isRtl
                                ? 'ليس لديك أي متاجر نشطة حالياً. أنشئ متجرك الأول للبدء بنشر المنتجات.'
                                : "You don't have any active storefronts yet. Create your first store to begin publishing products."}
                        </p>
                        <Button
                            type="button"
                            onClick={() => {
                                createForm.clearErrors();
                                setCreateModalOpen(true);
                            }}
                            className="gap-2 font-bold rounded-xl"
                        >
                            <Plus className="size-4" />
                            <span>{isRtl ? 'أنشئ متجرك الأول' : 'Create Your First Store'}</span>
                        </Button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {sortedStores.map((s) => {
                            const isApproved = s.status === 'approved';
                            const titleEn = s.name?.en || (typeof s.name === 'string' ? s.name : 'Store');
                            const titleAr = s.name?.ar || '';
                            const storeDisplayName = resolveBilingual(s.name, titleEn);
                            const currentStatusLabel = statusLabels[s.status]?.[isRtl ? 'ar' : 'en'] || s.status;

                            return (
                                <div
                                    key={s.id}
                                    className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs flex flex-col hover:border-primary/40 transition-all group"
                                >
                                    {/* Store Banner / Header */}
                                    <div className="h-28 bg-muted relative overflow-hidden flex items-center justify-center">
                                        {s.banner ? (
                                            <img
                                                src={s.banner}
                                                alt={storeDisplayName}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full bg-linear-to-r from-primary/15 via-primary/5 to-muted flex items-center justify-center">
                                                <StoreIcon className="size-8 text-primary/40" />
                                            </div>
                                        )}

                                        {/* Status Badge */}
                                        <div className="absolute top-3 end-3">
                                            <span
                                                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider backdrop-blur-md shadow-xs ${
                                                    isApproved
                                                        ? 'bg-emerald-500/90 text-white'
                                                        : s.status === 'rejected' || s.status === 'suspended' || s.status === 'blocked'
                                                        ? 'bg-red-600/90 text-white'
                                                        : 'bg-amber-500/90 text-white'
                                                }`}
                                            >
                                                {currentStatusLabel}
                                            </span>
                                        </div>

                                        {/* Store Logo */}
                                        <div className="absolute -bottom-4 start-4 size-14 rounded-2xl bg-card border-2 border-background overflow-hidden shadow-md flex items-center justify-center">
                                            {s.logo ? (
                                                <img
                                                    src={s.logo}
                                                    alt={storeDisplayName}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <span className="font-extrabold text-primary text-xl">
                                                    {(storeDisplayName || 'S').charAt(0).toUpperCase()}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Store Body */}
                                    <div className="p-5 pt-7 flex-1 flex flex-col justify-between space-y-4">
                                        <div>
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <h3 className="text-base font-extrabold text-foreground group-hover:text-primary transition-colors">
                                                        {isRtl ? (titleAr || titleEn) : titleEn}
                                                    </h3>
                                                    {isRtl ? (
                                                        titleAr && titleEn && (
                                                            <p className="text-xs text-muted-foreground font-sans">
                                                                {titleEn}
                                                            </p>
                                                        )
                                                    ) : (
                                                        titleAr && (
                                                            <p className="text-xs text-muted-foreground font-arabic">
                                                                {titleAr}
                                                            </p>
                                                        )
                                                    )}
                                                </div>
                                                <Link
                                                    href={`/stores/${s.slug}`}
                                                    className="text-muted-foreground hover:text-primary transition-colors p-1"
                                                    title={isRtl ? 'عرض المتجر للعامة' : 'View public storefront'}
                                                >
                                                    <ExternalLink className="size-4" />
                                                </Link>
                                            </div>

                                            {resolveBilingual(s.description, '') && (
                                                <p className="text-xs text-muted-foreground line-clamp-2 mt-2">
                                                    {resolveBilingual(s.description, '')}
                                                </p>
                                            )}

                                            <div className="mt-4 pt-3 border-t border-border/60 grid grid-cols-2 gap-2 text-xs">
                                                <Link
                                                    href={`/vendor/products?store_id=${s.id}`}
                                                    className="flex items-center gap-1.5 text-muted-foreground hover:text-primary transition-colors group/stat"
                                                    title={isRtl ? 'عرض منتجات هذا المتجر' : 'View products in this store'}
                                                >
                                                    <Package className="size-3.5 text-primary" />
                                                    <span className="font-semibold text-foreground group-hover/stat:text-primary">
                                                        {s.products_count ?? 0}
                                                    </span>{' '}
                                                    <span>{isRtl ? 'منتجات' : 'products'}</span>
                                                </Link>
                                                <div className="flex items-center gap-1.5 text-muted-foreground">
                                                    <DollarSign className="size-3.5 text-emerald-600" />
                                                    <span className="font-semibold text-foreground">
                                                        {format(s.balance || 0)}
                                                    </span>{' '}
                                                    <span>{isRtl ? 'الرصيد' : 'balance'}</span>
                                                </div>
                                            </div>

                                            {(s.email || s.phone) && (
                                                <div className="mt-3 space-y-1 text-[11px] text-muted-foreground">
                                                    {s.email && (
                                                        <div className="flex items-center gap-1.5 truncate">
                                                            <Mail className="size-3 shrink-0" />
                                                            <span className="truncate">{s.email}</span>
                                                        </div>
                                                    )}
                                                    {s.phone && (
                                                        <div className="flex items-center gap-1.5">
                                                            <Phone className="size-3 shrink-0" />
                                                            <span dir="ltr">{s.phone}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {/* Store Actions */}
                                        <div className="pt-3 border-t border-border/60 grid grid-cols-2 gap-2">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => openEditModal(s)}
                                                className="w-full h-8 text-xs font-semibold rounded-xl gap-1.5 cursor-pointer hover:bg-accent"
                                            >
                                                <Edit2 className="size-3.5" />
                                                <span>{isRtl ? 'تعديل' : 'Edit'}</span>
                                            </Button>

                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => handleDeleteStore(s)}
                                                disabled={stores.length <= 1}
                                                title={stores.length <= 1 ? (isRtl ? 'يجب الاحتفاظ بمتجر واحد على الأقل' : 'You must keep at least one storefront') : (isRtl ? 'حذف المتجر' : 'Delete store')}
                                                className="w-full h-8 text-xs font-semibold rounded-xl gap-1.5 text-destructive border-destructive/30 hover:bg-destructive hover:text-destructive-foreground cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                            >
                                                <Trash2 className="size-3.5" />
                                                <span>{isRtl ? 'حذف' : 'Delete'}</span>
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Modal: Create New Store */}
            <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
                <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <StoreIcon className="size-5 text-primary" />
                            <span>{isRtl ? 'إنشاء متجر جديد' : 'Create New Storefront'}</span>
                        </DialogTitle>
                        <DialogDescription>
                            {isRtl
                                ? 'أضف واجهة متجر جديدة تحت حسابك كتاجر. يمكنك تعيين المنتجات لمتجر معين على حدة.'
                                : 'Add a new branded storefront under your vendor account. You can assign products specifically to this store.'}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleCreateSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="c_name_en">{isRtl ? 'اسم المتجر (بالإنجليزية) *' : 'Store Title (English) *'}</Label>
                                <Input
                                    id="c_name_en"
                                    value={createForm.data.name_en}
                                    onChange={(e) => createForm.setData('name_en', e.target.value)}
                                    placeholder={isRtl ? 'مثال: Apex Electronics' : 'e.g. Apex Electronics'}
                                    required
                                />
                                {createForm.errors.name_en && (
                                    <p className="text-xs text-destructive">{createForm.errors.name_en}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="c_name_ar">{isRtl ? 'اسم المتجر (بالعربية) *' : 'اسم المتجر (بالعربية) *'}</Label>
                                <Input
                                    id="c_name_ar"
                                    value={createForm.data.name_ar}
                                    onChange={(e) => createForm.setData('name_ar', e.target.value)}
                                    placeholder="مثال: أبيكس للإلكترونيات"
                                    className="font-arabic"
                                    required
                                />
                                {createForm.errors.name_ar && (
                                    <p className="text-xs text-destructive">{createForm.errors.name_ar}</p>
                                )}
                            </div>

                            <div className="space-y-1.5 sm:col-span-2">
                                <Label htmlFor="c_slug">{isRtl ? 'الاسم اللطيف للرابط (اختياري)' : 'Store URL Slug (Optional)'}</Label>
                                <Input
                                    id="c_slug"
                                    value={createForm.data.slug}
                                    onChange={(e) => createForm.setData('slug', e.target.value)}
                                    placeholder={isRtl ? 'مثال: apex-electronics (توليد تلقائي إن ترك فارغاً)' : 'e.g. apex-electronics (auto-generated if empty)'}
                                />
                                {createForm.errors.slug && (
                                    <p className="text-xs text-destructive">{createForm.errors.slug}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="c_email">{isRtl ? 'البريد الإلكتروني للمتجر' : 'Store Email'}</Label>
                                <Input
                                    id="c_email"
                                    type="email"
                                    value={createForm.data.email}
                                    onChange={(e) => createForm.setData('email', e.target.value)}
                                    placeholder="store@example.com"
                                />
                                {createForm.errors.email && (
                                    <p className="text-xs text-destructive">{createForm.errors.email}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="c_phone">{isRtl ? 'هاتف المتجر' : 'Store Phone'}</Label>
                                <Input
                                    id="c_phone"
                                    value={createForm.data.phone}
                                    onChange={(e) => createForm.setData('phone', e.target.value)}
                                    placeholder="+1 555-0192"
                                />
                                {createForm.errors.phone && (
                                    <p className="text-xs text-destructive">{createForm.errors.phone}</p>
                                )}
                            </div>

                            <div className="space-y-1.5 sm:col-span-2">
                                <Label htmlFor="c_address">{isRtl ? 'العنوان الفعلي' : 'Physical Address'}</Label>
                                <Input
                                    id="c_address"
                                    value={createForm.data.address}
                                    onChange={(e) => createForm.setData('address', e.target.value)}
                                    placeholder={isRtl ? 'مثال: 123 شارع التكنولوجيا، مدينة الابتكار' : 'e.g. 123 Tech Boulevard, Silicon City'}
                                />
                            </div>

                            <div className="space-y-1.5 sm:col-span-2">
                                <ImageUploadField
                                    id="c_logo"
                                    label={isRtl ? 'شعار المتجر' : 'Store Logo'}
                                    value={createForm.data.logo}
                                    onChange={(url) => createForm.setData('logo', url)}
                                    folder="stores"
                                    aspect="square"
                                    hint={isRtl ? 'موصى بمقاس 500×500 بكسل مربع' : 'Recommended 500x500px square logo'}
                                    error={createForm.errors.logo}
                                />
                            </div>

                            <div className="space-y-1.5 sm:col-span-2">
                                <ImageUploadField
                                    id="c_banner"
                                    label={isRtl ? 'غلاف المتجر' : 'Store Cover Banner'}
                                    value={createForm.data.banner}
                                    onChange={(url) => createForm.setData('banner', url)}
                                    folder="banners"
                                    aspect="banner"
                                    hint={isRtl ? 'موصى بمقاس 1200×400 بكسل عريض' : 'Recommended 1200x400px wide cover image'}
                                    error={createForm.errors.banner}
                                />
                            </div>

                            <div className="space-y-1.5 sm:col-span-2">
                                <Label htmlFor="c_desc_en">{isRtl ? 'وصف المتجر (بالإنجليزية)' : 'Store Description (English)'}</Label>
                                <Textarea
                                    id="c_desc_en"
                                    value={createForm.data.description_en}
                                    onChange={(e) => createForm.setData('description_en', e.target.value)}
                                    placeholder={isRtl ? 'أخبر العملاء عن متجرك ومنتجاتك ورسالة علامتك التجارية...' : 'Tell customers about your store, products, and brand mission...'}
                                    rows={3}
                                />
                            </div>

                            <div className="space-y-1.5 sm:col-span-2">
                                <Label htmlFor="c_desc_ar">{isRtl ? 'وصف المتجر (بالعربية)' : 'وصف المتجر (بالعربية)'}</Label>
                                <Textarea
                                    id="c_desc_ar"
                                    value={createForm.data.description_ar}
                                    onChange={(e) => createForm.setData('description_ar', e.target.value)}
                                    placeholder="نبذة عن متجرك ومنتجاتك وقيمك..."
                                    rows={3}
                                    className="font-arabic"
                                />
                            </div>

                            {/* Shipping Rules */}
                            <div className="sm:col-span-2 pt-2 border-t border-border/60">
                                <h3 className="text-xs font-bold text-foreground mb-2 flex items-center gap-1.5">
                                    <Package className="size-3.5 text-primary" />
                                    <span>{isRtl ? 'سياسة الشحن للمتجر' : 'Store Shipping Policy'}</span>
                                </h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="space-y-1">
                                        <Label htmlFor="c_flat_shipping" className="text-xs">
                                            {isRtl ? 'سعر الشحن الثابت' : 'Flat Shipping Rate ($)'}
                                        </Label>
                                        <Input
                                            id="c_flat_shipping"
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={createForm.data.flat_shipping_rate}
                                            onChange={(e) => createForm.setData('flat_shipping_rate', e.target.value)}
                                            placeholder="0.00"
                                        />
                                        <p className="text-[10px] text-muted-foreground">
                                            {isRtl ? 'تكلفة التوصيل القياسية للطلبات.' : 'Standard delivery charge for orders.'}
                                        </p>
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="c_free_shipping" className="text-xs">
                                            {isRtl ? 'حد الشحن المجاني' : 'Free Shipping Threshold ($)'}
                                        </Label>
                                        <Input
                                            id="c_free_shipping"
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={createForm.data.free_shipping_threshold}
                                            onChange={(e) => createForm.setData('free_shipping_threshold', e.target.value)}
                                            placeholder={isRtl ? 'مثال: 50.00 (اتركه فارغاً لإلغائه)' : 'e.g. 50.00 (Leave empty for none)'}
                                        />
                                        <p className="text-[10px] text-muted-foreground">
                                            {isRtl ? 'الطلبات التي تتجاوز هذا الحد مؤهلة للشحن المجاني.' : 'Orders above this threshold qualify for free shipping.'}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <DialogFooter className="pt-4 border-t border-border/70">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setCreateModalOpen(false)}
                            >
                                {isRtl ? 'إلغاء' : 'Cancel'}
                            </Button>
                            <Button
                                type="submit"
                                disabled={createForm.processing}
                                className="font-bold gap-1.5"
                            >
                                <Save className="size-4" />
                                <span>{createForm.processing ? (isRtl ? 'جارٍ الإنشاء...' : 'Creating...') : (isRtl ? 'إنشاء المتجر' : 'Create Storefront')}</span>
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal: Edit Store */}
            <Dialog open={!!editingStore} onOpenChange={(open) => !open && setEditingStore(null)}>
                <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Edit2 className="size-5 text-primary" />
                            <span>
                                {editingStore
                                    ? (isRtl ? `تعديل المتجر: ${resolveBilingual(editingStore.name, '')}` : `Edit Store: ${editingStore.name?.en || ''}`)
                                    : (isRtl ? 'تعديل المتجر' : 'Edit Store')}
                            </span>
                        </DialogTitle>
                        <DialogDescription>
                            {isRtl
                                ? 'تحديث تفاصيل واجهة متجرك ومعلومات الاتصال والهوية التجارية.'
                                : 'Update your storefront details, contact information, and branding.'}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleEditSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="e_name_en">{isRtl ? 'اسم المتجر (بالإنجليزية) *' : 'Store Title (English) *'}</Label>
                                <Input
                                    id="e_name_en"
                                    value={editForm.data.name_en}
                                    onChange={(e) => editForm.setData('name_en', e.target.value)}
                                    required
                                />
                                {editForm.errors.name_en && (
                                    <p className="text-xs text-destructive">{editForm.errors.name_en}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="e_name_ar">{isRtl ? 'اسم المتجر (بالعربية) *' : 'اسم المتجر (بالعربية) *'}</Label>
                                <Input
                                    id="e_name_ar"
                                    value={editForm.data.name_ar}
                                    onChange={(e) => editForm.setData('name_ar', e.target.value)}
                                    className="font-arabic"
                                    required
                                />
                                {editForm.errors.name_ar && (
                                    <p className="text-xs text-destructive">{editForm.errors.name_ar}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="e_email">{isRtl ? 'البريد الإلكتروني للمتجر' : 'Store Email'}</Label>
                                <Input
                                    id="e_email"
                                    type="email"
                                    value={editForm.data.email}
                                    onChange={(e) => editForm.setData('email', e.target.value)}
                                />
                                {editForm.errors.email && (
                                    <p className="text-xs text-destructive">{editForm.errors.email}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="e_phone">{isRtl ? 'هاتف المتجر' : 'Store Phone'}</Label>
                                <Input
                                    id="e_phone"
                                    type="tel"
                                    dir="ltr"
                                    value={editForm.data.phone}
                                    onChange={(e) => editForm.setData('phone', e.target.value)}
                                />
                                {editForm.errors.phone && (
                                    <p className="text-xs text-destructive">{editForm.errors.phone}</p>
                                )}
                            </div>

                            <div className="space-y-1.5 sm:col-span-2">
                                <Label htmlFor="e_address">{isRtl ? 'العنوان الفعلي' : 'Physical Address'}</Label>
                                <Input
                                    id="e_address"
                                    value={editForm.data.address}
                                    onChange={(e) => editForm.setData('address', e.target.value)}
                                />
                                {editForm.errors.address && (
                                    <p className="text-xs text-destructive">{editForm.errors.address}</p>
                                )}
                            </div>

                            <div className="space-y-1.5 sm:col-span-2">
                                <ImageUploadField
                                    id="e_logo"
                                    label={isRtl ? 'شعار المتجر' : 'Store Logo'}
                                    value={editForm.data.logo}
                                    onChange={(url) => editForm.setData('logo', url)}
                                    folder="stores"
                                    aspect="square"
                                    hint={isRtl ? 'موصى بمقاس 500×500 بكسل مربع' : 'Recommended 500x500px square logo'}
                                    error={editForm.errors.logo}
                                />
                            </div>

                            <div className="space-y-1.5 sm:col-span-2">
                                <ImageUploadField
                                    id="e_banner"
                                    label={isRtl ? 'غلاف المتجر' : 'Store Cover Banner'}
                                    value={editForm.data.banner}
                                    onChange={(url) => editForm.setData('banner', url)}
                                    folder="banners"
                                    aspect="banner"
                                    hint={isRtl ? 'موصى بمقاس 1200×400 بكسل عريض' : 'Recommended 1200x400px wide cover image'}
                                    error={editForm.errors.banner}
                                />
                            </div>

                            <div className="space-y-1.5 sm:col-span-2">
                                <Label htmlFor="e_desc_en">{isRtl ? 'وصف المتجر (بالإنجليزية)' : 'Store Description (English)'}</Label>
                                <Textarea
                                    id="e_desc_en"
                                    value={editForm.data.description_en}
                                    onChange={(e) => editForm.setData('description_en', e.target.value)}
                                    rows={3}
                                />
                                {editForm.errors.description_en && (
                                    <p className="text-xs text-destructive">{editForm.errors.description_en}</p>
                                )}
                            </div>

                            <div className="space-y-1.5 sm:col-span-2">
                                <Label htmlFor="e_desc_ar">{isRtl ? 'وصف المتجر (بالعربية)' : 'وصف المتجر (بالعربية)'}</Label>
                                <Textarea
                                    id="e_desc_ar"
                                    value={editForm.data.description_ar}
                                    onChange={(e) => editForm.setData('description_ar', e.target.value)}
                                    rows={3}
                                    className="font-arabic"
                                />
                                {editForm.errors.description_ar && (
                                    <p className="text-xs text-destructive">{editForm.errors.description_ar}</p>
                                )}
                            </div>

                            {/* Shipping Rules */}
                            <div className="sm:col-span-2 pt-2 border-t border-border/60">
                                <h3 className="text-xs font-bold text-foreground mb-2 flex items-center gap-1.5">
                                    <Package className="size-3.5 text-primary" />
                                    <span>{isRtl ? 'سياسة الشحن للمتجر' : 'Store Shipping Policy'}</span>
                                </h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="space-y-1">
                                        <Label htmlFor="e_flat_shipping" className="text-xs">
                                            {isRtl ? 'سعر الشحن الثابت' : 'Flat Shipping Rate ($)'}
                                        </Label>
                                        <Input
                                            id="e_flat_shipping"
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={editForm.data.flat_shipping_rate}
                                            onChange={(e) => editForm.setData('flat_shipping_rate', e.target.value)}
                                            placeholder="0.00"
                                        />
                                        {editForm.errors.flat_shipping_rate && (
                                            <p className="text-xs text-destructive">{editForm.errors.flat_shipping_rate}</p>
                                        )}
                                        <p className="text-[10px] text-muted-foreground">
                                            {isRtl ? 'تكلفة التوصيل القياسية للطلبات.' : 'Standard delivery charge for orders.'}
                                        </p>
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="e_free_shipping" className="text-xs">
                                            {isRtl ? 'حد الشحن المجاني' : 'Free Shipping Threshold ($)'}
                                        </Label>
                                        <Input
                                            id="e_free_shipping"
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={editForm.data.free_shipping_threshold}
                                            onChange={(e) => editForm.setData('free_shipping_threshold', e.target.value)}
                                            placeholder={isRtl ? 'مثال: 50.00 (اتركه فارغاً لإلغائه)' : 'e.g. 50.00 (Leave empty for none)'}
                                        />
                                        {editForm.errors.free_shipping_threshold && (
                                            <p className="text-xs text-destructive">{editForm.errors.free_shipping_threshold}</p>
                                        )}
                                        <p className="text-[10px] text-muted-foreground">
                                            {isRtl ? 'الطلبات التي تتجاوز هذا الحد مؤهلة للشحن المجاني.' : 'Orders above this threshold qualify for free shipping.'}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <DialogFooter className="pt-4 border-t border-border/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            <div>
                                {stores.length > 1 ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => {
                                            const target = editingStore;
                                            setEditingStore(null);
                                            if (target) setDeletingStore(target);
                                        }}
                                        className="text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive gap-1.5 text-xs font-semibold"
                                    >
                                        <Trash2 className="size-3.5" />
                                        <span>{isRtl ? 'حذف المتجر' : 'Delete Storefront'}</span>
                                    </Button>
                                ) : (
                                    <span className="text-[11px] text-muted-foreground">
                                        {isRtl ? 'المتجر الرئيسي (يجب الاحتفاظ بمتجر واحد على الأقل)' : 'Primary storefront (must maintain at least one store)'}
                                    </span>
                                )}
                            </div>

                            <div className="flex items-center gap-2 self-end sm:self-auto">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setEditingStore(null)}
                                >
                                    {isRtl ? 'إلغاء' : 'Cancel'}
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={editForm.processing}
                                    className="font-bold gap-1.5"
                                >
                                    <Save className="size-4" />
                                    <span>{editForm.processing ? (isRtl ? 'جارٍ الحفظ...' : 'Saving...') : (isRtl ? 'حفظ التغييرات' : 'Save Changes')}</span>
                                </Button>
                            </div>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal: Confirm Delete Store */}
            <Dialog open={!!deletingStore} onOpenChange={(open) => !open && setDeletingStore(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-destructive">
                            <Trash2 className="size-5" />
                            <span>{isRtl ? 'حذف المتجر' : 'Delete Storefront'}</span>
                        </DialogTitle>
                        <DialogDescription>
                            {isRtl ? 'هل أنت متأكد من رغبتك في حذف هذا المتجر نهائياً؟' : 'Are you sure you want to permanently delete this storefront?'}
                        </DialogDescription>
                    </DialogHeader>

                    {deletingStore && (
                        <div className="space-y-4 py-2">
                            <div className="p-3.5 rounded-xl border border-destructive/20 bg-destructive/5 space-y-2">
                                <div className="font-bold text-foreground text-sm">
                                    {resolveBilingual(deletingStore.name, deletingStore.slug)}
                                </div>
                                <div className="text-xs text-muted-foreground flex items-center gap-4">
                                    <span>{isRtl ? 'الرابط المختصر:' : 'Slug:'} <code className="text-foreground">{deletingStore.slug}</code></span>
                                    <span>{isRtl ? 'المنتجات:' : 'Products:'} <strong className="text-foreground">{deletingStore.products_count ?? 0}</strong></span>
                                </div>
                            </div>

                            <p className="text-xs text-muted-foreground">
                                {isRtl
                                    ? 'سيتم حذف المنتجات التابعة لهذا المتجر مؤقتاً وإزالتها من الدليل النشط. يمكن للمسؤول استعادة المتجر ومنتجاته عند الحاجة.'
                                    : 'Products belonging to this store will be soft-deleted and removed from the active catalog. An administrator can restore the storefront and products if needed.'}
                                {(deletingStore.products_count ?? 0) > 0 && (
                                    <span className="block mt-1.5 text-amber-600 dark:text-amber-400 font-medium">
                                        {isRtl
                                            ? `تنبيه: يحتوي هذا المتجر حالياً على ${deletingStore.products_count} منتج نشط سيتم حذفها مؤقتاً.`
                                            : `Warning: This store currently has ${deletingStore.products_count} active products that will be soft-deleted.`}
                                    </span>
                                )}
                            </p>
                        </div>
                    )}

                    <DialogFooter className="gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDeletingStore(null)}
                            disabled={isDeleting}
                        >
                            {isRtl ? 'إلغاء' : 'Cancel'}
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={confirmDeleteStore}
                            disabled={isDeleting}
                            className="font-bold gap-1.5 cursor-pointer"
                        >
                            {isDeleting ? (
                                <>
                                    <Loader2 className="size-4 animate-spin" />
                                    <span>{isRtl ? 'جارٍ الحذف...' : 'Deleting...'}</span>
                                </>
                            ) : (
                                <>
                                    <Trash2 className="size-4" />
                                    <span>{isRtl ? 'تأكيد الحذف' : 'Confirm Delete'}</span>
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </PanelLayout>
    );
}
