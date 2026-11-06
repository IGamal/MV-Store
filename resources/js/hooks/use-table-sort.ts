import { useState, useMemo } from 'react';

export type SortDirection = 'asc' | 'desc';

export interface UseTableSortOptions<T> {
    defaultKey?: string;
    defaultDirection?: SortDirection;
    selectors?: Record<string, (item: T) => unknown>;
}

export function useTableSort<T>(
    items: T[],
    options: UseTableSortOptions<T> = {}
) {
    const [sortKey, setSortKey] = useState<string | null>(options.defaultKey ?? null);
    const [sortDirection, setSortDirection] = useState<SortDirection>(options.defaultDirection ?? 'asc');

    const handleSort = (key: string) => {
        if (sortKey === key) {
            setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortKey(key);
            setSortDirection('asc');
        }
    };

    const resetSort = () => {
        setSortKey(options.defaultKey ?? null);
        setSortDirection(options.defaultDirection ?? 'asc');
    };

    const sortedItems = useMemo(() => {
        if (!sortKey || !Array.isArray(items)) return items;

        const customSelector = options.selectors?.[sortKey];

        const defaultSelector = (item: unknown): unknown => {
            if (item == null) return null;
            const parts = sortKey.split('.');
            let val: any = item;
            for (const part of parts) {
                if (val == null) return null;
                val = val[part];
            }
            return val;
        };

        const selector = customSelector ?? defaultSelector;

        return [...items].sort((a, b) => {
            let valA = selector(a);
            let valB = selector(b);

            // Handle bilingual object: { en: '...', ar: '...' }
            if (valA && typeof valA === 'object' && ('en' in (valA as any) || 'ar' in (valA as any))) {
                valA = (valA as any).en || (valA as any).ar || '';
            }
            if (valB && typeof valB === 'object' && ('en' in (valB as any) || 'ar' in (valB as any))) {
                valB = (valB as any).en || (valB as any).ar || '';
            }

            // Push nulls/undefined to bottom
            if (valA == null && valB == null) return 0;
            if (valA == null) return 1;
            if (valB == null) return -1;

            // Numeric comparison
            const numA = typeof valA === 'number' ? valA : Number(valA);
            const numB = typeof valB === 'number' ? valB : Number(valB);
            const isNumeric =
                !isNaN(numA) &&
                !isNaN(numB) &&
                typeof valA !== 'boolean' &&
                typeof valB !== 'boolean' &&
                String(valA).trim() !== '' &&
                String(valB).trim() !== '';

            let comparison = 0;
            if (isNumeric) {
                comparison = numA - numB;
            } else if (typeof valA === 'boolean' && typeof valB === 'boolean') {
                comparison = valA === valB ? 0 : valA ? -1 : 1;
            } else {
                // String comparison
                comparison = String(valA).localeCompare(String(valB), undefined, {
                    numeric: true,
                    sensitivity: 'base',
                });
            }

            return sortDirection === 'asc' ? comparison : -comparison;
        });
    }, [items, sortKey, sortDirection, options.selectors]);

    return {
        sortedItems,
        sortKey,
        sortDirection,
        handleSort,
        resetSort,
        setSortKey,
        setSortDirection,
    };
}
