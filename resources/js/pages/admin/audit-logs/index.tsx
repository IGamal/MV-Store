import React, { useEffect, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { PaginationBar } from '@/components/pagination-bar';
import { translateAuditAction, translateRole } from '@/lib/labels';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    Activity,
    Search,
    User,
    X,
} from 'lucide-react';

interface AuditLogItem {
    id: number;
    user_id?: number | null;
    user_name?: string | null;
    user_role?: string | null;
    action: string;
    entity_type?: string | null;
    entity_id?: number | null;
    details?: Record<string, any> | null;
    ip_address?: string | null;
    created_at: string;
}

interface AdminAuditLogsProps {
    logs: {
        data: AuditLogItem[];
        current_page: number;
        last_page: number;
        total: number;
        links?: Array<{ url: string | null; label: string; active: boolean }>;
    };
    filters: {
        q?: string;
    };
}

export default function AdminAuditLogsIndex({ logs, filters }: AdminAuditLogsProps) {
    const { isRtl } = useLocale();
    const [search, setSearch] = useState(filters.q || '');

    useEffect(() => {
        setSearch(filters.q || '');
    }, [filters.q]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/admin/audit-logs', search.trim() ? { q: search.trim() } : {}, { preserveState: true, replace: true });
    };

    const handleClear = () => {
        setSearch('');
        router.get('/admin/audit-logs', {}, { preserveState: true, replace: true });
    };

    return (
        <PanelLayout variant="admin" title={isRtl ? 'سجلات تدقيق النظام والحوكمة' : 'Audit Logs'}>
            <Head title={isRtl ? 'سجلات التدقيق والحوكمة - لوحة الإدارة' : 'Audit Logs & Governance - Admin Console'} />

            <div className="space-y-6 max-w-6xl mx-auto pb-12">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <Activity className="size-6 text-primary" />
                            <span>{isRtl ? 'سجلات تدقيق النظام والحوكمة' : 'System Audit Logs & Governance'}</span>
                        </h1>
                        <p className="text-xs text-muted-foreground mt-1">
                            {isRtl
                                ? 'سجل غير قابل للتعديل للعمليات الإدارية، وإشراف المتاجر، وعروض التخفيض، وقرارات النزاعات.'
                                : 'Immutable trail of administrative operations, store moderations, flash sales, and dispute rulings.'}
                        </p>
                    </div>

                    <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                            <Search className="size-3.5 absolute start-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={isRtl ? 'ابحث بالإجراء أو المستخدم...' : 'Search action or user...'}
                                className="ps-8 pe-8 h-9 text-xs w-48 sm:w-64"
                            />
                            {search && (
                                <button
                                    type="button"
                                    onClick={handleClear}
                                    className="absolute end-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5"
                                    aria-label={isRtl ? 'مسح البحث' : 'Clear search'}
                                >
                                    <X className="size-3.5" />
                                </button>
                            )}
                        </div>
                        <Button type="submit" size="sm" variant="outline" className="h-9 text-xs">
                            {isRtl ? 'بحث' : 'Search'}
                        </Button>
                    </form>
                </div>

                <div className="rounded-2xl border border-border/70 bg-card overflow-x-auto shadow-xs">
                    <table className="w-full text-xs text-start">
                        <thead className="bg-muted/40 border-b border-border/60 text-muted-foreground font-semibold uppercase text-[11px]">
                            <tr>
                                <th className="py-3 px-4 text-start">{isRtl ? 'الوقت والتاريخ' : 'Timestamp'}</th>
                                <th className="py-3 px-4 text-start">{isRtl ? 'المنفذ / الدور' : 'Actor / Role'}</th>
                                <th className="py-3 px-4 text-start">{isRtl ? 'الإجراء' : 'Action'}</th>
                                <th className="py-3 px-4 text-start">{isRtl ? 'الكائن المستهدف' : 'Entity'}</th>
                                <th className="py-3 px-4 text-start">{isRtl ? 'التفاصيل' : 'Details'}</th>
                                <th className="py-3 px-4 text-end">{isRtl ? 'عنوان IP' : 'IP Address'}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {logs.data.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="py-12 text-center text-muted-foreground">
                                        {isRtl ? 'لا توجد سجلات تدقيق حتى الآن.' : 'No audit entries logged yet.'}
                                    </td>
                                </tr>
                            ) : (
                                logs.data.map((log) => (
                                    <tr key={log.id} className="hover:bg-muted/20 transition-colors">
                                        <td className="py-3 px-4 text-muted-foreground whitespace-nowrap font-mono text-[11px] text-start">
                                            {new Date(log.created_at).toLocaleString(isRtl ? 'ar-SA' : 'en-US')}
                                        </td>
                                        <td className="py-3 px-4 font-semibold text-foreground text-start">
                                            <div className="flex items-center gap-1.5">
                                                <User className="size-3 text-primary" />
                                                <span>{log.user_name || (isRtl ? 'النظام' : 'System')}</span>
                                                {log.user_role && (
                                                    <Badge variant="outline" className="text-[9px] uppercase px-1 py-0">
                                                        {translateRole(log.user_role, isRtl)}
                                                    </Badge>
                                                )}
                                            </div>
                                        </td>
                                        <td className="py-3 px-4 font-bold text-foreground text-start">
                                            {translateAuditAction(log.action, isRtl)}
                                        </td>
                                        <td className="py-3 px-4 text-muted-foreground font-mono text-[11px] text-start">
                                            {log.entity_type ? `${log.entity_type} #${log.entity_id || ''}` : '—'}
                                        </td>
                                        <td className="py-3 px-4 max-w-xs truncate text-muted-foreground text-start">
                                            {log.details ? JSON.stringify(log.details) : '—'}
                                        </td>
                                        <td className="py-3 px-4 text-end font-mono text-muted-foreground text-[11px]">
                                            {log.ip_address || '127.0.0.1'}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                    <PaginationBar data={logs} itemLabel={{ en: 'logs', ar: 'سجل' }} />
                </div>
            </div>
        </PanelLayout>
    );
}
