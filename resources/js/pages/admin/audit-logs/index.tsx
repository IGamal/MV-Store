import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    Activity,
    Search,
    Shield,
    Clock,
    User,
    FileText,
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
    };
    filters: {
        q?: string;
    };
}

export default function AdminAuditLogsIndex({ logs, filters }: AdminAuditLogsProps) {
    const [search, setSearch] = useState(filters.q || '');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/admin/audit-logs', { q: search }, { preserveState: true, replace: true });
    };

    return (
        <PanelLayout variant="admin" title="Audit Logs">
            <Head title="Audit Logs & Governance - Admin Console" />

            <div className="space-y-6 max-w-6xl mx-auto pb-12">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <Activity className="size-6 text-primary" />
                            <span>System Audit Logs & Governance</span>
                        </h1>
                        <p className="text-xs text-muted-foreground mt-1">
                            Immutable trail of administrative operations, store moderations, flash sales, and dispute rulings.
                        </p>
                    </div>

                    <form onSubmit={handleSearch} className="flex items-center gap-2">
                        <div className="relative">
                            <Search className="size-3.5 absolute start-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search action or user..."
                                className="ps-8 h-9 text-xs w-48 sm:w-64"
                            />
                        </div>
                        <Button type="submit" size="sm" variant="outline" className="h-9 text-xs">
                            Search
                        </Button>
                    </form>
                </div>

                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    <table className="w-full text-xs text-start">
                        <thead className="bg-muted/40 border-b border-border/60 text-muted-foreground font-semibold uppercase text-[11px]">
                            <tr>
                                <th className="py-3 px-4 text-start">Timestamp</th>
                                <th className="py-3 px-4 text-start">Actor / Role</th>
                                <th className="py-3 px-4 text-start">Action</th>
                                <th className="py-3 px-4 text-start">Entity</th>
                                <th className="py-3 px-4 text-start">Details</th>
                                <th className="py-3 px-4 text-end">IP Address</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {logs.data.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="py-12 text-center text-muted-foreground">
                                        No audit entries logged yet.
                                    </td>
                                </tr>
                            ) : (
                                logs.data.map((log) => (
                                    <tr key={log.id} className="hover:bg-muted/20 transition-colors">
                                        <td className="py-3 px-4 text-muted-foreground whitespace-nowrap font-mono text-[11px]">
                                            {new Date(log.created_at).toLocaleString()}
                                        </td>
                                        <td className="py-3 px-4 font-semibold text-foreground">
                                            <div className="flex items-center gap-1.5">
                                                <User className="size-3 text-primary" />
                                                <span>{log.user_name || 'System'}</span>
                                                {log.user_role && (
                                                    <Badge variant="outline" className="text-[9px] uppercase px-1 py-0">
                                                        {log.user_role}
                                                    </Badge>
                                                )}
                                            </div>
                                        </td>
                                        <td className="py-3 px-4 font-bold text-foreground">
                                            {log.action}
                                        </td>
                                        <td className="py-3 px-4 text-muted-foreground font-mono text-[11px]">
                                            {log.entity_type ? `${log.entity_type} #${log.entity_id || ''}` : '—'}
                                        </td>
                                        <td className="py-3 px-4 max-w-xs truncate text-muted-foreground">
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
                </div>
            </div>
        </PanelLayout>
    );
}
