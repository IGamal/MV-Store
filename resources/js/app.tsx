import { createInertiaApp } from '@inertiajs/react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import { useFlashToast } from '@/hooks/use-flash-toast';
import { initializeLocale } from '@/hooks/use-locale';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';

// Initialize theme and locale synchronously before creating the Inertia app
initializeTheme();
initializeLocale();

function FlashToastListener() {
    useFlashToast();
    return null;
}

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case name === 'welcome':
            case name === 'search':
            case name === 'checkout':
            case name === 'wishlist' || name.startsWith('wishlist/'):
            case name.startsWith('help'):
            case name.startsWith('stores'):
            case name.startsWith('cs/'):
            case name.startsWith('products/'):
            case name.startsWith('customer/'):
            case name.startsWith('admin/'):
            case name.startsWith('vendor/'):
            case name.startsWith('storefront/'):
                return null;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return SettingsLayout;
            default:
                return null;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <FlashToastListener />
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: '#6366f1',
        showSpinner: false,
        delay: 150,
    },
});
