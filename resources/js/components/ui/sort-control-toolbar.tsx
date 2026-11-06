import { ArrowDownAZ, ArrowUpZA, RotateCcw } from 'lucide-react';
import { SortDirection } from '@/hooks/use-table-sort';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/hooks/use-locale';

export interface SortOption {
    key: string;
    label: string;
}

interface SortControlToolbarProps {
    options: SortOption[];
    sortKey: string | null;
    sortDirection: SortDirection;
    onSort: (key: string) => void;
    onToggleDirection: () => void;
    onReset?: () => void;
    totalCount?: number;
    countLabel?: string;
    className?: string;
}

export function SortControlToolbar({
    options,
    sortKey,
    sortDirection,
    onSort,
    onToggleDirection,
    onReset,
    totalCount,
    countLabel = 'Items',
    className = '',
}: SortControlToolbarProps) {
    const { t } = useLocale();

    return (
        <div className={`flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-card border border-border/70 text-xs shadow-xs ${className}`}>
            <div className="flex items-center gap-2">
                {totalCount !== undefined && (
                    <span className="font-semibold text-foreground px-2 py-0.5 rounded-md bg-muted/60 border border-border/50 text-[11px]">
                        {totalCount} {countLabel}
                    </span>
                )}
                <span className="text-muted-foreground hidden sm:inline">
                    {t('sort.sort_by')}:
                </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap ms-auto">
                <div className="flex items-center gap-1 bg-muted/40 p-1 rounded-lg border border-border/50">
                    {options.map((opt) => {
                        const isSelected = sortKey === opt.key;
                        return (
                            <button
                                key={opt.key}
                                type="button"
                                onClick={() => onSort(opt.key)}
                                className={`cursor-pointer px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                                    isSelected
                                        ? 'bg-primary text-primary-foreground shadow-xs font-semibold'
                                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                                }`}
                            >
                                {opt.label}
                            </button>
                        );
                    })}
                </div>

                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onToggleDirection}
                    className="h-7 px-2 text-xs gap-1 border-border/70"
                    title={sortDirection === 'asc' ? t('sort.asc') : t('sort.desc')}
                >
                    {sortDirection === 'asc' ? (
                        <>
                            <ArrowDownAZ className="size-3.5 text-primary" />
                            <span className="hidden sm:inline text-[11px] font-medium">{t('sort.asc')}</span>
                        </>
                    ) : (
                        <>
                            <ArrowUpZA className="size-3.5 text-primary" />
                            <span className="hidden sm:inline text-[11px] font-medium">{t('sort.desc')}</span>
                        </>
                    )}
                </Button>

                {onReset && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={onReset}
                        className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                        title="Reset sort"
                    >
                        <RotateCcw className="size-3" />
                    </Button>
                )}
            </div>
        </div>
    );
}

export default SortControlToolbar;
