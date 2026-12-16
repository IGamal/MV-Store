import { useSyncExternalStore } from 'react';
import { translations, type Locale, type TranslationKey } from '@/lang/translations';

const STORAGE_KEY = 'mvstore_locale';
const listeners = new Set<() => void>();

const getStoredLocale = (): Locale => {
    if (typeof window === 'undefined') {
        return 'en';
    }

    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'ar' || stored === 'en') {
        return stored;
    }

    // Check cookie as fallback
    const match = document.cookie.match(/(?:^|;\s*)locale=(ar|en)/);
    if (match) {
        return match[1] as Locale;
    }

    // Default to document lang if set, otherwise 'en'
    const docLang = document.documentElement.lang;
    return docLang === 'ar' ? 'ar' : 'en';
};

const applyLocale = (locale: Locale): void => {
    if (typeof document === 'undefined') {
        return;
    }

    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';

    if (locale === 'ar') {
        document.documentElement.classList.add('rtl');
        document.documentElement.classList.remove('ltr');
    } else {
        document.documentElement.classList.add('ltr');
        document.documentElement.classList.remove('rtl');
    }
};

let currentLocale: Locale = typeof window !== 'undefined' ? getStoredLocale() : 'en';
if (typeof window !== 'undefined') {
    applyLocale(currentLocale);
}

const subscribe = (callback: () => void) => {
    listeners.add(callback);
    return () => listeners.delete(callback);
};

const notify = (): void => listeners.forEach((l) => l());

export function initializeLocale(): void {
    if (typeof window === 'undefined') {
        return;
    }

    currentLocale = getStoredLocale();
    applyLocale(currentLocale);
}

export function useLocale() {
    const locale: Locale = useSyncExternalStore(
        subscribe,
        () => currentLocale,
        () => 'en',
    );

    const setLocale = (newLocale: Locale) => {
        currentLocale = newLocale;
        if (typeof window !== 'undefined') {
            localStorage.setItem(STORAGE_KEY, newLocale);
            document.cookie = `locale=${newLocale};path=/;max-age=${365 * 24 * 60 * 60};SameSite=Lax`;
        }
        applyLocale(newLocale);
        notify();
    };

    const isRtl = locale === 'ar';

    const t = (key: TranslationKey, fallback?: string): string => {
        const dict = translations[locale] || translations.en;
        return (dict as Record<string, string>)[key] || fallback || key;
    };

    /**
     * Helper to resolve bilingual JSON columns from the database:
     * e.g. { en: "iPhone", ar: "آيفون" }
     */
    const resolveBilingual = (
        data: Record<string, string> | string | null | undefined,
        fallback = '',
    ): string => {
        if (!data) return fallback;
        if (typeof data === 'string') return data;
        return data[locale] || data.en || data.ar || fallback;
    };

    return {
        locale,
        isRtl,
        dir: isRtl ? 'rtl' : 'ltr',
        setLocale,
        t,
        resolveBilingual,
    };
}
