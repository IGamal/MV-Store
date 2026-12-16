import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { translateAuditAction, translateRole } from '@/lib/labels';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    Ban,
    RotateCcw,
    ExternalLink,
    User,
    Mail,
    Phone,
    MapPin,
    DollarSign,
    Package,
    Calendar,
    Percent,
    ShieldCheck,
    Eye,
    Clock,
    AlertTriangle,
    FileText,
    ShoppingCart,
    Pencil,
    History,
    Activity,
} from 'lucide-react';
import { toast } from 'sonner';

interface AuditLogItem {
    id: number;
    user_id?: number | null;
    user_name?: string | null;
    user_role?: string | null;
    action: string;
    entity_type?: string | null;
    entity_id?: number | null;
    details?: Record<string, any> | null;
    ip_address?: string | null;
    created_at: string;
}

interface ProductItem {
    id: number;
    name: { en: string; ar: string } | string;
    slug: string;
    sku: string;
    price: string | number;
    stock_quantity: number;
    status: string;
    thumbnail?: string | null;
    created_at: string;
    category?: {
        id: number;
        name: { en: string; ar: string } | string;
    } | null;
    brand?: {
        id: number;
        name: { en: string; ar: string } | string;
    } | null;
}

interface StoreShowProps {
    store: {
        id: number;
        name: { en: string; ar: string } | string;
        slug: string;
        description?: { en: string; ar: string } | string | null;
        logo?: string | null;
        banner?: string | null;
        email?: string | null;
        phone?: string | null;
        address?: string | null;
        balance: string | number;
        commission_rate: string | number;
        status: 'pending' | 'approved' | 'suspended' | 'blocked' | 'rejected' | 'deleted';
        is_featured?: boolean;
        created_at: string;
        deleted_at?: string | null;
        products_count?: number;
        order_items_count?: number;
        return_requests_count?: number;
        user?: {
            id: number;
            name: string;
            email: string;
            phone?: string | null;
            created_at?: string;
        } | null;
        products?: ProductItem[];
    };
    auditLogs?: AuditLogItem[];
}

