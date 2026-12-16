import React, { useState, useRef, useEffect } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { useCurrency } from '@/hooks/use-currency';
import { translateLoyaltyTier, translateStatus } from '@/lib/labels';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Headphones,
    MessageSquare,
    Clock,
    CheckCircle2,
    Send,
    Package,
    ShieldCheck,
    UserCheck,
    AlertTriangle,
    Flame,
    FileText,
    ExternalLink,
    Store as StoreIcon,
    ArrowRight,
    ArrowLeft,
    Sparkles,
    Lock,
    Eye,
    ChevronDown,
    Paperclip,
    Loader2,
    Wallet,
    Star,
    Award,
    TrendingUp,
    RotateCcw,
    Scale,
    Calendar,
    XCircle,
    Info,
    HelpCircle,
    Plus,
} from 'lucide-react';
import { useRealtimeChat } from '@/hooks/use-realtime-chat';
import { ChatAttachmentRenderer, ChatAttachmentInput } from '@/components/chat-attachment-renderer';
import { CANNED_RESPONSES, CannedResponseItem } from '@/data/canned-responses';
import { toast } from 'sonner';

interface SupportMessageItem {
    id: number;
    sender_id?: number | null;
    sender_type: 'user' | 'customer_service' | 'system';
    message: string;
    is_internal_note: boolean;
    attachments?: Array<{ name: string; url: string; size?: number; mime?: string; is_image?: boolean }> | null;
    created_at: string;
    sender?: { id: number; name: string; role: string } | null;
    isOptimistic?: boolean;
    hasFailed?: boolean;
}

interface SupportChatDetail {
    id: number;
    subject: string;
    category: string;
    status: 'open' | 'in_progress' | 'resolved' | 'closed';
    priority: 'low' | 'medium' | 'high' | 'urgent';
    guest_name?: string | null;
    guest_email?: string | null;
    rating?: number | null;
    feedback?: string | null;
    rated_at?: string | null;
    last_message_at?: string;
    created_at: string;
    user?: {
        id: number;
        name: string;
        email: string;
        wallet_balance?: string | number;
        loyalty_points?: number;
        created_at: string;
    } | null;
    assigned_agent?: { id: number; name: string; email: string } | null;
    order?: {
        id: number;
        order_number: string;
        status: string;
        total: string | number;
        subtotal: string | number;
        shipping_fee: string | number;
        payment_method: string;
        created_at: string;
        items: {
            id: number;
            product_id: number;
            product_name: any;
            price: string | number;
            quantity: number;
            product?: { id: number; name: any; slug: string } | null;
            vendor?: { id: number; name: any } | null;
            store?: { id: number; name: any; slug?: string } | null;
        }[];
    } | null;
    messages: SupportMessageItem[];
}

interface Customer360Data {
    lifetime_spent: number;
    orders_count: number;
    returns_count: number;
    disputes_count: number;
    wallet_balance: number;
    loyalty_points: number;
    loyalty_tier: string;
    member_since?: string;
}

interface GoodwillRequestItem {
    id: number;
    amount: string | number;
    reason: string;
    notes?: string | null;
    status: 'pending' | 'approved' | 'rejected';
    admin_notes?: string | null;
    created_at: string;
    reviewed_at?: string | null;
    admin?: { id: number; name: string } | null;
    agent?: { id: number; name: string } | null;
}

interface CSChatShowProps {
    chat: SupportChatDetail;
    customer360?: Customer360Data | null;
    goodwillCredits?: GoodwillRequestItem[];
}

