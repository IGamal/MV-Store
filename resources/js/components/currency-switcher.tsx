import React from 'react';
import { router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Coins, Check } from 'lucide-react';
import { useCurrency, DEFAULT_CURRENCIES } from '@/hooks/use-currency';
import { useLocale } from '@/hooks/use-locale';

const CURRENCIES = [
    { code: 'USD', symbol: '$', name: 'USD ($)', rate: 1.0, sub: '1.00 / $' },
    { code: 'SAR', symbol: 'SAR', name: 'SAR (ر.س)', rate: 3.75, sub: '3.75 / $' },
    { code: 'AED', symbol: 'AED', name: 'AED (د.إ)', rate: 3.67, sub: '3.67 / $' },
    { code: 'EUR', symbol: '€', name: 'EUR (€)', rate: 0.92, sub: '0.92 / $' },
    { code: 'EGP', symbol: 'EGP', name: 'EGP (ج.م)', rate: 48.50, sub: '48.50 / $' },
];

export default function CurrencySwitcher() {
    const { code: currentCurrency } = useCurrency();
    const { isRtl } = useLocale();

    const handleSelect = (code: string) => {
        router.post('/currency/switch', { currency: code }, { preserveScroll: true });
    };

    const currentItem = CURRENCIES.find((c) => c.code === currentCurrency) || CURRENCIES[0];

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1.5 px-2.5 text-xs font-bold border-border/70 bg-card hover:bg-muted/80 shadow-2xs cursor-pointer"
                    aria-label={isRtl ? 'اختر العملة' : 'Select Currency'}
                >
                    <Coins className="size-3.5 text-primary" />
                    <span>{currentCurrency}</span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 text-xs p-1">
                <div className="px-2 py-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider border-b border-border/60 mb-1">
                    {isRtl ? 'اختر عملة المتجر' : 'Select Store Currency'}
                </div>
                {CURRENCIES.map((curr) => (
                    <DropdownMenuItem
                        key={curr.code}
                        onClick={() => handleSelect(curr.code)}
                        className="flex items-center justify-between cursor-pointer py-1.5 px-2 rounded-md hover:bg-muted/80 text-xs font-medium"
                    >
                        <div className="flex flex-col">
                            <span className="font-semibold text-foreground">{curr.name}</span>
                            <span className="text-[10px] text-muted-foreground">{curr.sub}</span>
                        </div>
                        {currentCurrency === curr.code && <Check className="size-3.5 text-primary shrink-0" />}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
