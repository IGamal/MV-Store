import { Head, useForm } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Store as StoreIcon, Save, Mail, Phone, MapPin, ShieldCheck, CheckCircle2 } from 'lucide-react';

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
    commission_rate: string;
    balance: string;
}

export default function VendorStore({ store }: { store: StoreData }) {
    const { t } = useLocale();

    const form = useForm({
        name_en: store?.name?.en || '',
        name_ar: store?.name?.ar || '',
        description_en: store?.description?.en || '',
        description_ar: store?.description?.ar || '',
        email: store?.email || '',
        phone: store?.phone || '',
        address: store?.address || '',
        logo: store?.logo || '',
        banner: store?.banner || '',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.put('/vendor/store');
    };

    return (
        <PanelLayout variant="vendor" title="Manage Store Profile">
            <Head title="My Store - Vendor Portal" />

            <div className="space-y-6 max-w-4xl">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <StoreIcon className="size-6 text-primary" />
                            <span>{t('panel.my_store')}</span>
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            Update your bilingual storefront information visible to platform customers.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <span
                            className={`text-xs font-bold px-3 py-1 rounded-full uppercase ${
                                store?.status === 'approved'
                                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                    : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                            }`}
                        >
                            Status: {store?.status}
                        </span>
                    </div>
                </div>

                {/* Form Card */}
                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Bilingual Store Title */}
                    <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs space-y-4">
                        <h2 className="text-sm font-bold text-foreground uppercase tracking-wider">
                            Store Titles (Bilingual)
                        </h2>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="st_title_en">Store Title (English)</Label>
                                <Input
                                    id="st_title_en"
                                    value={form.data.name_en}
                                    onChange={(e) => form.setData('name_en', e.target.value)}
                                    placeholder="e.g. Apex Electronics"
                                    required
                                />
                                {form.errors.name_en && (
                                    <p className="text-xs text-destructive">{form.errors.name_en}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="st_title_ar">اسم المتجر (باللغة العربية)</Label>
                                <Input
                                    id="st_title_ar"
                                    dir="rtl"
                                    value={form.data.name_ar}
                                    onChange={(e) => form.setData('name_ar', e.target.value)}
                                    placeholder="مثال: إلكترونيات القمة"
                                    required
                                />
                                {form.errors.name_ar && (
                                    <p className="text-xs text-destructive">{form.errors.name_ar}</p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Bilingual Description */}
                    <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs space-y-4">
                        <h2 className="text-sm font-bold text-foreground uppercase tracking-wider">
                            Store Descriptions (Bilingual)
                        </h2>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="st_desc_en">About Store (English)</Label>
                                <textarea
                                    id="st_desc_en"
                                    rows={4}
                                    className="w-full rounded-md border border-input bg-background p-2.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                                    value={form.data.description_en}
                                    onChange={(e) => form.setData('description_en', e.target.value)}
                                    placeholder="Tell customers about your store story, products, and mission..."
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="st_desc_ar">نبذة عن المتجر (باللغة العربية)</Label>
                                <textarea
                                    id="st_desc_ar"
                                    dir="rtl"
                                    rows={4}
                                    className="w-full rounded-md border border-input bg-background p-2.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                                    value={form.data.description_ar}
                                    onChange={(e) => form.setData('description_ar', e.target.value)}
                                    placeholder="نبذة عن متجرك، المنتجات التي تقدمها، وضمانات الجودة..."
                                />
                            </div>
                        </div>
                    </div>

                    {/* Contact & Address */}
                    <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs space-y-4">
                        <h2 className="text-sm font-bold text-foreground uppercase tracking-wider">
                            Store Contact & Location
                        </h2>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="st_email">Customer Support Email</Label>
                                <Input
                                    id="st_email"
                                    type="email"
                                    value={form.data.email}
                                    onChange={(e) => form.setData('email', e.target.value)}
                                    placeholder="support@yourstore.com"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="st_phone">Phone Number</Label>
                                <Input
                                    id="st_phone"
                                    value={form.data.phone}
                                    onChange={(e) => form.setData('phone', e.target.value)}
                                    placeholder="+966500000000"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="st_address">Physical Address / Warehouse Location</Label>
                            <Input
                                id="st_address"
                                value={form.data.address}
                                onChange={(e) => form.setData('address', e.target.value)}
                                placeholder="City, Street, Building Number"
                            />
                        </div>
                    </div>

                    {/* Save Button */}
                    <div className="flex justify-end">
                        <Button type="submit" size="lg" disabled={form.processing} className="gap-2 font-semibold shadow-xs">
                            <Save className="size-4" />
                            <span>{t('action.save')}</span>
                        </Button>
                    </div>
                </form>
            </div>
        </PanelLayout>
    );
}