export default function CSChatShow({ chat, customer360, goodwillCredits = [] }: CSChatShowProps) {
    const { t, isRtl, resolveBilingual } = useLocale();
    const { format } = useCurrency();
    const page = usePage();
    const authUser = (page.props as any).auth?.user as { id: number; name: string };

    const [replyText, setReplyText] = useState('');
    const [isInternalNote, setIsInternalNote] = useState(false);
    const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const chatScrollContainerRef = useRef<HTMLDivElement>(null);

    // Goodwill Credit Modal State
    const [isGoodwillModalOpen, setIsGoodwillModalOpen] = useState(false);
    const [goodwillAmount, setGoodwillAmount] = useState('10.00');
    const [goodwillReason, setGoodwillReason] = useState('Shipping delay compensation');
    const [goodwillNotes, setGoodwillNotes] = useState('');
    const [isSubmittingGoodwill, setIsSubmittingGoodwill] = useState(false);

    // List of goodwill credits (merge prop or chat relation)
    const creditsList: GoodwillRequestItem[] =
        goodwillCredits && goodwillCredits.length > 0
            ? goodwillCredits
            : ((chat as any).goodwill_credit_requests || []);
    const hasPendingGoodwill = creditsList.some((c) => c.status === 'pending');

    const scrollToBottom = (smooth = true) => {
        if (chatScrollContainerRef.current) {
            chatScrollContainerRef.current.scrollTo({
                top: chatScrollContainerRef.current.scrollHeight,
                behavior: smooth ? 'smooth' : 'auto',
            });
        }
    };

    const {
        messages: liveMessages,
        isSending: isRealtimeSending,
        chatStatus: realtimeChatStatus,
        sendMessage: sendRealtimeMessage,
    } = useRealtimeChat({
        chatId: chat.id,
        initialMessages: chat.messages as any,
        currentUserId: authUser?.id,
        currentSenderType: 'customer_service',
        onNewMessage: () => {
            setTimeout(() => {
                scrollToBottom(true);
            }, 60);
        },
    });
    const currentStatus = realtimeChatStatus || chat.status;
    const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
    const [isAssigningChat, setIsAssigningChat] = useState(false);

    useEffect(() => {
        scrollToBottom(false);
    }, [liveMessages]);

    const applyCannedResponse = (templateText: string) => {
        const customerName = chat.user?.name || chat.guest_name || 'Customer';
        const orderNumber = chat.order?.order_number || '';
        const populated = templateText
            .replace(/{customer_name}/g, customerName)
            .replace(/{order_number}/g, orderNumber);

        setReplyText((prev) => (prev.trim() ? `${prev}\n\n${populated}` : populated));
    };

    const handleSendReply = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!replyText.trim() && attachedFiles.length === 0) return;

        const text = replyText;
        const files = [...attachedFiles];
        const internal = isInternalNote;

        setReplyText('');
        setAttachedFiles([]);
        setIsInternalNote(false);

        const success = await sendRealtimeMessage({
            message: text,
            files: files,
            isInternalNote: internal,
        });

        if (!success) {
            setReplyText(text);
            setAttachedFiles(files);
            setIsInternalNote(internal);
        } else {
            setTimeout(() => {
                scrollToBottom(true);
            }, 60);
        }
    };

    const handleStatusChange = (newStatus: string) => {
        if (isUpdatingStatus) return;
        setIsUpdatingStatus(true);
        router.patch(
            `/cs/chats/${chat.id}/status`,
            { status: newStatus },
            {
                preserveScroll: true,
                onError: () => toast.error(isRtl ? 'تعذّر تحديث حالة المحادثة.' : 'Failed to update ticket status.'),
                onFinish: () => setIsUpdatingStatus(false),
            }
        );
    };

    const handleAssignToMe = () => {
        if (isAssigningChat) return;
        setIsAssigningChat(true);
        router.patch(`/cs/chats/${chat.id}/assign`, {}, {
            preserveScroll: true,
            onError: () => toast.error(isRtl ? 'تعذّر إسناد التذكرة.' : 'Failed to assign ticket.'),
            onFinish: () => setIsAssigningChat(false),
        });
    };

    const handleRequestGoodwill = (e: React.FormEvent) => {
        e.preventDefault();
        if (!goodwillAmount || Number(goodwillAmount) <= 0 || isSubmittingGoodwill) return;

        setIsSubmittingGoodwill(true);
        router.post(
            `/cs/chats/${chat.id}/goodwill-credit`,
            {
                amount: Number(goodwillAmount),
                reason: goodwillReason,
                notes: goodwillNotes,
            },
            {
                preserveScroll: true,
                onSuccess: (p: any) => {
                    if (!p?.props?.flash?.error) {
                        setIsGoodwillModalOpen(false);
                        setGoodwillNotes('');
                    }
                },
                onError: (errors) => {
                    toast.error((Object.values(errors)[0] as string) || (isRtl ? 'تعذّر إرسال طلب الرصيد التعويضي.' : 'Failed to submit goodwill credit request.'));
                },
                onFinish: () => {
                    setIsSubmittingGoodwill(false);
                },
            }
        );
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'open':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        <Clock className="size-3" />
                        <span>{t('help.status_open')}</span>
                    </span>
                );
            case 'in_progress':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                        <Headphones className="size-3" />
                        <span>{t('help.status_in_progress')}</span>
                    </span>
                );
            case 'resolved':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 className="size-3" />
                        <span>{t('help.status_resolved')}</span>
                    </span>
                );
            case 'closed':
            default:
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-muted text-muted-foreground border border-border">
                        <span>{t('help.status_closed')}</span>
                    </span>
                );
        }
    };

    const getPriorityBadge = (p: string) => {
        switch (p) {
            case 'urgent':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20">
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
            default:
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                        <span>{t('help.priority_medium')}</span>
                    </span>
                );
        }
    };

    const getCategoryLabel = (category: string) => {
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

    return (
        <PanelLayout variant="cs">
            <Head title={isRtl ? `تذكرة #${chat.id} - ${localizeSubject(chat.subject)}` : `Ticket #${chat.id} - ${chat.subject}`} />

            <div className="space-y-6">
                {/* Top Nav Back */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <Button variant="ghost" size="sm" asChild className="rounded-xl text-xs gap-1.5 font-bold">
                        <Link href="/cs/chats">
                            {isRtl ? <ArrowRight className="size-3.5" /> : <ArrowLeft className="size-3.5" />}
                            <span>{isRtl ? 'العودة لقائمة التذاكر' : 'Back to Ticket Queue'}</span>
                        </Link>
                    </Button>

                    <div className="flex flex-wrap items-center gap-2">
                        {/* Status switcher */}
                        <div className="flex items-center gap-1.5 bg-card border border-border/80 rounded-xl p-1 shadow-2xs">
                            <span className="text-xs text-muted-foreground ps-2">{isRtl ? 'الحالة:' : 'Status:'}</span>
                            <select
                                value={currentStatus}
                                disabled={isUpdatingStatus}
                                onChange={(e) => handleStatusChange(e.target.value)}
                                className="h-8 px-2.5 rounded-lg border-0 bg-transparent text-xs font-bold text-foreground focus:ring-1 focus:ring-primary focus:outline-hidden disabled:opacity-50"
                            >
                                <option value="open">{isRtl ? 'مفتوحة / قيد الانتظار' : 'Open / Waiting'}</option>
                                <option value="in_progress">{isRtl ? 'قيد المعالجة' : 'In Progress'}</option>
                                <option value="resolved">{isRtl ? 'تم الحل' : 'Resolved'}</option>
                                <option value="closed">{isRtl ? 'مغلقة' : 'Closed'}</option>
                            </select>
                        </div>

                        {/* Assign to me button */}
                        {chat.assigned_agent?.id !== authUser?.id && (
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isAssigningChat}
                                onClick={handleAssignToMe}
                                className="h-9 rounded-xl font-bold text-xs gap-1.5 border-dashed border-primary/50 text-primary hover:bg-primary/10 cursor-pointer"
                            >
                                <UserCheck className="size-3.5" />
                                <span>{isAssigningChat ? (isRtl ? 'جاري الإسناد...' : 'Assigning...') : t('cs.assign_to_me')}</span>
                            </Button>
                        )}
                    </div>
                </div>

                {/* Main Content Grid: Chat conversation + Customer/Order Sidebar */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left: Chat Area */}
                    <div className="lg:col-span-8 bg-card border border-border/80 rounded-3xl shadow-xs overflow-hidden flex flex-col h-[70dvh] min-h-[440px] lg:h-[750px]">
                        {/* Header */}
                        <div className="p-4 sm:p-5 border-b border-border/70 bg-muted/20 flex flex-wrap items-center justify-between gap-3 text-start">
                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    {getStatusBadge(currentStatus)}
                                    {getPriorityBadge(chat.priority)}
                                    <span className="text-xs font-semibold text-muted-foreground">
                                        {isRtl ? `تذكرة #${chat.id}` : `Ticket #${chat.id}`} • {getCategoryLabel(chat.category)}
                                    </span>

                                    {/* CSAT Customer Rating Badge if rated */}
                                    {chat.rating && (
                                        <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30">
                                            <div className="flex items-center">
                                                {[1, 2, 3, 4, 5].map((s) => (
                                                    <Star
                                                        key={s}
                                                        className={`size-3 ${
                                                            s <= (chat.rating || 0)
                                                                ? 'fill-amber-400 text-amber-500'
                                                                : 'text-muted-foreground/30'
                                                        }`}
                                                    />
                                                ))}
                                            </div>
                                            <span>{chat.rating}/5 CSAT</span>
                                        </div>
                                    )}
                                </div>
                                <h2 className="text-lg font-extrabold text-foreground">
                                    {localizeSubject(chat.subject)}
                                </h2>
                                {chat.feedback && (
                                    <p className="text-xs text-amber-700 dark:text-amber-300 italic">
                                        {isRtl ? 'تقييم العميل: ' : 'Customer Review: '}"{chat.feedback}"
                                    </p>
                                )}
                            </div>

                            <div className="text-start sm:text-end">
                                <span className="text-[11px] text-muted-foreground block">{isRtl ? 'الوكيل المعين:' : 'Assigned Agent:'}</span>
                                <span className="text-xs font-bold text-foreground">
                                    {chat.assigned_agent?.name || (isRtl ? 'غير معين' : 'Unassigned')}
                                </span>
                            </div>
                        </div>

                        {/* Messages Thread */}
                        <div ref={chatScrollContainerRef} className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4">
                            {liveMessages.map((msg) => {
                                const isCustomer = msg.sender_type === 'user';
                                const isInternal = msg.is_internal_note;
                                const isSystem = msg.sender_type === 'system';

                                if (isSystem) {
                                    return (
                                        <div key={msg.id} className="text-center my-3">
                                            <span className="inline-block px-3 py-1 rounded-full bg-muted text-[11px] font-semibold text-muted-foreground border border-border">
                                                {msg.message}
                                            </span>
                                        </div>
                                    );
                                }

                                if (isInternal) {
                                    return (
                                        <div
                                            key={msg.id}
                                            className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 my-2 max-w-[90%] mx-auto shadow-2xs text-start"
                                        >
                                            <div className="flex items-center justify-between gap-2 mb-1 text-[11px] text-amber-700 dark:text-amber-400 font-bold">
                                                <div className="flex items-center gap-1.5">
                                                    <Lock className="size-3" />
                                                    <span>{isRtl ? 'ملاحظة داخلية (لفريق خدمة العملاء فقط)' : 'INTERNAL NOTE (CS Team Eyes Only)'}</span>
                                                    <span>• {msg.sender?.name || (isRtl ? 'وكيل' : 'Agent')}</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-[10px] font-normal text-muted-foreground">
                                                        {new Date(msg.created_at).toLocaleTimeString(isRtl ? 'ar-EG' : [], {
                                                            hour: '2-digit',
                                                            minute: '2-digit',
                                                        })}
                                                    </span>
                                                    {msg.isOptimistic && (
                                                        <span className="text-[10px] text-amber-600 italic flex items-center gap-0.5">
                                                            <Loader2 className="size-2.5 animate-spin" /> {isRtl ? 'جاري الحفظ...' : 'Saving...'}
                                                        </span>
                                                    )}
                                                    {msg.hasFailed && (
                                                        <span className="text-[10px] text-red-600 font-bold">
                                                            {isRtl ? 'فشل الإرسال' : 'Failed to send'}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            {msg.message && (
                                                <p className="text-xs text-foreground leading-relaxed whitespace-pre-line">
                                                    {msg.message}
                                                </p>
                                            )}
                                            {msg.attachments && msg.attachments.length > 0 && (
                                                <div className={msg.message ? 'mt-2' : ''}>
                                                    <ChatAttachmentRenderer attachments={msg.attachments} isOwnMessage={false} />
                                                </div>
                                            )}
                                        </div>
                                    );
                                }

                                return (
                                    <div
                                        key={msg.id}
                                        className={`flex flex-col ${
                                            isCustomer
                                                ? isRtl ? 'items-end' : 'items-start'
                                                : isRtl ? 'items-start' : 'items-end'
                                        }`}
                                    >
                                        <div className="flex items-center gap-1.5 mb-1 px-1">
                                            <span className="text-[11px] font-bold text-muted-foreground">
                                                {isCustomer
                                                    ? chat.user?.name || chat.guest_name || (isRtl ? 'العميل' : 'Customer')
                                                    : `${msg.sender?.name || (isRtl ? 'وكيل الدعم' : 'Support Agent')} (CS)`}
                                            </span>
                                            <span className="text-[10px] text-muted-foreground/70">
                                                {new Date(msg.created_at).toLocaleTimeString(isRtl ? 'ar-EG' : [], {
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                })}
                                            </span>
                                            {msg.isOptimistic && (
                                                <span className="text-[10px] text-muted-foreground italic flex items-center gap-0.5">
                                                    <Loader2 className="size-2.5 animate-spin" /> {isRtl ? 'جاري الإرسال...' : 'Sending...'}
                                                </span>
                                            )}
                                            {msg.hasFailed && (
                                                <span className="text-[10px] text-red-600 font-bold">
                                                    {isRtl ? 'فشل الإرسال' : 'Failed to send'}
                                                </span>
                                            )}
                                        </div>

                                        <div
                                            className={`max-w-[85%] rounded-2xl p-3.5 text-xs sm:text-sm leading-relaxed shadow-2xs text-start ${
                                                isCustomer
                                                    ? 'bg-muted/70 text-foreground border border-border/80 rounded-tl-none'
                                                    : 'bg-primary text-primary-foreground font-medium rounded-tr-none'
                                            }`}
                                        >
                                            {msg.message && <p className="whitespace-pre-line">{msg.message}</p>}
                                            {msg.attachments && msg.attachments.length > 0 && (
                                                <div className={msg.message ? 'mt-2' : ''}>
                                                    <ChatAttachmentRenderer
                                                        attachments={msg.attachments}
                                                        isOwnMessage={!isCustomer}
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Canned Quick Responses / Macros Toolbar */}
                        <div className="px-4 py-2 border-t border-border/60 bg-muted/20 flex items-center gap-2 overflow-x-auto text-xs">
                            {/* Full Macro Dropdown Menu */}
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-7 px-2.5 rounded-lg text-xs font-bold gap-1.5 shrink-0 bg-card border-primary/30 text-primary hover:bg-primary/10 cursor-pointer"
                                    >
                                        <Sparkles className="size-3 text-amber-500" />
                                        <span>{isRtl ? 'ردود جاهزة (ماكرو)' : 'Canned Macros'}</span>
                                        <ChevronDown className="size-3 opacity-60" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="start" className="w-80 max-h-96 overflow-y-auto">
                                    <DropdownMenuLabel className="text-[11px] font-bold text-muted-foreground uppercase text-start">
                                        {isRtl ? 'قوالب الردود السريعة' : 'Quick Reply Templates (Macros)'}
                                    </DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    {CANNED_RESPONSES.map((tmpl) => (
                                        <DropdownMenuItem
                                            key={tmpl.id}
                                            onClick={() => applyCannedResponse(isRtl ? tmpl.ar : tmpl.en)}
                                            className="flex flex-col items-start gap-1 py-2 cursor-pointer text-start"
                                        >
                                            <div className="flex items-center justify-between w-full">
                                                <span className="font-bold text-xs text-foreground">{isRtl ? tmpl.titleAr : tmpl.title}</span>
                                                <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-semibold">
                                                    {isRtl ? ({ general: 'عام', shipping: 'الشحن', returns: 'الإرجاع', refunds: 'الاسترداد', disputes: 'النزاعات' }[tmpl.category] ?? tmpl.category) : tmpl.category}
                                                </span>
                                            </div>
                                            <p className="text-[11px] text-muted-foreground line-clamp-2">
                                                {isRtl ? tmpl.ar : tmpl.en}
                                            </p>
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>

                            <div className="h-4 w-px bg-border/80 shrink-0" />

                            {/* Quick Shortcut Chips */}
                            {CANNED_RESPONSES.slice(0, 4).map((tmpl) => (
                                <button
                                    key={tmpl.id}
                                    type="button"
                                    onClick={() => applyCannedResponse(isRtl ? tmpl.ar : tmpl.en)}
                                    className="px-2.5 py-1 rounded-lg bg-card border border-border/70 hover:border-primary/50 text-[11px] text-muted-foreground hover:text-foreground whitespace-nowrap transition-colors cursor-pointer shrink-0"
                                    title={isRtl ? tmpl.ar : tmpl.en}
                                >
                                    {isRtl ? tmpl.titleAr : tmpl.title}
                                </button>
                            ))}
                        </div>

                        {/* Reply Form */}
                        <form onSubmit={handleSendReply} className="p-4 border-t border-border/70 bg-card space-y-2.5">
                            <div className="flex items-center justify-between">
                                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={isInternalNote}
                                        onChange={(e) => setIsInternalNote(e.target.checked)}
                                        className="rounded border-input text-amber-500 focus:ring-amber-500"
                                    />
                                    <span className={isInternalNote ? 'text-amber-600 font-bold' : 'text-muted-foreground'}>
                                        {t('cs.internal_note')}
                                    </span>
                                </label>

                                {isInternalNote && (
                                    <span className="text-[10px] text-amber-600 bg-amber-500/10 px-2 py-0.5 rounded-full font-bold">
                                        {isRtl ? 'مخفية عن العميل' : 'Hidden from customer'}
                                    </span>
                                )}
                            </div>

                            <ChatAttachmentInput
                                files={attachedFiles}
                                onFilesChanged={setAttachedFiles}
                                disabled={isRealtimeSending}
                            />

                            <div className="flex items-end gap-2">
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    onChange={(e) => {
                                        if (e.target.files) {
                                            const arr = Array.from(e.target.files);
                                            setAttachedFiles((prev) => [...prev, ...arr]);
                                        }
                                        e.target.value = '';
                                    }}
                                    multiple
                                    className="hidden"
                                    accept="image/*,.pdf,.doc,.docx,.txt,.zip"
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isRealtimeSending}
                                    className="h-11 w-11 rounded-2xl shrink-0 cursor-pointer"
                                    title={isRtl ? 'إرفاق ملفات أو وسائط' : 'Attach files or media'}
                                >
                                    <Paperclip className="size-4 text-muted-foreground" />
                                </Button>

                                <textarea
                                    rows={3}
                                    value={replyText}
                                    onChange={(e) => setReplyText(e.target.value)}
                                    placeholder={
                                        isInternalNote
                                            ? (isRtl ? 'اكتب ملاحظة خاصة لوكلاء خدمة العملاء...' : 'Write private note for customer service agents...')
                                            : (isRtl ? 'اكتب ردك للعميل...' : 'Write your reply to the customer...')
                                    }
                                    className={`flex-1 min-w-0 p-3 rounded-2xl text-xs border resize-none focus:outline-hidden focus:ring-2 ${
                                        isInternalNote
                                            ? 'bg-amber-500/5 border-amber-500/30 focus:ring-amber-500'
                                            : 'bg-muted/20 border-input focus:ring-primary'
                                    }`}
                                />
                                <Button
                                    type="submit"
                                    disabled={isRealtimeSending || (!replyText.trim() && attachedFiles.length === 0)}
                                    className={`h-11 px-5 rounded-2xl font-bold gap-2 text-xs shrink-0 cursor-pointer ${
                                        isInternalNote ? 'bg-amber-600 hover:bg-amber-700 text-white' : ''
                                    }`}
                                >
                                    {isRealtimeSending ? (
                                        <Loader2 className="size-3.5 animate-spin" />
                                    ) : (
                                        <Send className="size-3.5" />
                                    )}
                                    <span>{isInternalNote ? (isRtl ? 'إضافة ملاحظة' : 'Add Note') : t('cs.send_reply')}</span>
                                </Button>
                            </div>
                        </form>
                    </div>

                    {/* Right: Customer 360, Goodwill Credit, & Linked Order Sidebar */}
                    <div className="lg:col-span-4 space-y-6">
                        {/* 1. Customer 360° Profile Card */}
                        {customer360 ? (
                            <div className="bg-card border border-border/80 rounded-3xl p-5 shadow-xs space-y-4 text-start">
                                <div className="flex items-center justify-between">
                                    <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                                        <Award className="size-4 text-amber-500" />
                                        <span>{isRtl ? 'ملف العميل 360°' : 'Customer 360° Profile'}</span>
                                    </h3>
                                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                        {translateLoyaltyTier(customer360.loyalty_tier, isRtl)}
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="p-3 rounded-2xl bg-muted/30 border border-border/50 text-start">
                                        <span className="text-[10px] text-muted-foreground block font-medium">
                                            {isRtl ? 'إجمالي الإنفاق' : 'Lifetime Spend'}
                                        </span>
                                        <span className="text-base font-black text-foreground">
                                            {format(customer360.lifetime_spent)}
                                        </span>
                                    </div>
                                    <div className="p-3 rounded-2xl bg-muted/30 border border-border/50 text-start">
                                        <span className="text-[10px] text-muted-foreground block font-medium">
                                            {isRtl ? 'رصيد المحفظة' : 'Wallet Balance'}
                                        </span>
                                        <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                                            {format(customer360.wallet_balance)}
                                        </span>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-muted/20 border border-border/40 text-xs text-start">
                                        <span className="text-muted-foreground block text-[10px]">
                                            {isRtl ? 'الطلبات المقدمة' : 'Orders Placed'}
                                        </span>
                                        <span className="font-bold text-foreground">{customer360.orders_count}</span>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-muted/20 border border-border/40 text-xs text-start">
                                        <span className="text-muted-foreground block text-[10px]">
                                            {isRtl ? 'نقاط الولاء' : 'Loyalty Points'}
                                        </span>
                                        <span className="font-bold text-foreground">
                                            {customer360.loyalty_points.toLocaleString()} {isRtl ? 'نقطة' : 'pts'}
                                        </span>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-muted/20 border border-border/40 text-xs text-start">
                                        <span className="text-muted-foreground block text-[10px]">
                                            {isRtl ? 'الإرجاعات' : 'Returns'}
                                        </span>
                                        <span className="font-bold text-foreground">{customer360.returns_count}</span>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-muted/20 border border-border/40 text-xs text-start">
                                        <span className="text-muted-foreground block text-[10px]">
                                            {isRtl ? 'النزاعات' : 'Disputes'}
                                        </span>
                                        <span className="font-bold text-foreground">{customer360.disputes_count}</span>
                                    </div>
                                </div>
                            </div>
                        ) : null}

                        {/* 2. Customer Information Card */}
                        <div className="bg-card border border-border/80 rounded-3xl p-5 shadow-xs space-y-4 text-start">
                            <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                                <UserCheck className="size-4 text-primary" />
                                <span>{t('cs.customer_details')}</span>
                            </h3>

                            <div className="space-y-2 text-xs">
                                <div>
                                    <span className="text-muted-foreground block text-[11px]">{isRtl ? 'الاسم:' : 'Name:'}</span>
                                    <span className="font-bold text-foreground text-sm">
                                        {chat.user?.name || chat.guest_name || (isRtl ? 'مستخدم زائر' : 'Guest User')}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-muted-foreground block text-[11px]">{isRtl ? 'البريد الإلكتروني:' : 'Email:'}</span>
                                    <span className="font-mono text-foreground">
                                        {chat.user?.email || chat.guest_email || '—'}
                                    </span>
                                </div>
                                {chat.user && (
                                    <div>
                                        <span className="text-muted-foreground block text-[11px]">{isRtl ? 'تاريخ التسجيل:' : 'Registered:'}</span>
                                        <span className="text-muted-foreground">
                                            {new Date(chat.user.created_at).toLocaleDateString(isRtl ? 'ar-EG' : [], {
                                                year: 'numeric',
                                                month: 'short',
                                                day: 'numeric',
                                            })}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* 3. Goodwill Wallet Credit Card */}
                        <div className="bg-card border border-border/80 rounded-3xl p-5 shadow-xs space-y-4 text-start">
                            <div className="flex items-center justify-between">
                                <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                                    <Wallet className="size-4 text-emerald-500" />
                                    <span>{isRtl ? 'رصيد ترضية بالمحفظة' : 'Goodwill Wallet Credit'}</span>
                                </h3>

                                {chat.user && (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        disabled={hasPendingGoodwill}
                                        onClick={() => setIsGoodwillModalOpen(true)}
                                        className="h-7 px-2.5 rounded-lg text-xs font-bold gap-1 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
                                    >
                                        <Plus className="size-3" />
                                        <span>{isRtl ? 'طلب رصيد' : 'Request Credit'}</span>
                                    </Button>
                                )}
                            </div>

                            {/* Existing Requests */}
                            {creditsList.length > 0 ? (
                                <div className="space-y-2">
                                    {creditsList.map((credit) => (
                                        <div
                                            key={credit.id}
                                            className="p-3 rounded-2xl bg-muted/30 border border-border/60 text-xs space-y-1.5 text-start"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="font-black text-emerald-600 dark:text-emerald-400">
                                                    {format(credit.amount)}
                                                </span>
                                                {credit.status === 'pending' && (
                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 border border-amber-500/20">
                                                        {isRtl ? 'قيد مراجعة الإدارة' : 'Pending Admin Review'}
                                                    </span>
                                                )}
                                                {credit.status === 'approved' && (
                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                                                        {isRtl ? 'معتمد من الإدارة' : 'Approved by Admin'}
                                                    </span>
                                                )}
                                                {credit.status === 'rejected' && (
                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/10 text-red-600 border border-red-500/20">
                                                        {isRtl ? 'مرفوض' : 'Rejected'}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-[11px] text-muted-foreground font-medium">
                                                {isRtl ? 'السبب: ' : 'Reason: '}{credit.reason}
                                            </p>
                                            {credit.admin_notes && (
                                                <p className="text-[10px] text-muted-foreground italic">
                                                    {isRtl ? 'ملاحظة الإدارة: ' : 'Admin Note: '}"{credit.admin_notes}"
                                                </p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="p-3 rounded-2xl bg-muted/20 border border-border/40 text-xs text-muted-foreground text-start">
                                    <p className="text-[11px] leading-relaxed">
                                        {isRtl
                                            ? 'لم يتم طلب رصيد ترضية بعد. يمكن لوكلاء الدعم طلب تعويض فوري للعميل يتم توجيهه إلى لوحة الإدارة للمراجعة.'
                                            : 'No goodwill credits requested yet. CS agents can request instant compensation for customers which is routed to the Admin panel for review.'}
                                    </p>
                                </div>
                            )}

                            {hasPendingGoodwill && (
                                <p className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                                    <Clock className="size-3" />
                                    <span>{isRtl ? 'يوجد طلب قيد مراجعة الإدارة حالياً.' : 'A request is currently pending admin review.'}</span>
                                </p>
                            )}
                        </div>

                        {/* 4. Linked Order Summary Card */}
                        <div className="bg-card border border-border/80 rounded-3xl p-5 shadow-xs space-y-4 text-start">
                            <div className="flex items-center justify-between">
                                <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                                    <Package className="size-4 text-primary" />
                                    <span>{t('cs.linked_order')}</span>
                                </h3>

                                <Link
                                    href="/cs/orders"
                                    className="text-[11px] font-bold text-primary hover:underline"
                                >
                                    {isRtl ? 'بحث في الطلبات' : 'Lookup Orders'}
                                </Link>
                            </div>

                            {chat.order ? (
                                <div className="space-y-4">
                                    <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60">
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="font-mono font-black text-sm text-primary" dir="ltr">
                                                {chat.order.order_number}
                                            </span>
                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                                                {translateStatus(chat.order.status, isRtl)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                                            <span>{isRtl ? 'المبلغ الإجمالي:' : 'Total Amount:'}</span>
                                            <span className="font-bold text-foreground">
                                                {format(chat.order.total)}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Order items */}
                                    <div className="space-y-2">
                                        <span className="text-[11px] font-bold text-muted-foreground uppercase">
                                            {isRtl ? `المنتجات المطلوبة (${chat.order.items?.length || 0})` : `Ordered Products (${chat.order.items?.length || 0})`}
                                        </span>
                                        <div className="space-y-2 max-h-48 overflow-y-auto pe-1">
                                            {chat.order.items?.map((item) => (
                                                <div
                                                    key={item.id}
                                                    className="p-2.5 rounded-xl bg-muted/20 border border-border/50 text-xs flex items-center justify-between gap-2"
                                                >
                                                    <div className="min-w-0">
                                                        <span className="font-semibold text-foreground line-clamp-1">
                                                            {resolveBilingual(item.product_name || item.product?.name, 'Product')}
                                                        </span>
                                                        <div className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                                                            <StoreIcon className="size-3 text-primary" />
                                                            <span>{resolveBilingual(item.vendor?.name || item.store?.name, 'Merchant')}</span>
                                                            <span>•</span>
                                                            <span>{isRtl ? 'الكمية:' : 'Qty:'} {item.quantity}</span>
                                                        </div>
                                                    </div>
                                                    <span className="font-bold text-foreground shrink-0">
                                                        {format(item.price)}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <Button asChild variant="outline" size="sm" className="w-full rounded-xl font-bold text-xs gap-1.5 cursor-pointer">
                                        <Link href={`/cs/orders/${chat.order.order_number}`}>
                                            <ExternalLink className="size-3.5" />
                                            <span>{isRtl ? 'معاينة تفاصيل الطلب' : 'Inspect Order Details'}</span>
                                        </Link>
                                    </Button>
                                </div>
                            ) : (
                                <div className="text-center py-6 text-muted-foreground">
                                    <p className="text-xs mb-3">{t('cs.no_linked_order')}</p>
                                    <Button asChild variant="outline" size="sm" className="rounded-xl font-bold text-xs cursor-pointer">
                                        <Link href="/cs/orders">{isRtl ? 'البحث في طلبات العميل' : 'Search Customer Orders'}</Link>
                                    </Button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Goodwill Credit Request Modal */}
            <Dialog open={isGoodwillModalOpen} onOpenChange={setIsGoodwillModalOpen}>
                <DialogContent className="max-w-md rounded-3xl">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-lg text-start">
                            <Wallet className="size-5 text-emerald-500" />
                            <span>{isRtl ? 'طلب رصيد ترضية بالمحفظة' : 'Request Goodwill Wallet Credit'}</span>
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground text-start">
                            {isRtl ? (
                                <>
                                    تقديم تعويض رصيد ترضية للعميل <strong className="text-foreground">{chat.user?.name}</strong>.
                                    يتطلب هذا الطلب <span className="font-bold text-primary">موافقة الإدارة</span> وستقوم الإدارة بمراجعة نص هذه المحادثة قبل اعتماد الصرف.
                                </>
                            ) : (
                                <>
                                    Submit a goodwill credit compensation for customer <strong className="text-foreground">{chat.user?.name}</strong>.
                                    This request requires <span className="font-bold text-primary">Admin approval</span> and the Admin will inspect this chat transcript before authorizing payment.
                                </>
                            )}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleRequestGoodwill} className="space-y-4 pt-2">
                        <div className="space-y-1.5 text-start">
                            <Label htmlFor="gw-amount" className="text-xs font-bold">
                                {isRtl ? 'مبلغ الرصيد ($)' : 'Credit Amount ($)'}
                            </Label>
                            <Input
                                id="gw-amount"
                                type="number"
                                step="0.5"
                                min="0.5"
                                max="500"
                                value={goodwillAmount}
                                onChange={(e) => setGoodwillAmount(e.target.value)}
                                required
                                className="rounded-xl text-sm font-black"
                            />
                            <span className="text-[10px] text-muted-foreground">
                                {isRtl ? 'الحد الأقصى للرصيد التعويضي لكل تذكرة: $500.00' : 'Maximum compensation credit per ticket: $500.00'}
                            </span>
                        </div>

                        <div className="space-y-1.5 text-start">
                            <Label htmlFor="gw-reason" className="text-xs font-bold">
                                {isRtl ? 'سبب التعويض' : 'Reason for Compensation'}
                            </Label>
                            <select
                                id="gw-reason"
                                value={goodwillReason}
                                onChange={(e) => setGoodwillReason(e.target.value)}
                                className="w-full h-10 px-3 rounded-xl border border-input bg-card text-xs font-medium focus:ring-1 focus:ring-primary focus:outline-hidden"
                            >
                                <option value="Shipping delay compensation">
                                    {isRtl ? 'تعويض تأخر الشحن' : 'Shipping delay compensation'}
                                </option>
                                <option value="Defective or damaged product compensation">
                                    {isRtl ? 'تعويض منتج تالف أو معيب' : 'Defective or damaged product compensation'}
                                </option>
                                <option value="Missing order item courtesy">
                                    {isRtl ? 'تعويض بند مفقود من الطلب' : 'Missing order item courtesy'}
                                </option>
                                <option value="Service inconvenience gesture">
                                    {isRtl ? 'بادرة إرضاء لخلل في الخدمة' : 'Service inconvenience gesture'}
                                </option>
                                <option value="Order cancellation compensation">
                                    {isRtl ? 'تعويض إلغاء الطلب' : 'Order cancellation compensation'}
                                </option>
                                <option value="Customer retention gesture">
                                    {isRtl ? 'بادرة استبقاء العميل' : 'Customer retention gesture'}
                                </option>
                                <option value="Other">{isRtl ? 'أخرى' : 'Other'}</option>
                            </select>
                        </div>

                        <div className="space-y-1.5 text-start">
                            <Label htmlFor="gw-notes" className="text-xs font-bold">
                                {isRtl ? 'ملاحظة التبرير لمراجع الإدارة' : 'Justification Note for Admin Reviewer'}
                            </Label>
                            <Textarea
                                id="gw-notes"
                                rows={3}
                                value={goodwillNotes}
                                onChange={(e) => setGoodwillNotes(e.target.value)}
                                placeholder={isRtl ? 'اشرح للإدارة سبب التوصية بمنح هذا الرصيد التعويضي...' : 'Explain why this goodwill credit is recommended for the admin...'}
                                className="rounded-xl text-xs"
                            />
                        </div>

                        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-700 dark:text-amber-300 flex items-start gap-2 text-start">
                            <Info className="size-4 shrink-0 mt-0.5 text-amber-500" />
                            <span>
                                {isRtl
                                    ? 'سيتم تسجيل ملاحظة داخلية في هذه المحادثة وإرسال إشعار للوحة الإدارة مع سجل المحادثة كاملاً.'
                                    : 'An internal note will be posted in this chat and an alert will be sent to the administrator panel with the full conversation history.'}
                            </span>
                        </div>

                        {((page.props as any).errors && Object.keys((page.props as any).errors).length > 0) && (
                            <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-[11px] text-red-600">
                                {Object.values((page.props as any).errors).join(' • ')}
                            </div>
                        )}
                        <DialogFooter className="gap-2 sm:gap-0">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsGoodwillModalOpen(false)}
                                className="rounded-xl text-xs font-bold cursor-pointer"
                            >
                                {isRtl ? 'إلغاء' : 'Cancel'}
                            </Button>
                            <Button
                                type="submit"
                                disabled={isSubmittingGoodwill || !goodwillAmount || Number(goodwillAmount) <= 0}
                                className="rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 cursor-pointer"
                            >
                                {isSubmittingGoodwill ? (
                                    <Loader2 className="size-3.5 animate-spin" />
                                ) : (
                                    <Wallet className="size-3.5" />
                                )}
                                <span>{isRtl ? 'إرسال لموافقة الإدارة' : 'Submit for Admin Approval'}</span>
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </PanelLayout>
    );
}
