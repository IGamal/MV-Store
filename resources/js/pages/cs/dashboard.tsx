import React, { useEffect, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { PaginationBar } from '@/components/pagination-bar';
import { useLocale } from '@/hooks/use-locale';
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
    ExternalLink,
    Sparkles,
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

interface CSDashboardProps {
    chats: {
        data: SupportChatRow[];
        current_page: number;
        last_page: number;
        total: number;
        links: { url?: string | null; label: string; active: boolean }[];
    };
    stats: {
        active: number;
        in_progress: number;
        open: number;
        resolved: number;
        total: number;
        unassigned_queue: number;
        global_open: number;
        global_total: number;
    };
    filters: {
        status: string;
        priority: string;
        q?: string;
    };
}

export default function CSDashboard({ chats, stats, filters }: CSDashboardProps) {
    const { t, isRtl } = useLocale();
    const { format } = useCurrency();
    const [searchQuery, setSearchQuery] = useState(filters.q || '');
    const [priorityFilter, setPriorityFilter] = useState(filters.priority || 'all');

    useEffect(() => {
        setSearchQuery(filters.q || '');
        setPriorityFilter(filters.priority || 'all');
    }, [filters.q, filters.priority]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/cs/dashboard',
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
            '/cs/dashboard',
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
            '/cs/dashboard',
            {
                status: filters.status,
                priority: p,
                q: searchQuery,
            },
            { preserveState: true }
        );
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
        <PanelLayout variant="cs" openChatsCount={stats.unassigned_queue}>
            <Head title={t('cs.dashboard_title', 'My Accepted Chats')} />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-black tracking-tight text-foreground">
                                {t('cs.dashboard_title', 'My Accepted Chats')}
                            </h1>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20">
                                <UserCheck className="size-3" />
                                <span>{stats.active} {isRtl ? 'نشط' : 'Active'}</span>
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            {t('cs.dashboard_subtitle', 'Customer inquiries currently accepted and actively handled by you.')}
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button asChild variant="outline" className="rounded-xl font-bold text-xs gap-2">
                            <Link href="/cs/chats">
                                <MessageSquare className="size-3.5" />
                                <span>{t('cs.all_chats', 'All Chats')}</span>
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

                {/* Unassigned Queue Banner Alert */}
                {stats.unassigned_queue > 0 && (
                    <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                        <div className="flex items-center gap-3">
                            <div className="size-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                                <Clock className="size-5 animate-pulse" />
                            </div>
                            <div>
                                <h4 className="text-xs font-bold text-foreground">
                                    {stats.unassigned_queue} {stats.unassigned_queue === 1 ? (isRtl ? 'محادثة في قائمة الانتظار العامة' : 'chat is waiting in the unassigned queue') : (isRtl ? 'محادثات في قائمة الانتظار العامة' : 'chats are waiting in the unassigned queue')}
                                </h4>
                                <p className="text-[11px] text-muted-foreground mt-0.5">
                                    {isRtl ? 'العملاء في انتظار المساعدة. تصفح قائمة الانتظار لقبول محادثات جديدة.' : 'Customers are waiting for assistance. Browse the queue to accept new conversations.'}
                                </p>
                            </div>
                        </div>

                        <Button asChild size="sm" className="rounded-xl font-bold text-xs shrink-0 bg-amber-600 hover:bg-amber-700 text-white shadow-xs">
                            <Link href="/cs/chats?status=unassigned">
                                <span>{t('cs.go_to_all_chats', 'Browse Support Queue')}</span>
                                {isRtl ? <ArrowLeft className="size-3.5 ms-1.5" /> : <ArrowRight className="size-3.5 ms-1.5" />}
                            </Link>
                        </Button>
                    </div>
                )}

                {/* 1. Quick Stats Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-2xs">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-muted-foreground">
                                {t('cs.filter_active', 'Active Queue')}
                            </span>
                            <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                                <UserCheck className="size-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-black text-primary">
                            {stats.active}
                        </div>
                        <span className="text-[10px] text-muted-foreground mt-0.5 block">
                            {isRtl ? 'مُسندة إليك' : 'Assigned to you'}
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
                            {isRtl ? 'قيد النقاش' : 'Under discussion'}
                        </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-2xs">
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
                            {isRtl ? 'تم حلها بواسطتك' : 'Resolved by you'}
                        </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-2xs">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-muted-foreground">
                                {isRtl ? 'إجمالي المقبولة' : 'Total Accepted'}
                            </span>
                            <div className="size-8 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center">
                                <Sparkles className="size-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-black text-purple-600 dark:text-purple-400">
                            {stats.total}
                        </div>
                        <span className="text-[10px] text-muted-foreground mt-0.5 block">
                            {isRtl ? 'إجمالي المحادثات المُسندة' : 'All time assigned'}
                        </span>
                    </div>
                </div>

                {/* 2. Filters & Search Bar */}
                <div className="bg-card border border-border/80 rounded-2xl p-4 shadow-2xs space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        {/* Status Tabs */}
                        <div className="flex flex-wrap items-center gap-1.5">
                            {[
                                { key: 'active', label: t('cs.filter_active', 'Active'), count: stats.active },
                                { key: 'in_progress', label: t('cs.filter_in_progress'), count: stats.in_progress },
                                { key: 'open', label: t('cs.filter_open'), count: stats.open },
                                { key: 'resolved', label: t('cs.filter_resolved'), count: stats.resolved },
                                { key: 'all', label: t('cs.filter_all', 'All My Chats'), count: stats.total },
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
                                placeholder={isRtl ? 'ابحث في محادثاتك بالعميل، البريد، الموضوع، أو رقم الطلب...' : 'Search your accepted chats by customer, email, subject, or order...'}
                                className="ps-10 h-10 rounded-xl text-xs bg-muted/20"
                            />
                        </div>
                        <Button type="submit" size="sm" className="h-10 px-4 rounded-xl font-bold text-xs">
                            <span>{isRtl ? 'بحث' : 'Search'}</span>
                        </Button>
                    </form>
                </div>

                {/* 3. My Accepted Chats Queue */}
                <div className="bg-card border border-border/80 rounded-3xl shadow-xs overflow-hidden">
                    {chats.data.length === 0 ? (
                        <div className="text-center py-16 p-6">
                            <div className="size-14 rounded-2xl bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto mb-3">
                                <UserCheck className="size-6" />
                            </div>
                            <h3 className="font-bold text-base text-foreground mb-1">
                                {t('cs.no_accepted_chats', 'No accepted chats in your queue')}
                            </h3>
                            <p className="text-xs text-muted-foreground max-w-sm mx-auto mb-4">
                                {t('cs.no_accepted_chats_desc', 'You have not accepted any chats yet. Browse the support queue to pick up new inquiries.')}
                            </p>
                            <Button asChild className="rounded-xl font-bold text-xs gap-2">
                                <Link href="/cs/chats">
                                    <MessageSquare className="size-3.5" />
                                    <span>{t('cs.go_to_all_chats', 'Browse Support Queue')}</span>
                                </Link>
                            </Button>
                        </div>
                    ) : (
                        <div className="divide-y divide-border/60">
                            {chats.data.map((chat) => (
                                <Link
                                    key={chat.id}
                                    href={`/cs/chats/${chat.id}`}
                                    className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-muted/30 transition-all block group"
                                >
                                    <div className="space-y-1.5 flex-1 min-w-0">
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
                                                {isRtl ? 'آخر رسالة:' : 'Last message:'}{' '}
                                                {new Date(chat.last_message_at || chat.created_at).toLocaleDateString(isRtl ? 'ar-EG' : 'en-US', {
                                                    month: 'short',
                                                    day: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                })}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Right Side: Quick Action Button */}
                                    <div className="flex items-center gap-3 shrink-0">
                                        <span className="text-xs font-bold text-primary group-hover:underline hidden sm:inline-block">
                                            {isRtl ? 'فتح المحادثة' : 'Open Conversation'}
                                        </span>
                                        <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-all">
                                            {isRtl ? <ArrowLeft className="size-4" /> : <ArrowRight className="size-4" />}
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}

                    {/* Pagination */}
                    {chats.last_page > 1 && (
                        <div className="p-4 border-t border-border/60 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
                            <span>
                                {isRtl ? `عرض الصفحة ${chats.current_page} من ${chats.last_page} (${chats.total} تذكرة)` : `Showing page ${chats.current_page} of ${chats.last_page} (${chats.total} tickets)`}
                            </span>
                            <PaginationBar links={chats.links} className="pt-0" />
                        </div>
                    )}
                </div>
            </div>
        </PanelLayout>
    );
}
