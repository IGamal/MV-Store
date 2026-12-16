import React, { useEffect, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { PaginationBar } from '@/components/pagination-bar';
import { useLocale } from '@/hooks/use-locale';
import { toast } from 'sonner';
import { useCurrency } from '@/hooks/use-currency';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Headphones,
    MessageSquare,
    Clock,
    CheckCircle2,
    Search,
    AlertTriangle,
    UserCheck,
    Package,
    ArrowRight,
    ArrowLeft,
    Flame,
    Inbox,
    Layers,
    Sparkles,
    Loader2,
} from 'lucide-react';

interface SupportChatRow {
    id: number;
    subject: string;
    category?: string | null;
    status: 'open' | 'in_progress' | 'resolved' | 'closed';
    priority: 'low' | 'medium' | 'high' | 'urgent';
    guest_name?: string | null;
    guest_email?: string | null;
    last_message_at?: string;
    created_at: string;
    user?: { id: number; name: string; email: string } | null;
    assigned_agent?: { id: number; name: string } | null;
    order?: { id: number; order_number: string; status: string; total: string | number } | null;
    messages?: { message: string; created_at: string }[];
}

interface CSChatsIndexProps {
    chats: {
        data: SupportChatRow[];
        current_page: number;
        last_page: number;
        total: number;
        links: { url?: string | null; label: string; active: boolean }[];
    };
    stats: {
        total: number;
        unassigned: number;
        open: number;
        in_progress: number;
        mine: number;
        resolved: number;
    };
    filters: {
        status: string;
        priority: string;
        q?: string;
    };
}

