import React, { useEffect, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { PaginationBar } from '@/components/pagination-bar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    Dialog,
    DialogContent,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
    Wallet,
    CheckCircle2,
    XCircle,
    Clock,
    Search,
    User,
    UserCheck,
    MessageSquare,
    ExternalLink,
    AlertTriangle,
    Package,
    ShieldCheck,
    DollarSign,
    Sparkles,
    Loader2,
} from 'lucide-react';

interface GoodwillRequestItem {
    id: number;
    support_chat_id: number;
    user_id: number;
    agent_id: number;
    order_id?: number | null;
    amount: string | number;
    reason: string;
    notes?: string | null;
    status: 'pending' | 'approved' | 'rejected';
    admin_id?: number | null;
    admin_notes?: string | null;
    reviewed_at?: string | null;
    created_at: string;
    user?: { id: number; name: string; email: string; wallet_balance?: string | number } | null;
    agent?: { id: number; name: string; email: string } | null;
    admin?: { id: number; name: string } | null;
    order?: { id: number; order_number: string; total: string | number; status: string } | null;
    support_chat?: {
        id: number;
        subject: string;
        category?: string;
        status: string;
        priority: string;
        messages?: {
            id: number;
            sender_type: string;
            message?: string;
            is_internal_note?: boolean;
            created_at: string;
            sender?: { id: number; name: string; role?: string } | null;
        }[];
    } | null;
}

interface AdminGoodwillCreditsProps {
    creditRequests: {
        data: GoodwillRequestItem[];
        current_page: number;
        last_page: number;
        total: number;
        links: { url?: string | null; label: string; active: boolean }[];
    };
    stats: {
        pending: number;
        approved: number;
        rejected: number;
        total: number;
        total_approved_amount: number;
    };
    filters: {
        status: string;
        q?: string;
    };
}

