import React, { useState, useEffect, useRef } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import StorefrontLayout from '@/layouts/storefront-layout';
import { useLocale } from '@/hooks/use-locale';
import { translateStatus } from '@/lib/labels';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Headphones,
    MessageSquare,
    Clock,
    CheckCircle2,
    Send,
    HelpCircle,
    ChevronDown,
    ChevronUp,
    Package,
    ShieldCheck,
    AlertCircle,
    PlusCircle,
    FileText,
    ExternalLink,
    Sparkles,
    User as UserIcon,
    ArrowRight,
    ArrowLeft,
    Check,
    Paperclip,
    Loader2,
    Star,
} from 'lucide-react';
import { useRealtimeChat, RealtimeChatMessage } from '@/hooks/use-realtime-chat';
import { ChatAttachmentRenderer, ChatAttachmentInput } from '@/components/chat-attachment-renderer';
import { toast } from 'sonner';

interface SupportMessageItem {
    id: number;
    sender_id?: number | null;
    sender_type: 'user' | 'customer_service' | 'system';
    message: string;
    is_internal_note: boolean;
    attachments?: Array<{ name: string; url: string; size?: number; mime?: string; is_image?: boolean }> | null;
    created_at: string;
    isOptimistic?: boolean;
    hasFailed?: boolean;
}

interface SupportChatItem {
    id: number;
    subject: string;
    category: 'general' | 'order_inquiry' | 'refund_return' | 'payment' | 'shipping' | 'technical';
    status: 'open' | 'in_progress' | 'resolved' | 'closed';
    priority: 'low' | 'medium' | 'high' | 'urgent';
    rating?: number | null;
    feedback?: string | null;
    rated_at?: string | null;
    last_message_at?: string;
    created_at: string;
    assigned_agent?: { id: number; name: string } | null;
    order?: { id: number; order_number: string; status: string; total: string | number } | null;
    messages: SupportMessageItem[];
}

interface RecentOrderItem {
    id: number;
    order_number: string;
    status: string;
    total: string | number;
    created_at: string;
}

interface HelpCenterPageProps {
    pastChats: SupportChatItem[];
    recentOrders: RecentOrderItem[];
    selectedChatId?: number | null;
}