export default function AdminStoreShow({ store, auditLogs = [] }: StoreShowProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();
    const [isActing, setIsActing] = useState(false);
    const [isCommissionModalOpen, setIsCommissionModalOpen] = useState(false);
    const [commissionInput, setCommissionInput] = useState(String(store.commission_rate ?? '10.00'));
    const [commissionNote, setCommissionNote] = useState('');

    const BackIcon = isRtl ? ArrowRight : ArrowLeft;

    const handleOpenCommissionModal = () => {
        setCommissionInput(String(store.commission_rate ?? '10.00'));
        setCommissionNote('');
        setIsCommissionModalOpen(true);
    };

    const handleUpdateCommission = (e: React.FormEvent) => {
        e.preventDefault();
        const rate = parseFloat(commissionInput);
        if (isNaN(rate) || rate < 0 || rate > 100) {
            toast.error(isRtl ? 'يجب أن تكون نسبة العمولة رقمية بين 0% و 100%.' : 'Commission rate must be a valid percentage between 0% and 100%.');
            return;
        }

        setIsActing(true);
        router.patch(`/admin/stores/${store.id}/commission`, {
            commission_rate: rate,
            note: commissionNote.trim() || null,
        }, {
            preserveScroll: true,
            onSuccess: () => {
                setIsCommissionModalOpen(false);
                toast.success(isRtl
                    ? `تم تحديث عمولة المنصة إلى ${rate.toFixed(2)}%. وتم إخطار التاجر بالبريد وتسجيله في سجل التدقيق.`
                    : `Platform commission updated to ${rate.toFixed(2)}%. Vendor notified via email and audit log recorded.`);
            },
            onError: (errors) => {
                const msg = Object.values(errors)[0] as string;
                toast.error(msg || (isRtl ? 'فشل تحديث نسبة العمولة.' : 'Failed to update commission rate.'));
            },
            onFinish: () => setIsActing(false),
        });
    };

    const handleUpdateStatus = (newStatus: string) => {
        setIsActing(true);
        router.patch(`/admin/stores/${store.id}/status`, {
            status: newStatus,
        }, {
            preserveScroll: true,
            onFinish: () => setIsActing(false),
            onSuccess: () => {
                if (newStatus === 'approved') toast.success(isRtl ? 'تم اعتماد المتجر بنجاح.' : 'Storefront approved successfully.');
                else if (newStatus === 'suspended' || newStatus === 'blocked') toast.success(isRtl ? 'تم حظر المتجر بنجاح.' : 'Storefront blocked successfully.');
                else toast.success(isRtl ? `تم تحديث حالة المتجر إلى ${newStatus}.` : `Storefront status updated to ${newStatus}.`);
            },
        });
    };

    const handleRestore = () => {
        setIsActing(true);
        router.post(`/admin/stores/${store.id}/restore`, {}, {
            preserveScroll: true,
            onFinish: () => setIsActing(false),
            onSuccess: () => toast.success(isRtl ? 'تمت استعادة المتجر والمنتجات بنجاح.' : 'Storefront and products restored successfully.'),
        });
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'approved':
                return (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 font-bold uppercase gap-1 text-xs">
                        <CheckCircle2 className="size-3.5" />
                        <span>{isRtl ? 'معتمد' : 'Approved'}</span>
                    </Badge>
                );
            case 'pending':
                return (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 font-bold uppercase gap-1 text-xs">
                        <Clock className="size-3.5" />
                        <span>{isRtl ? 'قيد المراجعة' : 'Pending Review'}</span>
                    </Badge>
                );
            case 'suspended':
            case 'blocked':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20 font-bold uppercase gap-1 text-xs">
                        <Ban className="size-3.5" />
                        <span>{isRtl ? 'موقوف / محظور' : 'Blocked'}</span>
                    </Badge>
                );
            case 'rejected':
                return (
                    <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20 font-bold uppercase gap-1 text-xs">
                        <Ban className="size-3.5" />
                        <span>{isRtl ? 'مرفوض' : 'Rejected'}</span>
                    </Badge>
                );
            case 'deleted':
                return (
                    <Badge variant="outline" className="bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border-zinc-500/30 font-bold uppercase gap-1 text-xs">
                        <AlertTriangle className="size-3.5" />
                        <span>{isRtl ? 'محذوف' : 'Deleted'}</span>
                    </Badge>
                );
            default:
                return (
                    <Badge variant="outline" className="text-xs uppercase font-bold">
                        {status}
                    </Badge>
                );
        }
    };

    const getProductStatusBadge = (status: string) => {
        switch (status) {
            case 'published':
            case 'approved':
                return <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">{isRtl ? 'معتمد' : 'Approved'}</span>;
            case 'pending':
                return <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">{isRtl ? 'قيد المراجعة' : 'Pending'}</span>;
            case 'declined':
            case 'rejected':
                return <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20">{isRtl ? 'مرفوض' : 'Declined'}</span>;
            default:
                return <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-muted text-muted-foreground border border-border">{status}</span>;
        }
    };

    const storeTitle = typeof store.name === 'object' ? resolveBilingual(store.name) : store.name;
    const storeDesc = store.description
        ? (typeof store.description === 'object' ? resolveBilingual(store.description) : store.description)
        : null;

    return (
        <PanelLayout variant="admin" title={isRtl ? `المتجر: ${storeTitle}` : `Store: ${storeTitle}`}>
            <Head title={isRtl ? `المتجر: ${storeTitle} - لوحة الإدارة` : `Store: ${storeTitle} - Admin Console`} />

            <div className="space-y-6 max-w-6xl mx-auto pb-12">
                {/* Back Link */}
                <div>
                    <Link
                        href="/admin/stores"
                        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium transition-colors"
                    >
                        <BackIcon className="size-3.5" />
                        <span>{isRtl ? 'العودة إلى المتاجر' : 'Back to Stores'}</span>
                    </Link>
                </div>

                {/* Banner (if available) */}
                {store.banner && (
                    <div className="relative h-44 sm:h-56 w-full rounded-2xl overflow-hidden border border-border/70 shadow-xs">
                        <img
                            src={store.banner}
                            alt={`${storeTitle} Banner`}
                            className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent" />
                    </div>
                )}

                {/* Main Store Header & Action Bar */}
                <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5">
                    <div className="flex items-start gap-4">
                        {store.logo ? (
                            <img
                                src={store.logo}
                                alt={storeTitle}
                                className="size-16 sm:size-20 rounded-2xl object-cover border-2 border-border shadow-xs shrink-0 bg-background"
                            />
                        ) : (
                            <div className="size-16 sm:size-20 rounded-2xl bg-primary/10 border-2 border-primary/20 flex items-center justify-center shrink-0">
                                <StoreIcon className="size-8 text-primary" />
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2.5">
                                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                                    {storeTitle}
                                </h1>
                                {getStatusBadge(store.status)}
                            </div>

                            {typeof store.name === 'object' && (
                                <div className="text-xs text-muted-foreground flex items-center gap-3">
                                    <span>EN: <strong>{store.name.en}</strong></span>
                                    <span>•</span>
                                    <span className="font-arabic">AR: <strong>{store.name.ar}</strong></span>
                                </div>
                            )}

                            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs text-muted-foreground">
                                <span>Slug: <code className="font-mono bg-muted/60 px-1.5 py-0.5 rounded text-[11px] text-foreground">{store.slug}</code></span>
                                <span>•</span>
                                <span>{isRtl ? 'تاريخ التسجيل:' : 'Registered:'} {new Date(store.created_at).toLocaleDateString()}</span>
                                {store.slug && store.status === 'approved' && (
                                    <>
                                        <span>•</span>
                                        <a
                                            href={`/stores/${store.slug}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-primary hover:underline inline-flex items-center gap-1 font-medium"
                                        >
                                            <span>{isRtl ? 'معاينة المتجر العام' : 'View Public Storefront'}</span>
                                            <ExternalLink className="size-3" />
                                        </a>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Action Controls for Admin */}
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start md:self-center">
                        <Button
                            variant="outline"
                            onClick={handleOpenCommissionModal}
                            disabled={isActing}
                            className="gap-1.5 font-semibold text-xs border-primary/30 text-primary hover:bg-primary/10"
                        >
                            <Pencil className="size-3.5" />
                            <span>{isRtl ? `تعديل نسبة العمولة (${store.commission_rate}%)` : `Edit Commission (${store.commission_rate}%)`}</span>
                        </Button>

                        {store.status === 'deleted' ? (
                            <Button
                                onClick={handleRestore}
                                disabled={isActing}
                                className="gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-xs"
                            >
                                <RotateCcw className="size-4" />
                                <span>{isActing ? (isRtl ? 'جاري الاستعادة...' : 'Restoring...') : (isRtl ? 'استعادة المتجر والمنتجات' : 'Restore Store & Products')}</span>
                            </Button>
                        ) : (
                            <>
                                {store.status !== 'approved' && (
                                    <Button
                                        onClick={() => handleUpdateStatus('approved')}
                                        disabled={isActing}
                                        className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-xs"
                                    >
                                        <CheckCircle2 className="size-4" />
                                        <span>{isActing ? (isRtl ? 'جاري التحديث...' : 'Updating...') : (isRtl ? 'الموافقة على المتجر' : 'Approve Store')}</span>
                                    </Button>
                                )}

                                {store.status !== 'suspended' && store.status !== 'blocked' && (
                                    <Button
                                        variant="outline"
                                        onClick={() => handleUpdateStatus('suspended')}
                                        disabled={isActing}
                                        className="gap-1.5 text-destructive border-destructive/40 hover:bg-destructive/10 font-semibold"
                                    >
                                        <Ban className="size-4" />
                                        <span>{isActing ? (isRtl ? 'جاري التحديث...' : 'Updating...') : (isRtl ? 'حظر المتجر' : 'Block Store')}</span>
                                    </Button>
                                )}
                            </>
                        )}
                    </div>
                </div>

                {/* KPI Metrics */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-xs">
                        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                            <Package className="size-4 text-primary" />
                            <span>{isRtl ? 'منتجات الكتالوج' : 'Catalog Products'}</span>
                        </div>
                        <div className="text-2xl font-bold text-foreground mt-1.5">
                            {store.products_count ?? store.products?.length ?? 0}
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">
                            {isRtl ? 'منتجات نشطة ومعلقة' : 'Active & pending items'}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-xs">
                        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                            <DollarSign className="size-4 text-emerald-600 dark:text-emerald-400" />
                            <span>{isRtl ? 'رصيد المتجر' : 'Storefront Balance'}</span>
                        </div>
                        <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1.5">
                            {format(store.balance || 0)}
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">
                            {isRtl ? 'أموال التاجر المتاحة' : 'Available vendor funds'}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-xs relative group">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                                <Percent className="size-4 text-primary" />
                                <span>{isRtl ? 'عمولة المنصة' : 'Platform Commission'}</span>
                            </div>
                            <Button
                                size="sm"
                                variant="ghost"
                                onClick={handleOpenCommissionModal}
                                disabled={isActing}
                                className="h-6 px-1.5 text-[11px] text-primary hover:bg-primary/10 gap-1 font-semibold"
                            >
                                <Pencil className="size-3" />
                                <span>{isRtl ? 'تعديل' : 'Edit'}</span>
                            </Button>
                        </div>
                        <div className="text-2xl font-bold text-foreground mt-1.5">
                            {store.commission_rate}%
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">
                            {isRtl ? 'عمولة لكل طلب' : 'Per-order commission'}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-xs">
                        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                            <ShoppingCart className="size-4 text-primary" />
                            <span>{isRtl ? 'الطلبات المسلمة' : 'Order Deliveries'}</span>
                        </div>
                        <div className="text-2xl font-bold text-foreground mt-1.5">
                            {store.order_items_count ?? 0}
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">
                            {isRtl ? 'عناصر الطلبات المكتملة' : 'Fulfilled order lines'}
                        </div>
                    </div>
                </div>

                {/* 2-Column Info Grid: Vendor Owner & Store Contact Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Vendor Owner Account */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-3.5">
                        <div className="flex items-center justify-between border-b border-border/60 pb-3">
                            <div className="flex items-center gap-2 font-bold text-foreground text-sm">
                                <User className="size-4 text-primary" />
                                <span>{isRtl ? 'معلومات مالك المتجر' : 'Vendor Owner Information'}</span>
                            </div>
                            <span className="text-[11px] text-muted-foreground">{isRtl ? `حساب #${store.user?.id}` : `Account #${store.user?.id}`}</span>
                        </div>

                        <div className="text-xs space-y-2">
                            <div className="flex justify-between items-center py-1">
                                <span className="text-muted-foreground">{isRtl ? 'اسم التاجر:' : 'Vendor Name:'}</span>
                                <span className="font-semibold text-foreground">{store.user?.name || (isRtl ? 'غير محدد' : 'Unassigned')}</span>
                            </div>
                            <div className="flex justify-between items-center py-1 border-t border-border/50">
                                <span className="text-muted-foreground">{isRtl ? 'البريد الإلكتروني:' : 'Vendor Email:'}</span>
                                <span className="font-medium text-foreground">{store.user?.email || '—'}</span>
                            </div>
                            {store.user?.phone && (
                                <div className="flex justify-between items-center py-1 border-t border-border/50">
                                    <span className="text-muted-foreground">{isRtl ? 'الهاتف:' : 'Vendor Phone:'}</span>
                                    <span className="font-medium text-foreground" dir="ltr">{store.user.phone}</span>
                                </div>
                            )}
                            <div className="flex justify-between items-center py-1 border-t border-border/50">
                                <span className="text-muted-foreground">{isRtl ? 'تاريخ الانضمام:' : 'Member Since:'}</span>
                                <span className="text-muted-foreground">
                                    {store.user?.created_at ? new Date(store.user.created_at).toLocaleDateString() : '—'}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Store Contact & Location */}
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-3.5">
                        <div className="flex items-center justify-between border-b border-border/60 pb-3">
                            <div className="flex items-center gap-2 font-bold text-foreground text-sm">
                                <StoreIcon className="size-4 text-primary" />
                                <span>{isRtl ? 'دعم المتجر وموقع المستودع' : 'Store Support & Warehouse'}</span>
                            </div>
                            <span className="text-[11px] text-muted-foreground">{isRtl ? 'بيانات الاتصال العامة' : 'Public Contacts'}</span>
                        </div>

                        <div className="text-xs space-y-2">
                            <div className="flex justify-between items-center py-1">
                                <span className="text-muted-foreground">{isRtl ? 'بريد الدعم:' : 'Support Email:'}</span>
                                <span className="font-medium text-foreground">{store.email || store.user?.email || '—'}</span>
                            </div>
                            <div className="flex justify-between items-center py-1 border-t border-border/50">
                                <span className="text-muted-foreground">{isRtl ? 'هاتف الدعم:' : 'Support Phone:'}</span>
                                <span className="font-medium text-foreground" dir="ltr">{store.phone || store.user?.phone || '—'}</span>
                            </div>
                            <div className="flex justify-between items-start py-1 border-t border-border/50">
                                <span className="text-muted-foreground">{isRtl ? 'العنوان الفعلي:' : 'Physical Address:'}</span>
                                <span className="font-medium text-foreground text-end max-w-xs">{store.address || '—'}</span>
                            </div>
                            {store.deleted_at && (
                                <div className="flex justify-between items-center py-1 border-t border-border/50 text-destructive">
                                    <span>{isRtl ? 'تم الحذف المبدئي في:' : 'Soft Deleted On:'}</span>
                                    <span className="font-mono">{new Date(store.deleted_at).toLocaleString()}</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Store Descriptions */}
                {storeDesc && (
                    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-2">
                        <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <FileText className="size-4 text-primary" />
                            <span>{isRtl ? 'نبذة عن المتجر' : 'About Storefront'}</span>
                        </h2>
                        <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line">
                            {storeDesc}
                        </p>
                    </div>
                )}

                {/* Products Catalog Under Store */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <div className="p-4 sm:p-5 border-b border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <Package className="size-4 text-primary" />
                                <span>{isRtl ? `منتجات المتجر (${store.products?.length || 0})` : `Storefront Products (${store.products?.length || 0})`}</span>
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                {isRtl ? 'جميع المنتجات المسجلة في هذا المتجر.' : 'All inventory listed under this vendor storefront.'}
                            </p>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-start">
                            <thead className="bg-muted/40 border-b border-border/60 text-muted-foreground font-semibold uppercase text-[11px]">
                                <tr>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'المنتج' : 'Product'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'القسم' : 'Category'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'رمز المنتج (SKU)' : 'SKU'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'السعر' : 'Price'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'المخزون' : 'Stock'}</th>
                                    <th className="py-3 px-4 text-center">{isRtl ? 'الحالة' : 'Status'}</th>
                                    <th className="py-3 px-4 text-end">{isRtl ? 'الإجراء' : 'Action'}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {!store.products || store.products.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-8 text-center text-muted-foreground">
                                            {isRtl ? 'لم يقم هذا المتجر برفع أي منتجات حتى الآن.' : 'No products uploaded by this store yet.'}
                                        </td>
                                    </tr>
                                ) : (
                                    store.products.map((prod) => {
                                        const prodName = typeof prod.name === 'object' ? resolveBilingual(prod.name) : prod.name;
                                        const catName = prod.category?.name
                                            ? (typeof prod.category.name === 'object' ? resolveBilingual(prod.category.name) : prod.category.name)
                                            : '—';

                                        return (
                                            <tr key={prod.id} className="hover:bg-muted/20 transition-colors">
                                                <td className="py-3.5 px-4">
                                                    <div className="flex items-center gap-3">
                                                        {prod.thumbnail ? (
                                                            <img
                                                                src={prod.thumbnail}
                                                                alt={prodName}
                                                                className="size-10 rounded-lg object-cover border border-border/60 shrink-0"
                                                            />
                                                        ) : (
                                                            <div className="size-10 rounded-lg bg-muted flex items-center justify-center shrink-0 border border-border/60">
                                                                <Package className="size-5 text-muted-foreground" />
                                                            </div>
                                                        )}
                                                        <div>
                                                            <Link
                                                                href={`/admin/products/${prod.id}`}
                                                                className="font-bold text-foreground hover:text-primary hover:underline inline-flex items-center gap-1 group"
                                                            >
                                                                <span>{prodName}</span>
                                                                <Eye className="size-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                                                            </Link>
                                                            <div className="text-[11px] text-muted-foreground">
                                                                {isRtl ? `أُضيف ${new Date(prod.created_at).toLocaleDateString('ar-SA')}` : `Added ${new Date(prod.created_at).toLocaleDateString('en-US')}`}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4 font-medium text-foreground">
                                                    {catName}
                                                </td>
                                                <td className="py-3.5 px-4 text-center font-mono text-muted-foreground">
                                                    {prod.sku || '—'}
                                                </td>
                                                <td className="py-3.5 px-4 text-center font-bold text-foreground">
                                                    {format(prod.price)}
                                                </td>
                                                <td className="py-3.5 px-4 text-center font-medium">
                                                    {prod.stock_quantity}
                                                </td>
                                                <td className="py-3.5 px-4 text-center">
                                                    {getProductStatusBadge(prod.status)}
                                                </td>
                                                <td className="py-3.5 px-4 text-end">
                                                    <Button asChild size="sm" variant="outline" className="h-7 px-2.5 text-xs gap-1 font-medium hover:text-primary">
                                                        <Link href={`/admin/products/${prod.id}`}>
                                                            <Eye className="size-3.5" />
                                                            <span>{isRtl ? 'معاينة' : 'Inspect'}</span>
                                                        </Link>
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

                {/* Store Governance & Audit Logs Trail */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <div className="p-4 sm:p-5 border-b border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <Activity className="size-4 text-primary" />
                                <span>{isRtl ? `سجل تدقيق وحوكمة المتجر (${auditLogs.length})` : `Store Audit Trail & Governance (${auditLogs.length})`}</span>
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                {isRtl ? 'سجلات تلقائية لتعديل نسبة العمولة، تحديثات الحالة، والإجراءات الإشرافية لهذا المتجر.' : 'Automatic records of commission adjustments, status updates, and administrative moderations for this store.'}
                            </p>
                        </div>

                        <Link
                            href="/admin/audit-logs?q=Store"
                            className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium"
                        >
                            <span>{isRtl ? 'سجلات التدقيق العامة' : 'Global Audit Logs'}</span>
                            <ExternalLink className="size-3" />
                        </Link>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-start">
                            <thead className="bg-muted/40 border-b border-border/60 text-muted-foreground font-semibold uppercase text-[11px]">
                                <tr>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'التاريخ والوقت' : 'Timestamp'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'المستخدم / الدور' : 'Actor / Role'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'الإجراء' : 'Action'}</th>
                                    <th className="py-3 px-4 text-start">{isRtl ? 'التفاصيل والملاحظات' : 'Details & Note'}</th>
                                    <th className="py-3 px-4 text-end">{isRtl ? 'عنوان IP' : 'IP Address'}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {auditLogs.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="py-10 text-center text-muted-foreground">
                                            {isRtl ? 'لا توجد سجلات تدقيق لهذا المتجر حتى الآن.' : 'No audit trail entries for this storefront yet.'}
                                        </td>
                                    </tr>
                                ) : (
                                    auditLogs.map((log) => {
                                        const details = log.details || {};
                                        return (
                                            <tr key={log.id} className="hover:bg-muted/20 transition-colors">
                                                <td className="py-3 px-4 text-muted-foreground whitespace-nowrap font-mono text-[11px]">
                                                    {new Date(log.created_at).toLocaleString(isRtl ? 'ar-SA' : 'en-US')}
                                                </td>
                                                <td className="py-3 px-4 font-semibold text-foreground">
                                                    <div className="flex items-center gap-1.5">
                                                        <User className="size-3 text-primary" />
                                                        <span>{log.user_name || (isRtl ? 'النظام' : 'System')}</span>
                                                        {log.user_role && (
                                                            <Badge variant="outline" className="text-[9px] uppercase px-1 py-0">
                                                                {translateRole(log.user_role, isRtl)}
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4 font-bold text-foreground">
                                                    {translateAuditAction(log.action, isRtl)}
                                                </td>
                                                <td className="py-3 px-4 max-w-sm text-foreground">
                                                    {details.old_commission_rate !== undefined && details.new_commission_rate !== undefined ? (
                                                        <div className="space-y-0.5">
                                                            <div className="flex items-center gap-1.5 text-xs">
                                                                <span className="text-muted-foreground line-through font-mono">
                                                                    {Number(details.old_commission_rate).toFixed(2)}%
                                                                </span>
                                                                <span className="text-muted-foreground">➔</span>
                                                                <span className="font-bold text-primary font-mono">
                                                                    {Number(details.new_commission_rate).toFixed(2)}%
                                                                </span>
                                                            </div>
                                                            {details.note && (
                                                                <p className="text-[11px] text-muted-foreground italic">
                                                                    "{details.note}"
                                                                </p>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <span className="text-muted-foreground font-mono text-[11px] truncate block">
                                                            {JSON.stringify(details)}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3 px-4 text-end font-mono text-muted-foreground text-[11px]">
                                                    {log.ip_address || '127.0.0.1'}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Platform Commission Edit Modal */}
            <Dialog open={isCommissionModalOpen} onOpenChange={setIsCommissionModalOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-base">
                            <Percent className="size-4 text-primary" />
                            <span>{isRtl ? 'تعديل نسبة عمولة المنصة' : 'Edit Platform Commission Rate'}</span>
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            {isRtl ? (
                                <>تحديث نسبة العمولة المقتطعة من الطلبات المكتملة لمتجر <strong>{storeTitle}</strong>.</>
                            ) : (
                                <>Update the platform commission percentage deducted from orders completed by <strong>{storeTitle}</strong>.</>
                            )}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleUpdateCommission} className="space-y-4 py-2">
                        <div className="rounded-xl bg-muted/40 border border-border/60 p-3 text-xs space-y-1.5">
                            <div className="flex justify-between text-muted-foreground">
                                <span>{isRtl ? 'المتجر:' : 'Storefront:'}</span>
                                <span className="font-semibold text-foreground">{storeTitle}</span>
                            </div>
                            <div className="flex justify-between text-muted-foreground">
                                <span>{isRtl ? 'حساب التاجر:' : 'Vendor Account:'}</span>
                                <span className="font-semibold text-foreground">{store.user?.name || (isRtl ? 'غير محدد' : 'Unassigned')} ({store.user?.email || (isRtl ? 'لا يوجد بريد' : 'No email')})</span>
                            </div>
                            <div className="flex justify-between text-muted-foreground">
                                <span>{isRtl ? 'النسبة الحالية:' : 'Current Rate:'}</span>
                                <span className="font-bold text-foreground font-mono">{store.commission_rate}%</span>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="commission_rate" className="text-xs font-semibold">
                                {isRtl ? 'نسبة العمولة الجديدة (%)' : 'New Commission Rate (%)'} <span className="text-destructive">*</span>
                            </Label>
                            <div className="relative">
                                <Input
                                    id="commission_rate"
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.01"
                                    required
                                    value={commissionInput}
                                    onChange={(e) => setCommissionInput(e.target.value)}
                                    placeholder={isRtl ? 'مثال: 12.50' : 'e.g. 12.50'}
                                    className="pe-8 font-mono text-sm"
                                />
                                <span className="absolute end-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">%</span>
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                                {isRtl ? 'أدخل نسبة مئوية بين 0% و 100% (مثال: 10.00 لنسبة 10%).' : 'Enter a percentage between 0% and 100% (e.g. 10.00 for standard 10% fee).'}
                            </p>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="commission_note" className="text-xs font-semibold">
                                {isRtl ? 'سبب التعديل / ملاحظة التدقيق' : 'Audit Note / Reason'} <span className="text-muted-foreground font-normal">{isRtl ? '(اختياري)' : '(Optional)'}</span>
                            </Label>
                            <Textarea
                                id="commission_note"
                                rows={2}
                                value={commissionNote}
                                onChange={(e) => setCommissionNote(e.target.value)}
                                placeholder={isRtl ? 'مثال: تعديل شريحة المبيعات، اتفاقية تسويق خاصة...' : 'e.g. Volume tier adjustment, partner promotion agreement...'}
                                className="text-xs"
                            />
                        </div>

                        <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-3 text-[11px] text-blue-700 dark:text-blue-300 space-y-1">
                            <div className="font-semibold flex items-center gap-1.5">
                                <ShieldCheck className="size-3.5" />
                                <span>{isRtl ? 'سجل تدقيق تلقائي وإشعار عبر البريد' : 'Automatic Audit Trail & Email Notice'}</span>
                            </div>
                            <p className="leading-relaxed">
                                {isRtl ? (
                                    <>سيتم تسجيل هذا التعديل في <strong>سجلات التدقيق</strong> وإرسال إشعار رسمي بالبريد الإلكتروني إلى <strong>{store.user?.email || store.email || 'التاجر'}</strong>.</>
                                ) : (
                                    <>This modification will be recorded in the system <strong>Audit Logs</strong> and an official notice will be emailed directly to <strong>{store.user?.email || store.email || 'the vendor'}</strong>.</>
                                )}
                            </p>
                        </div>

                        <DialogFooter className="gap-2 sm:gap-0 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setIsCommissionModalOpen(false)}
                                disabled={isActing}
                            >
                                {isRtl ? 'إلغاء' : 'Cancel'}
                            </Button>
                            <Button
                                type="submit"
                                size="sm"
                                disabled={isActing || !commissionInput}
                                className="gap-1.5 font-semibold"
                            >
                                {isActing ? (isRtl ? 'جاري الحفظ...' : 'Saving...') : (isRtl ? 'حفظ وإشعار التاجر' : 'Save & Notify Vendor')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </PanelLayout>
    );
}
