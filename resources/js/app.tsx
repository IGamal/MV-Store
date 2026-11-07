// import { createInertiaApp } from '@inertiajs/react';
// import { Toaster } from '@/components/ui/sonner';
// import { TooltipProvider } from '@/components/ui/tooltip';
// import { initializeTheme } from '@/hooks/use-appearance';
// import { initializeLocale } from '@/hooks/use-locale';
// import AppLayout from '@/layouts/app-layout';
// import AuthLayout from '@/layouts/auth-layout';
// import SettingsLayout from '@/layouts/settings/layout';
//
// const appName = import.meta.env.VITE_APP_NAME || 'Laravel';
//
// void createInertiaApp({
//     title: (title) => (title ? `${title} - ${appName}` : appName),
//     layout: (name) => {
//         switch (true) {
//             case name === 'welcome':
//             case name === 'search':
//             case name === 'checkout':
//             case name === 'wishlist' || name.startsWith('wishlist/'):
//             case name.startsWith('products/'):
//             case name.startsWith('customer/'):
//             case name.startsWith('admin/'):
//             case name.startsWith('vendor/'):
//                 return null;
//             case name.startsWith('auth/'):
//                 return AuthLayout;
//             case name.startsWith('settings/'):
//                 return [AppLayout, SettingsLayout];
//             default:
//                 return AppLayout;
//         }
//     },
//     strictMode: true,
//     withApp(app) {
//         return (
//             <TooltipProvider delayDuration={0}>
//                 {app}
//                 <Toaster />
//             </TooltipProvider>
//         );
//     },
//     progress: {
//         color: '#6366f1',
//         showSpinner: false,
//         delay: 150,
//     },
// });
//
// // This will set light / dark mode and language / RTL on load...
// initializeTheme();
// initializeLocale();
import '../css/app.css';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import React from 'react';

import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import { initializeLocale } from '@/hooks/use-locale';

import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

// دالة تحديد الـ Layout تلقائياً بناءً على اسم الصفحة ومسارها
const getDefaultLayout = (name: string) => {
    // الصفحات التي لا تحتاج إلى أي Layout افتراضي
    if (
        name === 'welcome' ||
        name === 'search' ||
        name === 'checkout' ||
        name === 'wishlist' ||
        name.startsWith('wishlist/') ||
        name.startsWith('products/') ||
        name.startsWith('customer/') ||
        name.startsWith('admin/') ||
        name.startsWith('vendor/')
    ) {
        return undefined;
    }

    // صفحات تسجيل الدخول والمصادقة
    if (name.startsWith('auth/')) {
        return (page: React.ReactNode) => <AuthLayout>{page}</AuthLayout>;
    }

    // صفحات الإعدادات (تطبيق Layout الإعدادات داخل الـ AppLayout العام)
    if (name.startsWith('settings/')) {
        return (page: React.ReactNode) => (
            <AppLayout>
                <SettingsLayout>{page}</SettingsLayout>
            </AppLayout>
        );
    }

    // الـ Layout الافتراضي لباقي صفحات الموقع
    return (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
};

void createInertiaApp({
    title: (title: string) => (title ? `${title} - ${appName}` : appName),

    resolve: async (name: string) => {
        const pages = import.meta.glob('./Pages/**/*.tsx');
        const page: any = await resolvePageComponent(`./Pages/${name}.tsx`, pages);

        // إذا لم تقم الصفحة بتعريف Layout خاص بها داخل ملفها، يتم تطبيق الـ Layout التلقائي
        if (page.default.layout === undefined) {
            page.default.layout = getDefaultLayout(name);
        }

        return page;
    },

    setup({ el, App, props }) {
        const root = createRoot(el);

        root.render(
            <TooltipProvider delayDuration={0}>
                <App {...props} />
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

// تهيئة الثيم واللغة عند التحميل
initializeTheme();
initializeLocale();
