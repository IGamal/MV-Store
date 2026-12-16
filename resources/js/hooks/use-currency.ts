import { usePage } from '@inertiajs/react';
import { useLocale } from '@/hooks/use-locale';

export interface CurrencyItem {
    symbol: string;
    symbol_ar?: string;
    rate: number;
    name: string;
    name_ar?: string;
}

export const DEFAULT_CURRENCIES: Record<string, CurrencyItem> = {
    USD: { symbol: '$', symbol_ar: '$', rate: 1.0, name: 'US Dollar', name_ar: 'دولار أمريكي' },
    SAR: { symbol: 'SAR', symbol_ar: 'ر.س', rate: 3.75, name: 'Saudi Riyal', name_ar: 'ريال سعودي' },
    AED: { symbol: 'AED', symbol_ar: 'د.إ', rate: 3.67, name: 'UAE Dirham', name_ar: 'درهم إماراتي' },
    EUR: { symbol: '€', symbol_ar: '€', rate: 0.92, name: 'Euro', name_ar: 'يورو' },
    EGP: { symbol: 'EGP', symbol_ar: 'ج.م', rate: 48.50, name: 'Egyptian Pound', name_ar: 'جنيه مصري' },
};

export function useCurrency() {
    const page = usePage();
    const { isRtl } = useLocale();
    const props = page.props as any;

    const currentCode: string = props.currency?.code || props.currentCurrency || 'USD';
    const currencyData: CurrencyItem =
        props.currency ||
        DEFAULT_CURRENCIES[currentCode] ||
        DEFAULT_CURRENCIES.USD;

    const rate = Number(currencyData.rate) || DEFAULT_CURRENCIES[currentCode]?.rate || 1.0;
    const symbol = isRtl && currencyData.symbol_ar ? currencyData.symbol_ar : (currencyData.symbol || currentCode);

    /**
     * Converts a base USD number to the active currency value.
     */
    const convert = (amountInUsd: number | string | null | undefined): number => {
        const num = Number(amountInUsd) || 0;
        return num * rate;
    };

    /**
     * Formats an amount with commas and 2 decimals.
     */
    const formatNumber = (amountInUsd: number | string | null | undefined): string => {
        const converted = convert(amountInUsd);
        return converted.toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
    };

    /**
     * Formats an amount given in base USD into the active currency with its symbol.
     * e.g.
     * USD -> $500.00
     * EUR -> €460.00
     * SAR -> SAR 1,875.00 (or 1,875.00 ر.س in RTL)
     * EGP -> EGP 24,250.00 (or 24,250.00 ج.م in RTL)
     */
    const format = (amountInUsd: number | string | null | undefined): string => {
        const formattedNum = formatNumber(amountInUsd);

        if (symbol === '$' || symbol === '€') {
            return `${symbol}${formattedNum}`;
        }

        if (isRtl) {
            return `${formattedNum} ${symbol}`;
        }

        return `${symbol} ${formattedNum}`;
    };

    return {
        code: currentCode,
        currency: currentCode,
        rate,
        symbol,
        name: isRtl && currencyData.name_ar ? currencyData.name_ar : (currencyData.name || currentCode),
        convert,
        format,
        formatNumber,
        currencies: props.currency?.currencies || DEFAULT_CURRENCIES,
    };
}
