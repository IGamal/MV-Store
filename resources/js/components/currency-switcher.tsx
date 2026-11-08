import React from 'react';
import { router, usePage } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { DollarSign, Check } from 'lucide-react';

const CURRENCIES = [
    { code: 'USD', symbol: '$', name: 'USD ($)' },
    { code: 'SAR', symbol: 'SAR', name: 'SAR (ر.س)' },
    { code: 'AED', symbol: 'AED', name: 'AED (د.إ)' },
    { code: 'EUR', symbol: '€', name: 'EUR (€)' },
    { code: 'EGP', symbol: 'EGP', name: 'EGP (ج.م)' },
];

export default function CurrencySwitcher() {
    const page = usePage();
    const currentCurrency = (page.props as any).currentCurrency || 'USD';

    const handleSelect = (code: string) => {
        router.post('/currency/switch', { currency: code }, { preserveScroll: true });
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1 px-2 text-xs font-bold border-border/70 bg-card hover:bg-muted/80 shadow-2xs"
                    aria-label="Select Currency"
                >
                    <DollarSign className="size-3 text-primary" />
                    <span>{currentCurrency}</span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-36 text-xs">
                {CURRENCIES.map((curr) => (
                    <DropdownMenuItem
                        key={curr.code}
                        onClick={() => handleSelect(curr.code)}
                        className="flex items-center justify-between cursor-pointer text-xs font-medium"
                    >
                        <span>{curr.name}</span>
                        {currentCurrency === curr.code && <Check className="size-3 text-primary" />}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
