import { Head, setLayoutProps } from '@inertiajs/react';
import AppearanceTabs from '@/components/appearance-tabs';
import Heading from '@/components/heading';
import { edit as editAppearance } from '@/routes/appearance';
import { useLocale } from '@/hooks/use-locale';

export default function Appearance() {
    const { isRtl } = useLocale();

    setLayoutProps({
        breadcrumbs: [
            {
                title: isRtl ? 'إعدادات المظهر والسمات' : 'Appearance settings',
                href: editAppearance(),
            },
        ],
    });

    return (
        <>
            <Head title={isRtl ? 'إعدادات المظهر والسمات' : 'Appearance settings'} />

            <h1 className="sr-only">{isRtl ? 'إعدادات المظهر والسمات' : 'Appearance settings'}</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title={isRtl ? 'إعدادات المظهر والسمات' : 'Appearance settings'}
                    description={
                        isRtl
                            ? 'تحديث إعدادات المظهر والسمات الداكنة والفاتحة لحسابك'
                            : 'Update the appearance settings for your account'
                    }
                />
                <AppearanceTabs />
            </div>
        </>
    );
}
