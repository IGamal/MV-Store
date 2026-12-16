import LanguageThemeControls from '@/components/language-theme-controls';
import CurrencySwitcher from '@/components/currency-switcher';
import { useLocale } from '@/hooks/use-locale';
import { Store, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from '@inertiajs/react';

export default function StoreTopBar() {
    const { t, isRtl } = useLocale();

    return (
        <aside
            aria-label={isRtl ? 'شريط الإعلانات' : 'Announcement bar'}
            className="w-full border-b border-border/50 bg-muted/60 text-muted-foreground text-xs backdrop-blur-sm"
        >
            <div className="mx-auto flex h-10 sm:h-9 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
                {/* Left: Multi-Vendor Badge & Assurance */}
                <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                    <span className="inline-flex items-center gap-1.5 font-medium text-foreground min-w-0">
                        <Sparkles className="size-3 text-primary shrink-0" />
                        <span className="truncate">{t('nav.multivendor_badge')}</span>
                    </span>
                    <span className="hidden sm:inline-block text-border shrink-0">•</span>
                    <span className="hidden sm:inline-flex items-center gap-1 text-muted-foreground truncate">
                        <ShieldCheck className="size-3 text-emerald-500 shrink-0" />
                        <span className="truncate">{isRtl ? 'تجار معتمدون وضمان حماية الدفع' : 'Verified Merchants & Secure Escrow'}</span>
                    </span>
                </div>

                {/* Right: Vendor link & Above Language/Theme Switcher */}
                <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
                    <Link
                        href="/register"
                        className="hidden md:inline-flex items-center gap-1.5 font-medium text-primary hover:underline transition-colors whitespace-nowrap"
                    >
                        <Store className="size-3" />
                        <span>{t('nav.become_vendor')}</span>
                    </Link>

                    <div className="h-3.5 w-px bg-border/80 hidden md:block" />

                    {/* Currency Converter */}
                    <CurrencySwitcher />

                    {/* Language & Theme Switcher From Above */}
                    <LanguageThemeControls compact />
                </div>
            </div>
        </aside>
    );
}