export default function CSChatsIndex({ chats, stats, filters }: CSChatsIndexProps) {
    const { t, isRtl } = useLocale();
    const { format } = useCurrency();
    const pageProps = usePage().props as any;
    const currentUserId = pageProps.auth?.user?.id;

    const [searchQuery, setSearchQuery] = useState(filters.q || '');
    const [priorityFilter, setPriorityFilter] = useState(filters.priority || 'all');
    const [isAssigningQueue, setIsAssigningQueue] = useState(false);
    const [assigningChatId, setAssigningChatId] = useState<number | null>(null);

    useEffect(() => {
        setSearchQuery(filters.q || '');
        setPriorityFilter(filters.priority || 'all');
    }, [filters.q, filters.priority]);

    const handleAutoAssignQueue = () => {
        if (isAssigningQueue) return;
        setIsAssigningQueue(true);
        router.post(
            '/cs/chats/auto-assign',
            {},
            {
                preserveScroll: true,
                onError: () => toast.error(isRtl ? 'تعذّر التوزيع التلقائي للطابور.' : 'Failed to auto-assign queue.'),
                onFinish: () => setIsAssigningQueue(false),
            }
        );
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/cs/chats',
            {
                status: filters.status,
                priority: priorityFilter,
                q: searchQuery,
            },
            { preserveState: true }
        );
    };

    const handleStatusTab = (statusKey: string) => {
        router.get(
            '/cs/chats',
            {
                status: statusKey,
                priority: priorityFilter,
                q: searchQuery,
            },
            { preserveState: true }
        );
    };

    const handlePriorityChange = (p: string) => {
        setPriorityFilter(p);
        router.get(
            '/cs/chats',
            {
                status: filters.status,
                priority: p,
                q: searchQuery,
            },
            { preserveState: true }
        );
    };

    const handleQuickAssign = (e: React.MouseEvent, chatId: number) => {
        e.preventDefault();
        e.stopPropagation();
        if (assigningChatId !== null) return;
        setAssigningChatId(chatId);
        router.patch(`/cs/chats/${chatId}/assign`, {}, {
            preserveScroll: true,
            onError: () => toast.error(isRtl ? 'تعذّر إسناد المحادثة.' : 'Failed to assign chat.'),
            onFinish: () => setAssigningChatId(null),
        });
    };

    const getCategoryLabel = (category?: string | null) => {
        if (!isRtl) return (category || 'general').replace(/_/g, ' ');
        switch (category) {
            case 'order_inquiry':
                return 'استفسار عن طلب';
            case 'refund_return':
            case 'returns':
                return 'مرتجع واسترداد';
            case 'payment':
                return 'الدفع والتحصيل';
            case 'shipping':
                return 'الشحن والتوصيل';
            case 'technical':
                return 'مشكلة تقنية';
            case 'general':
            default:
                return 'عام / استفسار عام';
        }
    };

    const localizeSubject = (subject: string) => {
        if (!isRtl || !subject) return subject;
        const inquiryMatch = subject.match(/^Inquiry on Order #([A-Za-z0-9\-]+)(?:\s*\((.*?)\))?/i);
        if (inquiryMatch) {
            const storePart = inquiryMatch[2] ? ` (${inquiryMatch[2]})` : '';
            return `استفسار بخصوص الطلب #${inquiryMatch[1]}${storePart}`;
        }
        return subject;
    };

    const getPriorityBadge = (p: string) => {
        switch (p) {
            case 'urgent':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 animate-pulse">
                        <Flame className="size-3" />
                        <span>{t('help.priority_urgent')}</span>
                    </span>
                );
            case 'high':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        <AlertTriangle className="size-3" />
                        <span>{t('help.priority_high')}</span>
                    </span>
                );
            case 'low':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-muted text-muted-foreground border border-border">
                        <span>{t('help.priority_low')}</span>
                    </span>
                );
            case 'medium':
            default:
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                        <span>{t('help.priority_medium')}</span>
                    </span>
                );
        }
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'open':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        <Clock className="size-3" />
                        <span>{t('help.status_open')}</span>
                    </span>
                );
            case 'in_progress':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                        <Headphones className="size-3" />
                        <span>{t('help.status_in_progress')}</span>
                    </span>
                );
            case 'resolved':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 className="size-3" />
                        <span>{t('help.status_resolved')}</span>
                    </span>
                );
            case 'closed':
            default:
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-muted text-muted-foreground border border-border">
                        <span>{t('help.status_closed')}</span>
                    </span>
                );
        }
    };

    return (
        <PanelLayout variant="cs" openChatsCount={stats.unassigned} title={t('cs.all_chats', 'All Chats')}>
            <Head title={t('cs.all_chats', 'All Chats')} />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-black tracking-tight text-foreground">
                                {t('cs.all_chats', 'All Support Chats')}
                            </h1>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-muted text-muted-foreground border border-border">
                                <Layers className="size-3" />
                                <span>{stats.total} {isRtl ? 'إجمالي' : 'Total'}</span>
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            {t('cs.all_chats_subtitle', 'Browse the live support queue, pick up unassigned tickets, and inspect customer conversations.')}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {stats.unassigned > 0 && (
                            <Button
                                variant="outline"
                                onClick={handleAutoAssignQueue}
                                disabled={isAssigningQueue}
                                className="rounded-xl font-bold text-xs gap-2 border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 shadow-2xs"
                                title={isRtl ? 'توزيع جميع التذاكر غير المسندة بالتساوي على موظفي خدمة العملاء المتاحين' : 'Auto-assign all unassigned tickets round-robin to online CS agents'}
                            >
                                {isAssigningQueue ? (
                                    <Loader2 className="size-3.5 animate-spin" />
                                ) : (
                                    <Sparkles className="size-3.5 text-amber-500" />
                                )}
                                <span>{isRtl ? `توزيع الطابور تلقائياً (${stats.unassigned})` : `Auto-Assign Queue (${stats.unassigned})`}</span>
                            </Button>
                        )}
                        <Button asChild variant="outline" className="rounded-xl font-bold text-xs gap-2">
                            <Link href="/cs/dashboard">
                                <UserCheck className="size-3.5" />
                                <span>{t('cs.dashboard_title', 'My Accepted Chats')}</span>
                            </Link>
                        </Button>
                        <Button asChild className="rounded-xl font-bold text-xs gap-2">
                            <Link href="/cs/orders">
                                <Search className="size-3.5" />
                                <span>{t('cs.order_lookup')}</span>
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* 1. Quick Stats Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
                    <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-2xs">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-muted-foreground">
                                {t('cs.unassigned', 'Unassigned')}
                            </span>
                            <div className="size-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
                                <Inbox className="size-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-black text-amber-600 dark:text-amber-400">
                            {stats.unassigned}
                        </div>
                        <span className="text-[10px] text-muted-foreground mt-0.5 block">
                            {isRtl ? 'في انتظار الاستلام' : 'Waiting for pickup'}
                        </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-2xs">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-muted-foreground">
                                {t('cs.open_tickets')}
                            </span>
                            <div className="size-8 rounded-xl bg-sky-500/10 text-sky-500 flex items-center justify-center">
                                <Clock className="size-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-black text-sky-600 dark:text-sky-400">
                            {stats.open}
                        </div>
                        <span className="text-[10px] text-muted-foreground mt-0.5 block">
                            {isRtl ? 'في انتظار الرد' : 'Awaiting response'}
                        </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-2xs">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-muted-foreground">
                                {t('cs.in_progress_tickets')}
                            </span>
                            <div className="size-8 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
                                <Headphones className="size-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-black text-blue-600 dark:text-blue-400">
                            {stats.in_progress}
                        </div>
                        <span className="text-[10px] text-muted-foreground mt-0.5 block">
                            {isRtl ? 'محادثات نشطة' : 'Active discussions'}
                        </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-2xs">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-muted-foreground">
                                {t('cs.assigned_to_me')}
                            </span>
                            <div className="size-8 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center">
                                <UserCheck className="size-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-black text-purple-600 dark:text-purple-400">
                            {stats.mine}
                        </div>
                        <span className="text-[10px] text-muted-foreground mt-0.5 block">
                            {isRtl ? 'مسندة إليك' : 'Assigned to you'}
                        </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-2xs col-span-2 sm:col-span-1">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-muted-foreground">
                                {t('cs.resolved_tickets')}
                            </span>
                            <div className="size-8 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                                <CheckCircle2 className="size-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                            {stats.resolved}
                        </div>
                        <span className="text-[10px] text-muted-foreground mt-0.5 block">
                            {isRtl ? 'تم حلها بنجاح' : 'Total resolved'}
                        </span>
                    </div>
                </div>

                {/* 2. Filters & Search Bar */}
                <div className="bg-card border border-border/80 rounded-2xl p-4 shadow-2xs space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        {/* Status Tabs */}
                        <div className="flex flex-wrap items-center gap-1.5">
                            {[
                                { key: 'all', label: t('cs.filter_all', 'All Chats'), count: stats.total },
                                { key: 'unassigned', label: t('cs.filter_unassigned', 'Unassigned / Waiting'), count: stats.unassigned },
                                { key: 'open', label: t('cs.filter_open'), count: stats.open },
                                { key: 'in_progress', label: t('cs.filter_in_progress'), count: stats.in_progress },
                                { key: 'mine', label: t('cs.assigned_to_me'), count: stats.mine },
                                { key: 'resolved', label: t('cs.filter_resolved'), count: stats.resolved },
                            ].map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => handleStatusTab(tab.key)}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                                        filters.status === tab.key
                                            ? 'bg-primary text-primary-foreground shadow-xs'
                                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                    }`}
                                >
                                    <span>{tab.label}</span>
                                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-background/20 text-current">
                                        {tab.count}
                                    </span>
                                </button>
                            ))}
                        </div>

                        {/* Priority Selector */}
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground whitespace-nowrap">{isRtl ? 'الأولوية:' : 'Priority:'}</span>
                            <select
                                value={priorityFilter}
                                onChange={(e) => handlePriorityChange(e.target.value)}
                                className="h-9 px-3 rounded-xl border border-input bg-card text-foreground text-xs focus:ring-2 focus:ring-primary focus:outline-hidden"
                            >
                                <option value="all">{isRtl ? 'جميع الأولويات' : 'All Priorities'}</option>
                                <option value="urgent">{t('help.priority_urgent')} ({isRtl ? 'عاجل' : 'Urgent'})</option>
                                <option value="high">{t('help.priority_high')} ({isRtl ? 'مرتفع' : 'High'})</option>
                                <option value="medium">{t('help.priority_medium')} ({isRtl ? 'عادي' : 'Normal'})</option>
                                <option value="low">{t('help.priority_low')} ({isRtl ? 'منخفض' : 'Low'})</option>
                            </select>
                        </div>
                    </div>

                    {/* Search Form */}
                    <form onSubmit={handleSearch} className="flex items-center gap-2">
                        <div className="relative flex-1">
                            <Search className="size-4 absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={t('cs.search_chats')}
                                className="ps-10 h-10 rounded-xl text-xs bg-muted/20"
                            />
                        </div>
                        <Button type="submit" size="sm" className="h-10 px-4 rounded-xl font-bold text-xs">
                            <span>{isRtl ? 'بحث' : 'Search'}</span>
                        </Button>
                    </form>
                </div>

                {/* 3. Support Chats Queue */}
                <div className="bg-card border border-border/80 rounded-3xl shadow-xs overflow-hidden">
                    {chats.data.length === 0 ? (
                        <div className="text-center py-16 p-6">
                            <div className="size-14 rounded-2xl bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto mb-3">
                                <MessageSquare className="size-6" />
                            </div>
                            <h3 className="font-bold text-base text-foreground mb-1">
                                {t('cs.no_chats_found')}
                            </h3>
                            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                                {t('cs.no_chats_found_desc')}
                            </p>
                        </div>
                    ) : (
                        <div className="divide-y divide-border/60">
                            {chats.data.map((chat) => (
                                <div
                                    key={chat.id}
                                    className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-muted/30 transition-all group"
                                >
                                    <Link href={`/cs/chats/${chat.id}`} className="space-y-1.5 flex-1 min-w-0 block">
                                        <div className="flex flex-wrap items-center gap-2">
                                            {getStatusBadge(chat.status)}
                                            {getPriorityBadge(chat.priority)}
                                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                                                #{chat.id} • {getCategoryLabel(chat.category)}
                                            </span>
                                            {chat.order && (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-primary/10 text-primary border border-primary/20">
                                                    <Package className="size-3" />
                                                    <span>{chat.order.order_number}</span>
                                                    <span>({format(chat.order.total)})</span>
                                                </span>
                                            )}
                                        </div>

                                        <h3 className="font-bold text-sm sm:text-base text-foreground group-hover:text-primary transition-colors truncate">
                                            {localizeSubject(chat.subject)}
                                        </h3>

                                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                            <span className="font-semibold text-foreground">
                                                {chat.user?.name || chat.guest_name || (isRtl ? 'زائر' : 'Guest User')}
                                            </span>
                                            {(chat.user?.email || chat.guest_email) && (
                                                <>
                                                    <span>•</span>
                                                    <span dir="ltr">{chat.user?.email || chat.guest_email}</span>
                                                </>
                                            )}
                                            <span>•</span>
                                            <span>
                                                {isRtl ? 'آخر رسالة: ' : 'Last message: '}
                                                {new Date(chat.last_message_at || chat.created_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US', {
                                                    month: 'short',
                                                    day: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                })}
                                            </span>
                                        </div>
                                    </Link>

                                    {/* Right Side: Assignment status & Action */}
                                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                                        {chat.assigned_agent ? (
                                            <div className="text-start sm:text-end">
                                                <span className="text-[11px] text-muted-foreground block">
                                                    {chat.assigned_agent.id === currentUserId
                                                        ? (isRtl ? 'مسندة إليك' : 'Assigned to You')
                                                        : (isRtl ? 'الموظف المسؤول' : 'Assigned Agent')}:
                                                </span>
                                                <span className={`text-xs font-bold ${chat.assigned_agent.id === currentUserId ? 'text-primary' : 'text-foreground'}`}>
                                                    {chat.assigned_agent.name}
                                                </span>
                                            </div>
                                        ) : (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                disabled={assigningChatId === chat.id}
                                                onClick={(e) => handleQuickAssign(e, chat.id)}
                                                className="h-8 text-xs font-bold rounded-xl border-dashed border-primary/50 text-primary hover:bg-primary/10 cursor-pointer"
                                            >
                                                <UserCheck className="size-3.5 me-1.5" />
                                                <span>{assigningChatId === chat.id ? (isRtl ? 'جاري الإسناد...' : 'Assigning...') : t('cs.assign_to_me')}</span>
                                            </Button>
                                        )}

                                        <Link
                                            href={`/cs/chats/${chat.id}`}
                                            aria-label={isRtl ? `فتح التذكرة #${chat.id}` : `Open ticket #${chat.id}`}
                                            className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-all"
                                        >
                                            {isRtl ? <ArrowLeft className="size-4" /> : <ArrowRight className="size-4" />}
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Pagination */}
                    {chats.last_page > 1 && (
                        <div className="p-4 border-t border-border/60 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
                            <span>
                                {isRtl
                                    ? `عرض الصفحة ${chats.current_page} من ${chats.last_page} (${chats.total} تذكرة)`
                                    : `Showing page ${chats.current_page} of ${chats.last_page} (${chats.total} tickets)`}
                            </span>
                            <PaginationBar links={chats.links} className="pt-0" />
                        </div>
                    )}
                </div>
            </div>
        </PanelLayout>
    );
}
