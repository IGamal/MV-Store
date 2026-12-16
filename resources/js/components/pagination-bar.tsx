import React from 'react';
import { Link } from '@inertiajs/react';
import { useLocale } from '@/hooks/use-locale';
import { cn } from '@/lib/utils';

export interface PaginationLinkItem {
    url?: string | null;
    label: string;
    active: boolean;
}

interface PaginationData {
    links?: PaginationLinkItem[];
    current_page?: number;
    last_page?: number;
    total?: number;
}

interface PaginationBarProps {
    links?: PaginationLinkItem[];
    data?: PaginationData;
    itemLabel?: { en: string; ar: string };
    className?: string;
    preserveScroll?: boolean;
}

export function PaginationBar({
    links = [],
    data,
    itemLabel,
    className,
    preserveScroll = true,
}: PaginationBarProps) {
    const { isRtl } = useLocale();
    const resolvedLinks = links && links.length > 0 ? links : (data?.links ?? []);

    if (!resolvedLinks || resolvedLinks.length <= 3) {
        return null;
    }

    const formatLabel = (rawLabel: string): string => {
        if (rawLabel.includes('Previous')) {
            return isRtl ? '« السابق' : '« Previous';
        }
        if (rawLabel.includes('Next')) {
            return isRtl ? 'التالي »' : 'Next »';
        }
        return rawLabel
            .replace(/&laquo;/g, '«')
            .replace(/&raquo;/g, '»')
            .replace(/&hellip;/g, '...')
            .replace(/<[^>]*>/g, '')
            .trim();
    };

    const nav = (
        <nav
            aria-label={isRtl ? 'التنقل بين الصفحات' : 'Pagination'}
            className={cn('flex flex-wrap items-center justify-center gap-1.5', itemLabel ? '' : 'pt-4', className)}
        >
            {resolvedLinks.map((link, idx) => {
                const label = formatLabel(link.label);
                const baseClasses =
                    'min-h-8 min-w-8 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors inline-flex items-center justify-center';

                if (!link.url) {
                    return (
                        <span
                            key={idx}
                            aria-disabled="true"
                            className={cn(
                                baseClasses,
                                'border-border/50 text-muted-foreground/45 cursor-not-allowed select-none bg-muted/20',
                            )}
                        >
                            {label}
                        </span>
                    );
                }

                return (
                    <Link
                        key={idx}
                        href={link.url}
                        preserveScroll={preserveScroll}
                        preserveState
                        aria-current={link.active ? 'page' : undefined}
                        className={cn(
                            baseClasses,
                            link.active
                                ? 'bg-primary text-primary-foreground border-primary font-bold shadow-2xs'
                                : 'bg-card border-border/80 text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                        )}
                    >
                        {label}
                    </Link>
                );
            })}
        </nav>
    );

    if (data?.current_page !== undefined && data?.last_page !== undefined && data?.total !== undefined) {
        const unitLabel = itemLabel ? (isRtl ? itemLabel.ar : itemLabel.en) : (isRtl ? 'عنصر' : 'items');
        return (
            <div className="p-4 border-t border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground">
                    {isRtl
                        ? `عرض الصفحة ${data.current_page} من ${data.last_page} (${data.total} ${unitLabel})`
                        : `Showing Page ${data.current_page} of ${data.last_page} (${data.total} ${unitLabel})`}
                </span>
                {nav}
            </div>
        );
    }

    return nav;
}
