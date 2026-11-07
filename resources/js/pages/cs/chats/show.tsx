import React, { useState, useRef, useEffect } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
} from 'lucide-react';

interface SupportMessageItem {
    id: number;
    sender_id?: number | null;
    sender_type: 'user' | 'customer_service' | 'system';
    message: string;
    is_internal_note: boolean;
    created_at: string;
    sender?: { id: number; name: string; role: string } | null;
}

interface SupportChatDetail {
    id: number;
    subject: string;
    category: string;
    status: 'open' | 'in_progress' | 'resolved' | 'closed';
    priority: 'low' | 'medium' | 'high' | 'urgent';
    guest_name?: string | null;
    guest_email?: string | null;
    last_message_at?: string;
    created_at: string;
    user?: { id: number; name: string; email: string; created_at: string } | null;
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
            product_name: string;
            price: string | number;
            quantity: number;
            product?: { id: number; name: any; slug: string } | null;
            vendor?: { id: number; name: string } | null;
        }[];
    } | null;
    messages: SupportMessageItem[];
}

interface CSChatShowProps {
    chat: SupportChatDetail;
}

export default function CSChatShow({ chat }: CSChatShowProps) {
    const { t, isRtl } = useLocale();
    const page = usePage();
    const authUser = (page.props as any).auth?.user as { id: number; name: string };

    const [replyText, setReplyText] = useState('');
    const [isInternalNote, setIsInternalNote] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chat.messages]);

    const cannedTemplates = [
        "Hello! I am reviewing your inquiry right now and will assist you immediately.",
        "I have checked your order status and contacted the vendor store for priority fulfillment.",
        "Your return/refund request has been verified and processed back to your original payment method.",
        "Thank you for contacting MV-Store customer service! Please feel free to reach out anytime.",
    ];

    const handleSendReply = (e: React.FormEvent) => {
        e.preventDefault();
        if (!replyText.trim()) return;

        setIsSubmitting(true);
        router.post(
            `/cs/chats/${chat.id}/reply`,
            {
                message: replyText,
                is_internal_note: isInternalNote,
            },
            {
                preserveScroll: true,
                onFinish: () => setIsSubmitting(false),
                onSuccess: () => {
                    setReplyText('');
                    setIsInternalNote(false);
                },
            }
        );
    };

    const handleStatusChange = (newStatus: string) => {
        router.patch(
            `/cs/chats/${chat.id}/status`,
            { status: newStatus },
            { preserveScroll: true }
        );
    };

    const handleAssignToMe = () => {
        router.patch(`/cs/chats/${chat.id}/assign`, {}, { preserveScroll: true });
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
            default:
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-muted text-muted-foreground border border-border">
                        <span>{t('help.priority_medium')}</span>
                    </span>
                );
        }
    };

    return (
        <PanelLayout variant="cs">
            <Head title={`Ticket #${chat.id} - ${chat.subject}`} />

            <div className="space-y-6">
                {/* Top Nav Back */}
                <div className="flex items-center justify-between gap-4">
                    <Button variant="ghost" size="sm" asChild className="rounded-xl text-xs gap-1.5 font-bold">
                        <Link href="/cs/dashboard">
                            {isRtl ? <ArrowRight className="size-3.5" /> : <ArrowLeft className="size-3.5" />}
                            <span>Back to Ticket Queue</span>
                        </Link>
                    </Button>

                    <div className="flex items-center gap-2">
                        {/* Status switcher */}
                        <div className="flex items-center gap-1.5 bg-card border border-border/80 rounded-xl p-1 shadow-2xs">
                            <span className="text-xs text-muted-foreground ps-2">Status:</span>
                            <select
                                value={chat.status}
                                onChange={(e) => handleStatusChange(e.target.value)}
                                className="h-8 px-2.5 rounded-lg border-0 bg-transparent text-xs font-bold text-foreground focus:ring-1 focus:ring-primary focus:outline-hidden"
                            >
                                <option value="open">Open / Waiting</option>
                                <option value="in_progress">In Progress</option>
                                <option value="resolved">Resolved</option>
                                <option value="closed">Closed</option>
                            </select>
                        </div>

                        {/* Assign to me button */}
                        {chat.assigned_agent?.id !== authUser.id && (
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={handleAssignToMe}
                                className="h-9 rounded-xl font-bold text-xs gap-1.5 border-dashed border-primary/50 text-primary hover:bg-primary/10"
                            >
                                <UserCheck className="size-3.5" />
                                <span>{t('cs.assign_to_me')}</span>
                            </Button>
                        )}
                    </div>
                </div>

                {/* Main Content Grid: Chat conversation + Customer/Order Sidebar */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left: Chat Area */}
                    <div className="lg:col-span-8 bg-card border border-border/80 rounded-3xl shadow-xs overflow-hidden flex flex-col h-[750px]">
                        {/* Header */}
                        <div className="p-4 sm:p-5 border-b border-border/70 bg-muted/20 flex flex-wrap items-center justify-between gap-3">
                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    {getStatusBadge(chat.status)}
                                    {getPriorityBadge(chat.priority)}
                                    <span className="text-xs font-semibold text-muted-foreground">
                                        Ticket #{chat.id} • {chat.category.replace('_', ' ')}
                                    </span>
                                </div>
                                <h2 className="text-lg font-extrabold text-foreground">
                                    {chat.subject}
                                </h2>
                            </div>

                            <div className="text-end">
                                <span className="text-[11px] text-muted-foreground block">Assigned Agent:</span>
                                <span className="text-xs font-bold text-foreground">
                                    {chat.assigned_agent?.name || 'Unassigned'}
                                </span>
                            </div>
                        </div>

                        {/* Messages Thread */}
                        <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4">
                            {chat.messages.map((msg) => {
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
                                            className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 my-2 max-w-[90%] mx-auto shadow-2xs"
                                        >
                                            <div className="flex items-center justify-between gap-2 mb-1 text-[11px] text-amber-700 dark:text-amber-400 font-bold">
                                                <div className="flex items-center gap-1.5">
                                                    <Lock className="size-3" />
                                                    <span>INTERNAL NOTE (CS Team Eyes Only)</span>
                                                    <span>• {msg.sender?.name || 'Agent'}</span>
                                                </div>
                                                <span className="text-[10px] font-normal text-muted-foreground">
                                                    {new Date(msg.created_at).toLocaleTimeString([], {
                                                        hour: '2-digit',
                                                        minute: '2-digit',
                                                    })}
                                                </span>
                                            </div>
                                            <p className="text-xs text-foreground leading-relaxed whitespace-pre-line">
                                                {msg.message}
                                            </p>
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
                                                    ? chat.user?.name || chat.guest_name || 'Customer'
                                                    : `${msg.sender?.name || 'Support Agent'} (CS)`}
                                            </span>
                                            <span className="text-[10px] text-muted-foreground/70">
                                                {new Date(msg.created_at).toLocaleTimeString([], {
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                })}
                                            </span>
                                        </div>

                                        <div
                                            className={`max-w-[85%] rounded-2xl p-3.5 text-xs sm:text-sm leading-relaxed shadow-2xs ${
                                                isCustomer
                                                    ? 'bg-muted/70 text-foreground border border-border/80 rounded-tl-none'
                                                    : 'bg-primary text-primary-foreground font-medium rounded-tr-none'
                                            }`}
                                        >
                                            <p className="whitespace-pre-line">{msg.message}</p>
                                        </div>
                                    </div>
                                );
                            })}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Canned Quick Responses Chips */}
                        <div className="px-4 py-2 border-t border-border/60 bg-muted/20 flex items-center gap-2 overflow-x-auto text-xs">
                            <span className="font-bold text-[11px] text-muted-foreground shrink-0 flex items-center gap-1">
                                <Sparkles className="size-3 text-amber-500" />
                                <span>Templates:</span>
                            </span>
                            {cannedTemplates.map((tmpl, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setReplyText(tmpl)}
                                    className="px-2.5 py-1 rounded-lg bg-card border border-border/70 hover:border-primary/50 text-[11px] text-muted-foreground hover:text-foreground whitespace-nowrap transition-colors cursor-pointer"
                                >
                                    {tmpl.slice(0, 32)}...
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
                                        Hidden from customer
                                    </span>
                                )}
                            </div>

                            <div className="flex items-end gap-2">
                                <textarea
                                    required
                                    rows={3}
                                    value={replyText}
                                    onChange={(e) => setReplyText(e.target.value)}
                                    placeholder={
                                        isInternalNote
                                            ? 'Write private note for customer service agents...'
                                            : 'Write your reply to the customer...'
                                    }
                                    className={`flex-1 p-3 rounded-2xl text-xs border resize-none focus:outline-hidden focus:ring-2 ${
                                        isInternalNote
                                            ? 'bg-amber-500/5 border-amber-500/30 focus:ring-amber-500'
                                            : 'bg-muted/20 border-input focus:ring-primary'
                                    }`}
                                />
                                <Button
                                    type="submit"
                                    disabled={isSubmitting || !replyText.trim()}
                                    className={`h-11 px-5 rounded-2xl font-bold gap-2 text-xs shrink-0 ${
                                        isInternalNote ? 'bg-amber-600 hover:bg-amber-700 text-white' : ''
                                    }`}
                                >
                                    <Send className="size-3.5" />
                                    <span>{isInternalNote ? 'Add Note' : t('cs.send_reply')}</span>
                                </Button>
                            </div>
                        </form>
                    </div>

                    {/* Right: Customer & Linked Order Context Sidebar */}
                    <div className="lg:col-span-4 space-y-6">
                        {/* 1. Customer Information Card */}
                        <div className="bg-card border border-border/80 rounded-3xl p-5 shadow-xs space-y-4">
                            <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                                <UserCheck className="size-4 text-primary" />
                                <span>{t('cs.customer_details')}</span>
                            </h3>

                            <div className="space-y-2 text-xs">
                                <div>
                                    <span className="text-muted-foreground block text-[11px]">Name:</span>
                                    <span className="font-bold text-foreground text-sm">
                                        {chat.user?.name || chat.guest_name || 'Guest User'}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-muted-foreground block text-[11px]">Email:</span>
                                    <span className="font-mono text-foreground">
                                        {chat.user?.email || chat.guest_email || '—'}
                                    </span>
                                </div>
                                {chat.user && (
                                    <div>
                                        <span className="text-muted-foreground block text-[11px]">Registered:</span>
                                        <span className="text-muted-foreground">
                                            {new Date(chat.user.created_at).toLocaleDateString([], {
                                                year: 'numeric',
                                                month: 'short',
                                                day: 'numeric',
                                            })}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* 2. Linked Order Summary Card */}
                        <div className="bg-card border border-border/80 rounded-3xl p-5 shadow-xs space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                                    <Package className="size-4 text-primary" />
                                    <span>{t('cs.linked_order')}</span>
                                </h3>

                                <Link
                                    href="/cs/orders"
                                    className="text-[11px] font-bold text-primary hover:underline"
                                >
                                    Lookup Orders
                                </Link>
                            </div>

                            {chat.order ? (
                                <div className="space-y-4">
                                    <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60">
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="font-mono font-black text-sm text-primary">
                                                {chat.order.order_number}
                                            </span>
                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                                                {chat.order.status}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                                            <span>Total Amount:</span>
                                            <span className="font-bold text-foreground">
                                                ${Number(chat.order.total).toFixed(2)}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Order items */}
                                    <div className="space-y-2">
                                        <span className="text-[11px] font-bold text-muted-foreground uppercase">
                                            Ordered Products ({chat.order.items?.length || 0})
                                        </span>
                                        <div className="space-y-2 max-h-48 overflow-y-auto pe-1">
                                            {chat.order.items?.map((item) => (
                                                <div
                                                    key={item.id}
                                                    className="p-2.5 rounded-xl bg-muted/20 border border-border/50 text-xs flex items-center justify-between gap-2"
                                                >
                                                    <div className="min-w-0">
                                                        <span className="font-semibold text-foreground line-clamp-1">
                                                            {item.product_name}
                                                        </span>
                                                        <div className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                                                            <StoreIcon className="size-3 text-primary" />
                                                            <span>{item.vendor?.name || 'Merchant'}</span>
                                                            <span>•</span>
                                                            <span>Qty: {item.quantity}</span>
                                                        </div>
                                                    </div>
                                                    <span className="font-bold text-foreground shrink-0">
                                                        ${Number(item.price).toFixed(2)}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <Button asChild variant="outline" size="sm" className="w-full rounded-xl font-bold text-xs gap-1.5">
                                        <Link href={`/cs/orders/${chat.order.order_number}`}>
                                            <ExternalLink className="size-3.5" />
                                            <span>Inspect Order Details</span>
                                        </Link>
                                    </Button>
                                </div>
                            ) : (
                                <div className="text-center py-6 text-muted-foreground">
                                    <p className="text-xs mb-3">{t('cs.no_linked_order')}</p>
                                    <Button asChild variant="outline" size="sm" className="rounded-xl font-bold text-xs">
                                        <Link href="/cs/orders">Search Customer Orders</Link>
                                    </Button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </PanelLayout>
    );
}