export default function AdminGoodwillCreditsIndex({ creditRequests, stats, filters }: AdminGoodwillCreditsProps) {
    const { t, isRtl } = useLocale();
    const { format } = useCurrency();

    const [searchQuery, setSearchQuery] = useState(filters.q || '');
    const [selectedRequest, setSelectedRequest] = useState<GoodwillRequestItem | null>(null);
    const [adminNotes, setAdminNotes] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);

    useEffect(() => {
        setSearchQuery(filters.q || '');
    }, [filters.q]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/goodwill-credits',
            { status: filters.status, ...(searchQuery.trim() ? { q: searchQuery.trim() } : {}) },
            { preserveState: true, replace: true }
        );
    };

    const handleStatusFilter = (statusKey: string) => {
        router.get(
            '/admin/goodwill-credits',
            { status: statusKey, ...(searchQuery.trim() ? { q: searchQuery.trim() } : {}) },
            { preserveState: true, replace: true }
        );
    };

    const handleApprove = () => {
        if (!selectedRequest || isProcessing) return;
        setIsProcessing(true);
        router.post(
            `/admin/goodwill-credits/${selectedRequest.id}/approve`,
            { admin_notes: adminNotes },
            {
                preserveScroll: true,
                onSuccess: (page: any) => {
                    if (!page?.props?.flash?.error) {
                        setSelectedRequest(null);
                        setAdminNotes('');
                        toast.success(isRtl ? 'تم اعتماد التعويض وإضافته للمحفظة.' : 'Goodwill credit approved and credited.');
                    }
                },
                onError: () => toast.error(isRtl ? 'تعذر اعتماد طلب التعويض.' : 'Failed to approve goodwill credit.'),
                onFinish: () => setIsProcessing(false),
            }
        );
    };

    const handleReject = () => {
        if (!selectedRequest || isProcessing) return;
        if (!adminNotes.trim()) {
            toast.error(isRtl ? 'يرجى تحديد سبب الرفض لموظف خدمة العملاء.' : 'Please specify a rejection reason for the CS agent.');
            return;
        }
        setIsProcessing(true);
        router.post(
            `/admin/goodwill-credits/${selectedRequest.id}/reject`,
            { admin_notes: adminNotes },
            {
                preserveScroll: true,
                onSuccess: (page: any) => {
                    if (!page?.props?.flash?.error) {
                        setSelectedRequest(null);
                        setAdminNotes('');
                        toast.success(isRtl ? 'تم رفض طلب التعويض.' : 'Goodwill credit request rejected.');
                    }
                },
                onError: () => toast.error(isRtl ? 'تعذر رفض طلب التعويض.' : 'Failed to reject goodwill credit.'),
                onFinish: () => setIsProcessing(false),
            }
        );
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'pending':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        <Clock className="size-3" />
                        <span>{isRtl ? 'قيد المراجعة' : 'Pending Review'}</span>
                    </span>
                );
            case 'approved':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 className="size-3" />
                        <span>{isRtl ? 'معتمد' : 'Approved'}</span>
                    </span>
                );
            case 'rejected':
            default:
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                        <XCircle className="size-3" />
                        <span>{isRtl ? 'مرفوض' : 'Rejected'}</span>
                    </span>
                );
        }
    };

    return (
        <PanelLayout variant="admin" title={isRtl ? 'أرصدة التعويض ورضا العملاء' : 'Customer Goodwill Credits'}>
            <Head title={isRtl ? 'اعتماد أرصدة التعويض - لوحة الإدارة' : 'Goodwill Credits Approval - Admin Panel'} />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-black tracking-tight text-foreground">
                                {isRtl ? 'أرصدة التعويض ورضا العملاء' : 'Customer Goodwill Credits'}
                            </h1>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20">
                                <Wallet className="size-3" />
                                <span>{stats.pending} {isRtl ? 'قيد الانتظار' : 'Pending'}</span>
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            {isRtl
                                ? 'مراجعة واعتماد طلبات تعويض محافظ العملاء المقدمة من ممثلي خدمة العملاء.'
                                : 'Review and authorize customer wallet compensation requests submitted by Customer Service agents.'}
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button asChild variant="outline" className="rounded-xl font-bold text-xs gap-2">
                            <Link href="/admin/disputes">
                                <ShieldCheck className="size-3.5" />
                                <span>{isRtl ? 'الوساطة في النزاعات' : 'Disputes Mediation'}</span>
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* 1. Stats Bar */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-2xs">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-muted-foreground">
                                {isRtl ? 'قيد المراجعة' : 'Pending Review'}
                            </span>
                            <div className="size-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
                                <Clock className="size-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-black text-amber-600 dark:text-amber-400">
                            {stats.pending}
                        </div>
                        <span className="text-[10px] text-muted-foreground mt-0.5 block">
                            {isRtl ? 'في انتظار قرار الإدارة' : 'Awaiting admin decision'}
                        </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-2xs">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-muted-foreground">
                                {isRtl ? 'الطلبات المعتمدة' : 'Approved Requests'}
                            </span>
                            <div className="size-8 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                                <CheckCircle2 className="size-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                            {stats.approved}
                        </div>
                        <span className="text-[10px] text-muted-foreground mt-0.5 block">
                            {isRtl ? 'تم إيداعها بمحافظ العملاء' : 'Credited to customer wallets'}
                        </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-2xs">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-muted-foreground">
                                {isRtl ? 'الطلبات المرفوضة' : 'Rejected Requests'}
                            </span>
                            <div className="size-8 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
                                <XCircle className="size-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-black text-rose-600 dark:text-rose-400">
                            {stats.rejected}
                        </div>
                        <span className="text-[10px] text-muted-foreground mt-0.5 block">
                            {isRtl ? 'تم رفضها من الإدارة' : 'Declined by admin'}
                        </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-2xs">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-muted-foreground">
                                {isRtl ? 'إجمالي المبالغ المعتمدة' : 'Total Approved Volume'}
                            </span>
                            <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                                <Sparkles className="size-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-black text-primary">
                            {format(stats.total_approved_amount)}
                        </div>
                        <span className="text-[10px] text-muted-foreground mt-0.5 block">
                            {isRtl ? 'إجمالي التعويضات المصروفة' : 'Lifetime goodwill disbursed'}
                        </span>
                    </div>
                </div>

                {/* 2. Filters & Search */}
                <div className="bg-card border border-border/80 rounded-2xl p-4 shadow-2xs space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                            {[
                                { key: 'pending', label: isRtl ? 'قيد المراجعة' : 'Pending Review', count: stats.pending },
                                { key: 'approved', label: isRtl ? 'معتمدة' : 'Approved', count: stats.approved },
                                { key: 'rejected', label: isRtl ? 'مرفوضة' : 'Rejected', count: stats.rejected },
                                { key: 'all', label: isRtl ? 'كل الطلبات' : 'All Requests', count: stats.total },
                            ].map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => handleStatusFilter(tab.key)}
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

                        <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                            <div className="relative flex-1 sm:flex-initial">
                                <Search className="size-4 absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder={isRtl ? 'ابحث بالعميل، الموظف، السبب...' : 'Search customer, agent, reason...'}
                                    className="ps-9 h-9 w-full sm:w-64 rounded-xl text-xs bg-muted/20"
                                />
                            </div>
                            <Button type="submit" size="sm" className="h-9 px-3 rounded-xl font-bold text-xs">
                                {isRtl ? 'بحث' : 'Search'}
                            </Button>
                        </form>
                    </div>
                </div>

                {/* 3. Requests Table */}
                <div className="bg-card border border-border/80 rounded-3xl shadow-xs overflow-hidden">
                    {creditRequests.data.length === 0 ? (
                        <div className="text-center py-16 p-6">
                            <div className="size-14 rounded-2xl bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto mb-3">
                                <Wallet className="size-6" />
                            </div>
                            <h3 className="font-bold text-base text-foreground mb-1">
                                {isRtl ? 'لا توجد طلبات تعويض مطابقة' : 'No goodwill credit requests found'}
                            </h3>
                            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                                {isRtl
                                    ? 'لا توجد حالياً طلبات تعويض لمحفظة العميل تطابق معايير التصفية المحددة.'
                                    : 'There are currently no goodwill wallet credit requests matching your filter criteria.'}
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-xs text-start">
                                <thead>
                                    <tr className="border-b border-border/60 bg-muted/40 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                                        <th className="py-3 px-4 text-start">{isRtl ? 'الطلب' : 'Request'}</th>
                                        <th className="py-3 px-4 text-start">{isRtl ? 'العميل' : 'Customer'}</th>
                                        <th className="py-3 px-4 text-start">{isRtl ? 'مقدم الطلب (خدمة العملاء)' : 'Requested By (CS)'}</th>
                                        <th className="py-3 px-4 text-start">{isRtl ? 'المبلغ' : 'Amount'}</th>
                                        <th className="py-3 px-4 text-start">{isRtl ? 'السبب' : 'Reason'}</th>
                                        <th className="py-3 px-4 text-start">{isRtl ? 'الحالة' : 'Status'}</th>
                                        <th className="py-3 px-4 text-end">{isRtl ? 'إجراء' : 'Action'}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border/60">
                                    {creditRequests.data.map((req) => (
                                        <tr key={req.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-3.5 px-4 font-mono font-bold text-foreground text-start">
                                                <span>#{req.id}</span>
                                                <span className="block text-[10px] font-normal text-muted-foreground">
                                                    {isRtl ? `محادثة #${req.support_chat_id}` : `Chat #${req.support_chat_id}`}
                                                </span>
                                            </td>

                                            <td className="py-3.5 px-4 text-start">
                                                <div className="font-semibold text-foreground">
                                                    {req.user?.name || (isRtl ? 'العميل' : 'Customer')}
                                                </div>
                                                <div className="text-[11px] text-muted-foreground">
                                                    {req.user?.email}
                                                </div>
                                            </td>

                                            <td className="py-3.5 px-4 text-start">
                                                <div className="font-medium text-foreground flex items-center gap-1.5">
                                                    <UserCheck className="size-3.5 text-primary" />
                                                    <span>{req.agent?.name || (isRtl ? 'موظف خدمة العملاء' : 'CS Agent')}</span>
                                                </div>
                                                <div className="text-[10px] text-muted-foreground">
                                                    {new Date(req.created_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US', {
                                                        month: 'short',
                                                        day: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit',
                                                    })}
                                                </div>
                                            </td>

                                            <td className="py-3.5 px-4 text-start">
                                                <span className="font-black text-sm text-primary">
                                                    {format(req.amount)}
                                                </span>
                                            </td>

                                            <td className="py-3.5 px-4 max-w-xs text-start">
                                                <span className="font-semibold text-foreground block truncate">
                                                    {req.reason}
                                                </span>
                                                {req.notes && (
                                                    <span className="text-[11px] text-muted-foreground line-clamp-1">
                                                        "{req.notes}"
                                                    </span>
                                                )}
                                            </td>

                                            <td className="py-3.5 px-4 text-start">
                                                {getStatusBadge(req.status)}
                                            </td>

                                            <td className="py-3.5 px-4 text-end">
                                                <Button
                                                    size="sm"
                                                    variant={req.status === 'pending' ? 'default' : 'outline'}
                                                    onClick={() => {
                                                        setSelectedRequest(req);
                                                        setAdminNotes(req.admin_notes || '');
                                                    }}
                                                    className="h-8 rounded-xl font-bold text-xs gap-1.5 cursor-pointer"
                                                >
                                                    <MessageSquare className="size-3.5" />
                                                    <span>
                                                        {req.status === 'pending'
                                                            ? (isRtl ? 'مراجعة واتخاذ قرار' : 'Review & Decide')
                                                            : (isRtl ? 'معاينة' : 'Inspect')}
                                                    </span>
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    <PaginationBar data={creditRequests} itemLabel={{ en: 'requests', ar: 'طلب' }} />
                </div>
            </div>

            {/* Review & Decision Modal with Embedded Chat Transcript */}
            <Dialog open={selectedRequest !== null} onOpenChange={(open) => { if (!open && !isProcessing) setSelectedRequest(null); }}>
                <DialogContent className="sm:max-w-3xl max-h-[90vh] p-0 overflow-hidden flex flex-col gap-0">
                    {selectedRequest && (
                        <>
                        {/* Modal Header */}
                        <div className="p-5 border-b border-border/70 flex items-center justify-between gap-3 bg-muted/30 pe-12">
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-base font-bold text-foreground">
                                        {isRtl ? `مراجعة طلب رصيد التعويض #${selectedRequest.id}` : `Review Goodwill Credit Request #${selectedRequest.id}`}
                                    </h3>
                                    {getStatusBadge(selectedRequest.status)}
                                </div>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    {isRtl
                                        ? `اعتماد تعويض بقيمة `
                                        : `Authorizing compensation of `}
                                    <strong className="text-primary">{format(selectedRequest.amount)}</strong>
                                    {isRtl ? ` للعميل ${selectedRequest.user?.name}.` : ` for customer ${selectedRequest.user?.name}.`}
                                </p>
                            </div>
                        </div>

                        {/* Modal Body: Split view of Request Details & Live Chat Conversation */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-6">
                            {/* Summary Cards */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div className="p-3 rounded-2xl bg-muted/30 border border-border/60">
                                    <span className="text-[11px] text-muted-foreground block">{isRtl ? 'حساب العميل' : 'Customer Account'}</span>
                                    <span className="font-bold text-xs text-foreground block mt-0.5">
                                        {selectedRequest.user?.name}
                                    </span>
                                    <span className="text-[10px] text-muted-foreground">
                                        {isRtl ? 'الرصيد الحالي: ' : 'Current Wallet: '}{format(selectedRequest.user?.wallet_balance || 0)}
                                    </span>
                                </div>

                                <div className="p-3 rounded-2xl bg-muted/30 border border-border/60">
                                    <span className="text-[11px] text-muted-foreground block">{isRtl ? 'موظف الخدمة' : 'CS Agent'}</span>
                                    <span className="font-bold text-xs text-foreground block mt-0.5">
                                        {selectedRequest.agent?.name}
                                    </span>
                                    <span className="text-[10px] text-muted-foreground">
                                        {isRtl ? `تذكرة #${selectedRequest.support_chat_id}` : `Ticket #${selectedRequest.support_chat_id}`}
                                    </span>
                                </div>

                                <div className="p-3 rounded-2xl bg-primary/10 border border-primary/20">
                                    <span className="text-[11px] text-primary block font-semibold">{isRtl ? 'مبلغ التعويض' : 'Compensation Amount'}</span>
                                    <span className="font-black text-lg text-primary block">
                                        {format(selectedRequest.amount)}
                                    </span>
                                    <span className="text-[10px] text-primary/80 line-clamp-1">
                                        {isRtl ? 'السبب: ' : 'Reason: '}{selectedRequest.reason}
                                    </span>
                                </div>
                            </div>

                            {/* Agent Notes */}
                            {selectedRequest.notes && (
                                <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 text-xs">
                                    <span className="font-bold text-foreground block mb-0.5">{isRtl ? 'مبررات موظف الدعم:' : 'Agent Justification:'}</span>
                                    <p className="text-muted-foreground italic">"{selectedRequest.notes}"</p>
                                </div>
                            )}

                            {/* Full Chat Thread Context */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                        <MessageSquare className="size-3.5 text-primary" />
                                        <span>{isRtl ? 'سجل محادثة الدعم الفني' : 'Customer Support Conversation Transcript'}</span>
                                    </span>
                                    <span className="text-[11px] text-muted-foreground">
                                        {isRtl ? 'الموضوع: ' : 'Ticket: '}{selectedRequest.support_chat?.subject}
                                    </span>
                                </div>

                                <div className="p-4 rounded-2xl bg-muted/20 border border-border/70 max-h-64 overflow-y-auto space-y-3">
                                    {selectedRequest.support_chat?.messages && selectedRequest.support_chat.messages.length > 0 ? (
                                        selectedRequest.support_chat.messages.map((msg) => {
                                            const isCustomer = msg.sender_type === 'user';
                                            const isSystem = msg.sender_type === 'system';
                                            return (
                                                <div
                                                    key={msg.id}
                                                    className={`p-3 rounded-2xl text-xs space-y-1 ${
                                                        isSystem
                                                            ? 'bg-muted/40 border border-border/50 text-muted-foreground text-center'
                                                            : isCustomer
                                                            ? 'bg-card border border-border/80 me-8'
                                                            : msg.is_internal_note
                                                            ? 'bg-amber-500/10 border border-amber-500/25 ms-8'
                                                            : 'bg-primary/10 border border-primary/20 ms-8'
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between text-[10px] font-semibold text-muted-foreground">
                                                        <span>
                                                            {isSystem
                                                                ? (isRtl ? 'النظام' : 'System')
                                                                : isCustomer
                                                                ? `${selectedRequest.user?.name || (isRtl ? 'العميل' : 'Customer')}`
                                                                : `${msg.sender?.name || (isRtl ? 'موظف الخدمة' : 'CS Agent')} ${msg.is_internal_note ? (isRtl ? '(ملاحظة داخلية)' : '(Internal Note)') : ''}`}
                                                        </span>
                                                        <span>{new Date(msg.created_at).toLocaleTimeString(isRtl ? 'ar-SA' : 'en-US', { hour: '2-digit', minute: '2-digit' })}</span>
                                                    </div>
                                                    <p className="text-xs text-foreground whitespace-pre-line">{msg.message}</p>
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <div className="text-center py-6 text-xs text-muted-foreground">
                                            {isRtl ? 'لا توجد رسائل مسجلة في هذه المحادثة.' : 'No messages found in this chat thread.'}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Decision Form */}
                            {selectedRequest.status === 'pending' ? (
                                <div className="space-y-3 pt-2 border-t border-border/70">
                                    <Label className="text-xs font-bold">
                                        {isRtl ? 'ملاحظات قرار الإدارة (إلزامية في حالة الرفض)' : 'Admin Decision Notes (Required for rejection)'}
                                    </Label>
                                    <Textarea
                                        value={adminNotes}
                                        onChange={(e) => setAdminNotes(e.target.value)}
                                        placeholder={isRtl ? 'أضف ملاحظات اختيارية عند الاعتماد أو اذكر سبب الرفض الإلزامي...' : 'Add optional notes for approval or required reason for rejection...'}
                                        rows={2}
                                        className="text-xs rounded-xl"
                                    />
                                </div>
                            ) : (
                                <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 text-xs">
                                    <span className="font-bold text-foreground block mb-0.5">
                                        {isRtl
                                            ? `قرار الإدارة (${selectedRequest.admin?.name || 'الإدارة'}):`
                                            : `Admin Resolution (${selectedRequest.admin?.name || 'Admin'}):`}
                                    </span>
                                    <p className="text-muted-foreground">
                                        {selectedRequest.admin_notes || (isRtl ? 'لا توجد ملاحظات مراجعة.' : 'No review notes provided.')}
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div className="p-4 border-t border-border/70 bg-muted/20 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                            <Button
                                type="button"
                                variant="outline"
                                disabled={isProcessing}
                                onClick={() => setSelectedRequest(null)}
                                className="rounded-xl font-bold text-xs"
                            >
                                {isRtl ? 'إغلاق' : 'Close'}
                            </Button>

                            {selectedRequest.status === 'pending' && (
                                <div className="flex flex-wrap items-center justify-end gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        disabled={isProcessing}
                                        onClick={handleReject}
                                        className="rounded-xl font-bold text-xs border-rose-500/30 text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                                    >
                                        <XCircle className="size-3.5 me-1.5" />
                                        <span>{isRtl ? 'رفض الطلب' : 'Reject Request'}</span>
                                    </Button>

                                    <Button
                                        type="button"
                                        disabled={isProcessing}
                                        onClick={handleApprove}
                                        className="rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-xs"
                                    >
                                        {isProcessing ? <Loader2 className="size-3.5 animate-spin me-1.5" /> : <CheckCircle2 className="size-3.5 me-1.5" />}
                                        <span>{isRtl ? `اعتماد وإيداع بالمحفظة (${format(selectedRequest.amount)})` : `Approve & Credit Wallet (${format(selectedRequest.amount)})`}</span>
                                    </Button>
                                </div>
                            )}
                        </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </PanelLayout>
    );
}
