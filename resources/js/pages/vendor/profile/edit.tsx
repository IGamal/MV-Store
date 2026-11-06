import { Head, useForm } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { UserCheck, Save, Lock, Mail, Phone, User } from 'lucide-react';

interface VendorProfileProps {
    user: {
        id: number;
        name: string;
        email: string;
        phone?: string | null;
    };
    store?: {
        name: { en: string; ar: string };
    } | null;
}

export default function VendorProfileEdit({ user, store }: VendorProfileProps) {
    const { t, resolveBilingual } = useLocale();

    const form = useForm({
        name: user.name || '',
        phone: user.phone || '',
        password: '',
        password_confirmation: '',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.put('/vendor/profile', {
            onSuccess: () => {
                form.setData('password', '');
                form.setData('password_confirmation', '');
            },
        });
    };

    return (
        <PanelLayout variant="vendor" title="Edit Vendor Profile">
            <Head title="Edit Profile - Vendor Portal" />

            <div className="space-y-6 max-w-2xl">
                {/* Header */}
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                        <UserCheck className="size-6 text-primary" />
                        <span>{t('panel.edit_profile')}</span>
                    </h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Manage your vendor merchant account credentials, name, and contact details.
                    </p>
                </div>

                {/* Profile Form */}
                <form onSubmit={handleSubmit} className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs space-y-5">
                    <div className="space-y-1.5">
                        <Label htmlFor="v_name">{t('auth.name')}</Label>
                        <Input
                            id="v_name"
                            value={form.data.name}
                            onChange={(e) => form.setData('name', e.target.value)}
                            required
                        />
                        {form.errors.name && (
                            <p className="text-xs text-destructive">{form.errors.name}</p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="v_email">{t('auth.email')}</Label>
                        <Input
                            id="v_email"
                            value={user.email}
                            disabled
                            className="bg-muted/50 cursor-not-allowed"
                        />
                        <p className="text-[11px] text-muted-foreground">
                            Email cannot be changed directly. Contact administration if an update is required.
                        </p>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="v_phone">Contact Phone</Label>
                        <Input
                            id="v_phone"
                            value={form.data.phone}
                            onChange={(e) => form.setData('phone', e.target.value)}
                            placeholder="+966500000000"
                        />
                    </div>

                    <div className="pt-3 border-t border-border space-y-4">
                        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                            <Lock className="size-3.5" />
                            <span>Change Password (Leave blank to keep current)</span>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="v_pass">New Password</Label>
                            <Input
                                id="v_pass"
                                type="password"
                                value={form.data.password}
                                onChange={(e) => form.setData('password', e.target.value)}
                                placeholder="••••••••"
                            />
                            {form.errors.password && (
                                <p className="text-xs text-destructive">{form.errors.password}</p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="v_pass_conf">Confirm New Password</Label>
                            <Input
                                id="v_pass_conf"
                                type="password"
                                value={form.data.password_confirmation}
                                onChange={(e) => form.setData('password_confirmation', e.target.value)}
                                placeholder="••••••••"
                            />
                        </div>
                    </div>

                    <div className="pt-2 flex justify-end">
                        <Button type="submit" disabled={form.processing} className="gap-2 font-semibold shadow-xs">
                            <Save className="size-4" />
                            <span>{t('action.save')}</span>
                        </Button>
                    </div>
                </form>
            </div>
        </PanelLayout>
    );
}