export default function HelpCenterPage({
    pastChats = [],
    recentOrders = [],
    selectedChatId = null,
}: HelpCenterPageProps) {
    const { t, isRtl } = useLocale();
    const page = usePage();
    const auth = (page.props as any).auth?.user as { id: number; name: string; email: string } | null;

    const [activeTab, setActiveTab] = useState<'chat' | 'history' | 'faqs'>(
        selectedChatId || pastChats.length > 0 ? 'history' : 'chat'
    );
    const [selectedChat, setSelectedChat] = useState<SupportChatItem | null>(
        selectedChatId
            ? pastChats.find((c) => c.id === selectedChatId) || (pastChats[0] ?? null)
            : pastChats[0] ?? null
    );

    // Form state for new inquiry
    const [formData, setFormData] = useState({
        subject: '',
        category: 'general',
        priority: 'medium',
        order_id: '',
        message: '',
        guest_name: '',
        guest_email: '',
    });
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [newChatFiles, setNewChatFiles] = useState<File[]>([]);
    const newChatFileInputRef = useRef<HTMLInputElement>(null);

    // Reply state in active chat
    const [replyMessage, setReplyMessage] = useState('');
    const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const chatScrollContainerRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = (smooth = true) => {
        if (chatScrollContainerRef.current) {
            chatScrollContainerRef.current.scrollTo({
                top: chatScrollContainerRef.current.scrollHeight,
                behavior: smooth ? 'smooth' : 'auto',
            });
        }
    };

    // Realtime chat hook for active inquiry
    const {
        messages: liveMessages,
        isSending: isRealtimeSending,
        sendMessage: sendRealtimeMessage,
    } = useRealtimeChat({
        chatId: selectedChat?.id,
        initialMessages: (selectedChat?.messages || []) as any,
        currentUserId: auth?.id,
        currentSenderType: 'user',
        onNewMessage: () => {
            setTimeout(() => {
                scrollToBottom(true);
            }, 60);
        },
    });

    // FAQ open states
    const [openFaq, setOpenFaq] = useState<number | null>(0);

    // Scroll chat to bottom when active chat changes
    useEffect(() => {
        if (selectedChatId && pastChats.length > 0) {
            const found = pastChats.find((c) => c.id === selectedChatId);
            if (found) {
                setSelectedChat(found);
                setActiveTab('history');
            }
        }
    }, [selectedChatId, pastChats]);

    useEffect(() => {
        scrollToBottom(false);
    }, [liveMessages, selectedChat?.id]);

    const handleCreateChat = (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        const fd = new FormData();
        Object.entries(formData).forEach(([k, v]) => {
            if (v) fd.append(k, v);
        });
        newChatFiles.forEach((f) => fd.append('files[]', f));

        router.post('/help/chats', fd, {
            onFinish: () => setIsSubmitting(false),
            onSuccess: () => {
                setFormData({
                    subject: '',
                    category: 'general',
                    priority: 'medium',
                    order_id: '',
                    message: '',
                    guest_name: '',
                    guest_email: '',
                });
                setNewChatFiles([]);
                setActiveTab('history');
            },
        });
    };

    const handleSendReply = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedChat) return;
        if (!replyMessage.trim() && attachedFiles.length === 0) return;

        const text = replyMessage;
        const files = [...attachedFiles];

        setReplyMessage('');
        setAttachedFiles([]);

        const success = await sendRealtimeMessage({
            message: text,
            files: files,
        });

        if (!success) {
            // Restore draft on delivery error
            setReplyMessage(text);
            setAttachedFiles(files);
        } else {
            setTimeout(() => {
                scrollToBottom(true);
            }, 60);
        }
    };

    const [csatRating, setCsatRating] = useState<number>(0);
    const [csatHover, setCsatHover] = useState<number>(0);
    const [csatFeedback, setCsatFeedback] = useState<string>('');
    const [isSubmittingRating, setIsSubmittingRating] = useState<boolean>(false);

    useEffect(() => {
        if (selectedChat?.rating) {
            setCsatRating(selectedChat.rating);
            setCsatFeedback(selectedChat.feedback || '');
        } else {
            setCsatRating(0);
            setCsatFeedback('');
        }
    }, [selectedChat?.id, selectedChat?.rating]);

    const handleSubmitRating = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedChat || csatRating < 1 || csatRating > 5) return;

        setIsSubmittingRating(true);
        router.post(
            `/help/chats/${selectedChat.id}/rate`,
            {
                rating: csatRating,
                feedback: csatFeedback,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(t('help.rating_submitted', 'Thank you for rating your customer service experience!'));
                    if (selectedChat) {
                        setSelectedChat({
                            ...selectedChat,
                            rating: csatRating,
                            feedback: csatFeedback,
                        });
                    }
                },
                onFinish: () => {
                    setIsSubmittingRating(false);
                },
            }
        );
    };

    const handleResolve = () => {
        if (!selectedChat) return;
        router.patch(`/help/chats/${selectedChat.id}/resolve`, {}, {
            preserveScroll: true,
        });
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

    const getCategoryName = (cat: string) => {
        switch (cat) {
            case 'order_inquiry':
                return t('help.cat_order');
            case 'refund_return':
                return t('help.cat_refund');
            case 'payment':
                return t('help.cat_payment');
            case 'shipping':
                return t('help.cat_shipping');
            case 'technical':
                return t('help.cat_technical');
            default:
                return t('help.cat_general');
        }
    };

    const faqs = [
        {
            q: t('help.faq_1_q'),
            a: t('help.faq_1_a'),
        },
        {
            q: t('help.faq_2_q'),
            a: t('help.faq_2_a'),
        },
        {
            q: t('help.faq_3_q'),
            a: t('help.faq_3_a'),
        },
        {
            q: isRtl ? 'كيف تعمل حماية الضمان (إسكرو) للمتاجر؟' : 'How does merchant escrow protection work?',
            a: isRtl
                ? 'عند تقديم طلب، يتم الاحتفاظ بدفعتك بأمان في حساب الضمان بواسطة MV-Store. لا يستلم التاجر أرباحه إلا بعد شحن المنتجات وتأكيد استلامك لها بنجاح.'
                : 'When you place an order, your payment is held securely in escrow by MV-Store. The merchant only receives payout after items are dispatched and confirmed received.',
        },
    ];

    return (
        <StorefrontLayout>
            <Head title={t('help.title')} />

            <div className="bg-muted/15 border-b border-border/60 py-10 sm:py-14">
                <div className="max-w-6xl mx-auto px-4 sm:px-6">
                    <div className="max-w-3xl">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold mb-3">
                            <Headphones className="size-3.5" />
                            <span>{t('help.live_support')}</span>
                        </div>
                        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
                            {t('help.title')}
                        </h1>
                        <p className="mt-2 text-sm sm:text-base text-muted-foreground leading-relaxed">
                            {t('help.subtitle')}
                        </p>

                        {/* Top quick navigation tabs */}
                        <div className="flex flex-wrap items-center gap-2 mt-6">
                            <button
                                type="button"
                                onClick={() => setActiveTab('history')}
                                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                                    activeTab === 'history'
                                        ? 'bg-primary text-primary-foreground shadow-sm'
                                        : 'bg-card border border-border/80 text-foreground hover:bg-muted/60'
                                }`}
                            >
                                <MessageSquare className="size-3.5" />
                                <span>{t('help.my_chats')}</span>
                                {pastChats.length > 0 && (
                                    <span className="ms-1 px-1.5 py-0.2 rounded-full text-[10px] font-black bg-background/20 text-current">
                                        {pastChats.length}
                                    </span>
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={() => setActiveTab('chat')}
                                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                                    activeTab === 'chat'
                                        ? 'bg-primary text-primary-foreground shadow-sm'
                                        : 'bg-card border border-border/80 text-foreground hover:bg-muted/60'
                                }`}
                            >
                                <PlusCircle className="size-3.5" />
                                <span>{t('help.start_chat')}</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setActiveTab('faqs')}
                                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                                    activeTab === 'faqs'
                                        ? 'bg-primary text-primary-foreground shadow-sm'
                                        : 'bg-card border border-border/80 text-foreground hover:bg-muted/60'
                                }`}
                            >
                                <HelpCircle className="size-3.5" />
                                <span>{t('help.faq_title')}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
                {/* 1. PAST CHATS & INTERACTIVE CONVERSATION THREAD */}
                {activeTab === 'history' && (
                    <div>
                        {pastChats.length === 0 ? (
                            <div className="text-center py-16 bg-card border border-border/70 rounded-3xl p-8 max-w-xl mx-auto shadow-xs">
                                <div className="size-16 rounded-3xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-4">
                                    <MessageSquare className="size-8" />
                                </div>
                                <h3 className="text-lg font-bold text-foreground mb-1">
                                    {t('help.no_chats')}
                                </h3>
                                <p className="text-xs text-muted-foreground leading-relaxed max-w-md mx-auto mb-6">
                                    {t('help.no_chats_desc')}
                                </p>
                                <Button
                                    onClick={() => setActiveTab('chat')}
                                    className="rounded-xl font-bold gap-2 text-xs"
                                >
                                    <PlusCircle className="size-4" />
                                    <span>{t('help.start_chat')}</span>
                                </Button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                                {/* Left List of Tickets */}
                                <div className="lg:col-span-5 space-y-3">
                                    <div className="flex items-center justify-between mb-2">
                                        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                            {t('help.my_chats')} ({pastChats.length})
                                        </h3>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setActiveTab('chat')}
                                            className="h-7 text-[11px] font-bold rounded-lg gap-1.5"
                                        >
                                            <PlusCircle className="size-3" />
                                            <span>{t('help.start_chat')}</span>
                                        </Button>
                                    </div>

                                    <div className="space-y-2.5 max-h-[600px] overflow-y-auto pe-1">
                                        {pastChats.map((chat) => {
                                            const isSelected = selectedChat?.id === chat.id;
                                            return (
                                                <button
                                                    key={chat.id}
                                                    type="button"
                                                    onClick={() => setSelectedChat(chat)}
                                                    className={`w-full text-start p-4 rounded-2xl border transition-all cursor-pointer ${
                                                        isSelected
                                                            ? 'bg-card border-primary ring-2 ring-primary/20 shadow-xs'
                                                            : 'bg-card/70 border-border/80 hover:bg-card hover:border-border'
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between gap-2 mb-1.5">
                                                        <span className="text-[11px] font-semibold text-primary">
                                                            {getCategoryName(chat.category)}
                                                        </span>
                                                        {getStatusBadge(chat.status)}
                                                    </div>
                                                    <h4 className="font-bold text-sm text-foreground line-clamp-1">
                                                        {chat.subject}
                                                    </h4>
                                                    <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                                                        {chat.messages?.[chat.messages.length - 1]?.message ||
                                                            chat.messages?.[0]?.message}
                                                    </p>

                                                    <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-border/60 text-[11px] text-muted-foreground">
                                                        <div className="flex items-center gap-1.5">
                                                            {chat.order ? (
                                                                <span className="font-mono text-primary font-bold">
                                                                    {chat.order.order_number}
                                                                </span>
                                                            ) : (
                                                                <span>{isRtl ? `تذكرة #${chat.id}` : `Ticket #${chat.id}`}</span>
                                                            )}
                                                        </div>
                                                        <span>
                                                            {new Date(chat.last_message_at || chat.created_at).toLocaleDateString(isRtl ? 'ar-EG' : 'en-US', {
                                                                month: 'short',
                                                                day: 'numeric',
                                                                hour: '2-digit',
                                                                minute: '2-digit',
                                                            })}
                                                        </span>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Right Conversation Pane */}
                                <div className="lg:col-span-7 bg-card border border-border/80 rounded-3xl shadow-xs overflow-hidden flex flex-col h-[70dvh] min-h-[420px] lg:h-[650px]">
                                    {selectedChat ? (
                                        <>
                                            {/* Chat Header */}
                                            <div className="p-4 sm:p-5 border-b border-border/70 bg-muted/20 flex flex-wrap items-center justify-between gap-3">
                                                <div>
                                                    <div className="flex items-center gap-2 mb-1">
                                                        {getStatusBadge(selectedChat.status)}
                                                        <span className="text-xs font-semibold text-muted-foreground">
                                                            #{selectedChat.id} • {getCategoryName(selectedChat.category)}
                                                        </span>
                                                    </div>
                                                    <h3 className="font-extrabold text-base text-foreground">
                                                        {selectedChat.subject}
                                                    </h3>
                                                    {selectedChat.order && (
                                                        <div className="flex items-center gap-2 mt-1 text-xs">
                                                            <Package className="size-3.5 text-primary" />
                                                            <span className="text-muted-foreground">{isRtl ? 'الطلب المرتبط:' : 'Linked Order:'}</span>
                                                            <Link
                                                                href={`/orders/${selectedChat.order.order_number}`}
                                                                className="font-bold text-primary hover:underline font-mono inline-flex items-center gap-1"
                                                            >
                                                                <span>{selectedChat.order.order_number}</span>
                                                                <ExternalLink className="size-3" />
                                                            </Link>
                                                        </div>
                                                    )}
                                                </div>

                                                {selectedChat.status !== 'resolved' && selectedChat.status !== 'closed' && (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={handleResolve}
                                                        className="text-xs rounded-xl font-bold border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                                                    >
                                                        <CheckCircle2 className="size-3.5 me-1.5" />
                                                        <span>{t('help.resolve_ticket')}</span>
                                                    </Button>
                                                )}
                                            </div>

                                            {/* Messages Scroll Area */}
                                            <div ref={chatScrollContainerRef} className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4">
                                                {liveMessages.map((msg) => {
                                                    const isCustomer = msg.sender_type === 'user';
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

                                                    return (
                                                        <div
                                                            key={msg.id}
                                                            className={`flex flex-col ${
                                                                isCustomer
                                                                    ? isRtl ? 'items-start' : 'items-end'
                                                                    : isRtl ? 'items-end' : 'items-start'
                                                            }`}
                                                        >
                                                            <div className="flex items-center gap-1.5 mb-1 px-1">
                                                                <span className="text-[11px] font-bold text-muted-foreground">
                                                                    {isCustomer
                                                                        ? auth?.name || (isRtl ? 'أنت' : 'You')
                                                                        : `${selectedChat.assigned_agent?.name || (isRtl ? 'موظف خدمة العملاء' : 'Customer Service Agent')}`}
                                                                </span>
                                                                <span className="text-[10px] text-muted-foreground/70">
                                                                    {new Date(msg.created_at).toLocaleTimeString(isRtl ? 'ar-EG' : 'en-US', {
                                                                        hour: '2-digit',
                                                                        minute: '2-digit',
                                                                    })}
                                                                </span>
                                                                {msg.isOptimistic && (
                                                                    <span className="text-[10px] text-muted-foreground italic flex items-center gap-0.5">
                                                                        <Loader2 className="size-2.5 animate-spin" /> {isRtl ? 'جاري الإرسال...' : 'Sending...'}
                                                                    </span>
                                                                )}
                                                            </div>

                                                            <div
                                                                className={`max-w-[85%] rounded-2xl p-3.5 text-xs sm:text-sm leading-relaxed shadow-2xs ${
                                                                    isCustomer
                                                                        ? 'bg-primary text-primary-foreground font-medium rounded-tr-none'
                                                                        : 'bg-muted/70 text-foreground border border-border/80 rounded-tl-none'
                                                                }`}
                                                            >
                                                                {msg.message && <p className="whitespace-pre-line">{msg.message}</p>}
                                                                {msg.attachments && msg.attachments.length > 0 && (
                                                                    <div className={msg.message ? 'mt-2' : ''}>
                                                                        <ChatAttachmentRenderer
                                                                            attachments={msg.attachments}
                                                                            isOwnMessage={isCustomer}
                                                                        />
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>

                                            {/* Chat Footer Reply Form */}
                                            <div className="p-3 sm:p-4 border-t border-border/70 bg-card">
                                                {(selectedChat.status === 'resolved' || selectedChat.status === 'closed') && (
                                                    <>
                                                        {selectedChat.rating ? (
                                                            <div className="mb-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-center space-y-1.5">
                                                                <div className="flex items-center justify-center gap-1">
                                                                    {[1, 2, 3, 4, 5].map((s) => (
                                                                        <Star
                                                                            key={s}
                                                                            className={`size-5 ${
                                                                                s <= (selectedChat.rating || 0)
                                                                                    ? 'fill-amber-400 text-amber-500'
                                                                                    : 'text-muted-foreground/30'
                                                                            }`}
                                                                        />
                                                                    ))}
                                                                </div>
                                                                <p className="text-xs font-bold text-amber-800 dark:text-amber-300">
                                                                    {isRtl
                                                                        ? `قمت بتقييم هذه التجربة بـ ${selectedChat.rating}/5 نجوم. شكراً لك!`
                                                                        : `You rated this support experience ${selectedChat.rating}/5 stars. Thank you!`}
                                                                </p>
                                                                {selectedChat.feedback && (
                                                                    <p className="text-xs text-muted-foreground italic">
                                                                        "{selectedChat.feedback}"
                                                                    </p>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <div className="mb-3 p-4 rounded-2xl bg-muted/40 border border-border/80 shadow-xs space-y-3">
                                                                <div className="text-center space-y-1">
                                                                    <h4 className="text-xs font-black uppercase tracking-wider text-foreground">
                                                                        {isRtl ? 'كيف كانت تجربتك مع الدعم الفني؟' : 'How was your support experience?'}
                                                                    </h4>
                                                                    <p className="text-[11px] text-muted-foreground">
                                                                        {isRtl
                                                                            ? 'يرجى تقييم مستوى الخدمة المقدمة في هذه التذكرة لمساعدتنا على تحسين جودة الدعم.'
                                                                            : 'Please rate the service received on this ticket to help us improve.'}
                                                                    </p>
                                                                </div>

                                                                <div className="flex items-center justify-center gap-2 py-1">
                                                                    {[1, 2, 3, 4, 5].map((s) => (
                                                                        <button
                                                                            key={s}
                                                                            type="button"
                                                                            onClick={() => setCsatRating(s)}
                                                                            onMouseEnter={() => setCsatHover(s)}
                                                                            onMouseLeave={() => setCsatHover(0)}
                                                                            className="p-1.5 rounded-xl hover:scale-115 transition-transform cursor-pointer"
                                                                            title={`${s} Star${s > 1 ? 's' : ''}`}
                                                                        >
                                                                            <Star
                                                                                className={`size-6 ${
                                                                                    s <= (csatHover || csatRating)
                                                                                        ? 'fill-amber-400 text-amber-500'
                                                                                        : 'text-muted-foreground/40'
                                                                                }`}
                                                                            />
                                                                        </button>
                                                                    ))}
                                                                </div>

                                                                {csatRating > 0 && (
                                                                    <form onSubmit={handleSubmitRating} className="space-y-2.5 pt-1 max-w-md mx-auto">
                                                                        <Input
                                                                            value={csatFeedback}
                                                                            onChange={(e) => setCsatFeedback(e.target.value)}
                                                                            placeholder={isRtl ? 'ملاحظات اختيارية: أخبرنا بما أعجبك أو كيف يمكننا تحسين الخدمة...' : 'Optional feedback: tell us what you liked or how we can improve...'}
                                                                            className="h-9 rounded-xl text-xs bg-card"
                                                                            maxLength={500}
                                                                        />
                                                                        <div className="flex justify-center">
                                                                            <Button
                                                                                type="submit"
                                                                                disabled={isSubmittingRating}
                                                                                size="sm"
                                                                                className="rounded-xl text-xs font-bold px-4 gap-1.5"
                                                                            >
                                                                                {isSubmittingRating ? (
                                                                                    <Loader2 className="size-3.5 animate-spin" />
                                                                                ) : (
                                                                                    <Check className="size-3.5" />
                                                                                )}
                                                                                <span>{isRtl ? `إرسال التقييم (${csatRating}/5 نجوم)` : `Submit Rating (${csatRating}/5 Stars)`}</span>
                                                                            </Button>
                                                                        </div>
                                                                    </form>
                                                                )}
                                                            </div>
                                                        )}

                                                        <div className="mb-2 p-2.5 rounded-xl bg-muted/60 border border-border/60 text-xs text-muted-foreground text-center">
                                                            {t('help.resolved_notice')}
                                                        </div>
                                                    </>
                                                )}

                                                <form onSubmit={handleSendReply} className="space-y-2">
                                                    <ChatAttachmentInput
                                                        files={attachedFiles}
                                                        onFilesChanged={setAttachedFiles}
                                                        disabled={isRealtimeSending}
                                                    />

                                                    <div className="flex items-center gap-2">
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
                                                            className="h-11 w-11 rounded-xl shrink-0"
                                                            title={isRtl ? 'إرفاق ملفات أو وسائط' : 'Attach files or media'}
                                                        >
                                                            <Paperclip className="size-4 text-muted-foreground" />
                                                        </Button>

                                                        <Input
                                                            value={replyMessage}
                                                            onChange={(e) => setReplyMessage(e.target.value)}
                                                            placeholder={t('help.type_message')}
                                                            className="h-11 rounded-xl text-xs bg-muted/30 focus-visible:ring-primary flex-1"
                                                            disabled={isRealtimeSending}
                                                        />

                                                        <Button
                                                            type="submit"
                                                            disabled={isRealtimeSending || (!replyMessage.trim() && attachedFiles.length === 0)}
                                                            className="h-11 px-5 rounded-xl font-bold gap-2 text-xs shrink-0"
                                                        >
                                                            {isRealtimeSending ? (
                                                                <Loader2 className="size-3.5 animate-spin" />
                                                            ) : (
                                                                <Send className="size-3.5" />
                                                            )}
                                                            <span>{t('help.send')}</span>
                                                        </Button>
                                                    </div>
                                                </form>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
                                            <MessageSquare className="size-10 mb-2 opacity-50" />
                                            <p className="text-sm font-semibold">{isRtl ? 'اختر محادثة أو استفساراً لعرض الرسائل' : 'Select an inquiry to view messages'}</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* 2. START A NEW CHAT CONVERSATION */}
                {activeTab === 'chat' && (
                    <div className="max-w-2xl mx-auto bg-card border border-border/80 rounded-3xl p-6 sm:p-8 shadow-xs">
                        <div className="mb-6">
                            <h2 className="text-xl font-bold text-foreground">
                                {t('help.new_chat_title')}
                            </h2>
                            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                                {t('help.new_chat_desc')}
                            </p>
                        </div>

                        {!auth && (
                            <div className="mb-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-3">
                                <AlertCircle className="size-5 text-amber-600 shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-xs font-semibold text-foreground">
                                        {t('help.login_prompt')}
                                    </p>
                                    <Link
                                        href="/login"
                                        className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline mt-1"
                                    >
                                        <span>{t('nav.signin')}</span>
                                        {isRtl ? <ArrowLeft className="size-3" /> : <ArrowRight className="size-3" />}
                                    </Link>
                                </div>
                            </div>
                        )}

                        <form onSubmit={handleCreateChat} className="space-y-4">
                            {/* Guest info if not logged in */}
                            {!auth && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <Label className="text-xs font-bold">{t('help.guest_name')}</Label>
                                        <Input
                                            required
                                            value={formData.guest_name}
                                            onChange={(e) => setFormData({ ...formData, guest_name: e.target.value })}
                                            placeholder={isRtl ? 'الاسم الكامل' : 'John Doe'}
                                            className="h-10 rounded-xl text-xs"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs font-bold">{t('help.guest_email')}</Label>
                                        <Input
                                            required
                                            type="email"
                                            value={formData.guest_email}
                                            onChange={(e) => setFormData({ ...formData, guest_email: e.target.value })}
                                            placeholder="john@example.com"
                                            className="h-10 rounded-xl text-xs"
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Subject */}
                            <div className="space-y-1.5">
                                <Label className="text-xs font-bold">{t('help.subject')}</Label>
                                <Input
                                    required
                                    value={formData.subject}
                                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                                    placeholder={t('help.subject_placeholder')}
                                    className="h-10 rounded-xl text-xs"
                                />
                            </div>

                            {/* Category & Urgency */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-bold">{t('help.category')}</Label>
                                    <select
                                        value={formData.category}
                                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                        className="w-full h-10 px-3 rounded-xl border border-input bg-card text-foreground text-xs focus:ring-2 focus:ring-primary focus:outline-hidden"
                                    >
                                        <option value="general">{t('help.cat_general')}</option>
                                        <option value="order_inquiry">{t('help.cat_order')}</option>
                                        <option value="refund_return">{t('help.cat_refund')}</option>
                                        <option value="shipping">{t('help.cat_shipping')}</option>
                                        <option value="payment">{t('help.cat_payment')}</option>
                                        <option value="technical">{t('help.cat_technical')}</option>
                                    </select>
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-bold">{t('help.priority')}</Label>
                                    <select
                                        value={formData.priority}
                                        onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                                        className="w-full h-10 px-3 rounded-xl border border-input bg-card text-foreground text-xs focus:ring-2 focus:ring-primary focus:outline-hidden"
                                    >
                                        <option value="low">{t('help.priority_low')}</option>
                                        <option value="medium">{t('help.priority_medium')}</option>
                                        <option value="high">{t('help.priority_high')}</option>
                                        <option value="urgent">{t('help.priority_urgent')}</option>
                                    </select>
                                </div>
                            </div>

                            {/* Optional Linked Order for authenticated users */}
                            {auth && recentOrders.length > 0 && (
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-bold">{t('help.link_order')}</Label>
                                    <select
                                        value={formData.order_id}
                                        onChange={(e) => setFormData({ ...formData, order_id: e.target.value })}
                                        className="w-full h-10 px-3 rounded-xl border border-input bg-card text-foreground text-xs font-mono focus:ring-2 focus:ring-primary focus:outline-hidden"
                                    >
                                        <option value="">{t('help.no_order')}</option>
                                        {recentOrders.map((ord) => (
                                            <option key={ord.id} value={ord.id}>
                                                {ord.order_number} — ${Number(ord.total).toFixed(2)} ({translateStatus(ord.status, isRtl)})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {/* Initial Message */}
                            <div className="space-y-1.5">
                                <Label className="text-xs font-bold">{t('help.initial_message')}</Label>
                                <textarea
                                    required
                                    rows={5}
                                    value={formData.message}
                                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                                    placeholder={t('help.initial_message_placeholder')}
                                    className="w-full p-3.5 rounded-2xl border border-input bg-card text-foreground text-xs focus:ring-2 focus:ring-primary focus:outline-hidden resize-none leading-relaxed"
                                />
                            </div>

                            {/* Optional File Attachments */}
                            <div className="space-y-1.5">
                                <Label className="text-xs font-bold flex items-center justify-between">
                                    <span>{isRtl ? 'المرفقات والوسائط (اختياري)' : 'Attachments & Media (Optional)'}</span>
                                    <span className="text-[11px] font-normal text-muted-foreground">
                                        {isRtl ? 'حتى 10 ملفات، بحد أقصى 15 ميجابايت لكل ملف' : 'Up to 10 files, 15MB each'}
                                    </span>
                                </Label>

                                <ChatAttachmentInput
                                    files={newChatFiles}
                                    onFilesChanged={setNewChatFiles}
                                    disabled={isSubmitting}
                                />

                                <input
                                    type="file"
                                    ref={newChatFileInputRef}
                                    onChange={(e) => {
                                        if (e.target.files) {
                                            const arr = Array.from(e.target.files);
                                            setNewChatFiles((prev) => [...prev, ...arr]);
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
                                    onClick={() => newChatFileInputRef.current?.click()}
                                    disabled={isSubmitting}
                                    className="w-full h-10 rounded-xl border-dashed border-border/80 text-xs font-semibold gap-2 hover:bg-muted/50 cursor-pointer"
                                >
                                    <Paperclip className="size-4 text-muted-foreground" />
                                    <span>{isRtl ? 'إرفاق لقطات شاشة أو صور أو مستندات' : 'Attach Screenshots, Images, or Documents'}</span>
                                </Button>
                            </div>

                            <Button
                                type="submit"
                                disabled={isSubmitting}
                                className="w-full h-11 rounded-xl font-bold gap-2 text-xs mt-2 cursor-pointer"
                            >
                                <Send className="size-4" />
                                <span>{isSubmitting ? (isRtl ? 'جاري بدء المحادثة...' : 'Starting Conversation...') : t('help.submit_chat')}</span>
                            </Button>
                        </form>
                    </div>
                )}

                {/* 3. FREQUENTLY ASKED QUESTIONS */}
                {activeTab === 'faqs' && (
                    <div className="max-w-3xl mx-auto space-y-4">
                        <div className="text-center mb-8">
                            <h2 className="text-2xl font-bold text-foreground">{t('help.faq_title')}</h2>
                            <p className="text-xs text-muted-foreground mt-1">
                                {isRtl
                                    ? 'إجابات سريعة ومباشرة على أكثر الأسئلة شيوعاً قبل التواصل مع فريق الدعم.'
                                    : 'Quick answers to the most common questions before contacting support.'}
                            </p>
                        </div>

                        {faqs.map((faq, index) => {
                            const isOpen = openFaq === index;
                            return (
                                <div
                                    key={index}
                                    className="bg-card border border-border/80 rounded-2xl overflow-hidden shadow-2xs transition-all"
                                >
                                    <button
                                        type="button"
                                        onClick={() => setOpenFaq(isOpen ? null : index)}
                                        className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-start font-bold text-sm text-foreground hover:bg-muted/40 cursor-pointer"
                                    >
                                        <span>{faq.q}</span>
                                        {isOpen ? (
                                            <ChevronUp className="size-4 text-muted-foreground shrink-0" />
                                        ) : (
                                            <ChevronDown className="size-4 text-muted-foreground shrink-0" />
                                        )}
                                    </button>
                                    {isOpen && (
                                        <div className="px-5 pb-5 text-xs sm:text-sm text-muted-foreground leading-relaxed border-t border-border/40 pt-3">
                                            {faq.a}
                                        </div>
                                    )}
                                </div>
                            );
                        })}

                        <div className="mt-8 p-6 rounded-3xl bg-muted/40 border border-border/70 text-center">
                            <h3 className="font-bold text-sm text-foreground mb-1">
                                {isRtl ? 'ما زلت بحاجة إلى مساعدة في أمر آخر؟' : 'Still need help with something else?'}
                            </h3>
                            <p className="text-xs text-muted-foreground mb-4">
                                {isRtl
                                    ? 'فريق الدعم المباشر متواجد على مدار الساعة للرد على كافة استفساراتك ومساعدتك.'
                                    : 'Our live agents are available 24/7 to answer your inquiries.'}
                            </p>
                            <Button
                                onClick={() => setActiveTab('chat')}
                                className="rounded-xl font-bold text-xs gap-2 cursor-pointer"
                            >
                                <Headphones className="size-4" />
                                <span>{t('help.start_chat')}</span>
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </StorefrontLayout>
    );
}
