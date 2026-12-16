import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAppearance } from '@/hooks/use-appearance';
import { useLocale } from '@/hooks/use-locale';
import { Globe, Moon, Sun, Monitor, Check } from 'lucide-react';

export default function LanguageThemeControls({
    className = '',
    compact = false,
}: {
    className?: string;
    compact?: boolean;
}) {
    const { locale, setLocale, isRtl, t } = useLocale();
    const { appearance, updateAppearance } = useAppearance();

    return (
        <div className={`flex items-center ${compact ? 'gap-1.5 sm:gap-2' : 'gap-2'} ${className}`}>
            {/* Language Switcher Dropdown */}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        variant="outline"
                        size={compact ? 'sm' : 'default'}
                        className="h-8 gap-1.5 px-2.5 text-xs font-medium border-border/70 bg-card hover:bg-muted/80 shadow-2xs"
                        aria-label={t('lang.select')}
                        data-test="language-menu-trigger"
                    >
                        <Globe className="size-3.5 text-muted-foreground" />
                        <span className="font-semibold">
                            {locale === 'ar' ? 'العربية' : 'EN'}
                        </span>
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align={isRtl ? 'start' : 'end'} className="w-36">
                    <DropdownMenuItem
                        onClick={() => setLocale('en')}
                        className="flex items-center justify-between cursor-pointer text-xs"
                    >
                        <span className="flex items-center gap-2">
                            <span>🇺🇸</span>
                            <span>English</span>
                        </span>
                        {locale === 'en' && <Check className="size-3.5 text-primary" />}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                        onClick={() => setLocale('ar')}
                        className="flex items-center justify-between cursor-pointer text-xs"
                    >
                        <span className="flex items-center gap-2">
                            <span>🇸🇦</span>
                            <span className="font-arabic font-medium">العربية</span>
                        </span>
                        {locale === 'ar' && <Check className="size-3.5 text-primary" />}
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            {/* Theme Switcher Dropdown */}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        variant="outline"
                        size={compact ? 'sm' : 'default'}
                        className="h-8 w-8 p-0 border-border/70 bg-card hover:bg-muted/80 shadow-2xs"
                        aria-label={t('theme.title')}
                        data-test="theme-menu-trigger"
                    >
                        <Sun className="size-3.5 rotate-0 scale-100 transition-transform dark:-rotate-90 dark:scale-0 text-amber-500" />
                        <Moon className="absolute size-3.5 rotate-90 scale-0 transition-transform dark:rotate-0 dark:scale-100 text-sky-400" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align={isRtl ? 'start' : 'end'} className="w-32">
                    <DropdownMenuItem
                        onClick={() => updateAppearance('light')}
                        className="flex items-center justify-between cursor-pointer text-xs"
                    >
                        <span className="flex items-center gap-2">
                            <Sun className="size-3.5 text-amber-500" />
                            <span>{t('theme.light')}</span>
                        </span>
                        {appearance === 'light' && <Check className="size-3.5 text-primary" />}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                        onClick={() => updateAppearance('dark')}
                        className="flex items-center justify-between cursor-pointer text-xs"
                    >
                        <span className="flex items-center gap-2">
                            <Moon className="size-3.5 text-sky-400" />
                            <span>{t('theme.dark')}</span>
                        </span>
                        {appearance === 'dark' && <Check className="size-3.5 text-primary" />}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                        onClick={() => updateAppearance('system')}
                        className="flex items-center justify-between cursor-pointer text-xs"
                    >
                        <span className="flex items-center gap-2">
                            <Monitor className="size-3.5 text-muted-foreground" />
                            <span>{t('theme.system')}</span>
                        </span>
                        {appearance === 'system' && <Check className="size-3.5 text-primary" />}
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
}
