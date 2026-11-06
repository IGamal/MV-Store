import React from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { SortDirection } from '@/hooks/use-table-sort';

export interface SortableHeaderProps
    extends Omit<React.ThHTMLAttributes<HTMLTableCellElement>, 'align'> {
    sortKey: string;
    currentKey: string | null;
    currentDirection: SortDirection;
    onSort: (key: string) => void;
    children: React.ReactNode;
    align?: 'start' | 'center' | 'end';
}

export function SortableHeader({
    sortKey,
    currentKey,
    currentDirection,
    onSort,
    children,
    align = 'start',
    className = '',
    ...props
}: SortableHeaderProps) {
    const isActive = currentKey === sortKey;

    const alignClass =
        align === 'end'
            ? 'justify-end text-end ms-auto'
            : align === 'center'
            ? 'justify-center text-center mx-auto'
            : 'justify-start text-start';

    return (
        <th
            className={`py-3.5 px-4 select-none ${className}`}
            aria-sort={isActive ? (currentDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
            {...props}
        >
            <button
                type="button"
                onClick={() => onSort(sortKey)}
                className={`group flex items-center gap-1.5 font-semibold uppercase tracking-wider text-[11px] transition-all cursor-pointer rounded-md py-1 px-1.5 -mx-1.5 hover:bg-muted/80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary ${alignClass} ${
                    isActive ? 'text-primary font-bold' : 'text-muted-foreground hover:text-foreground'
                }`}
                title={`Sort by ${typeof children === 'string' ? children : sortKey}`}
            >
                <span>{children}</span>
                <span
                    className={`inline-flex shrink-0 transition-all ${
                        isActive
                            ? 'text-primary'
                            : 'text-muted-foreground/40 group-hover:text-muted-foreground'
                    }`}
                >
                    {isActive ? (
                        currentDirection === 'asc' ? (
                            <ArrowUp className="size-3.5 stroke-[2.5]" />
                        ) : (
                            <ArrowDown className="size-3.5 stroke-[2.5]" />
                        )
                    ) : (
                        <ArrowUpDown className="size-3.5 opacity-60 group-hover:opacity-100" />
                    )}
                </span>
            </button>
        </th>
    );
}

export default SortableHeader;
