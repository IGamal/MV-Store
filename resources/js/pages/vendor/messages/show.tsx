import React, { useState, useRef, useEffect } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
    MessageSquare,
    Store as StoreIcon,
    User,
    Clock,
    ArrowLeft,
    ArrowRight,
    Send,
    ShoppingCart,
    Paperclip,
    Loader2,
} from 'lucide-react';
import { useRealtimeChat } from '@/hooks/use-realtime-chat';
import { ChatAttachmentRenderer, ChatAttachmentInput } from '@/components/chat-attachment-renderer';
import { toast } from 'sonner';

interface MessageThreadProps {
    chat: {
        id: number;
        subject?: string;
        status: string;
        user?: {
            id: number;
            name: string;
            email: string;
            phone?: string | null;
        } | null;
        store?: {
            id: number;
            name: { en: string; ar: string } | string;
            slug: string;
        } | null;
        order?: {
            id: number;
            order_number: string;
            status: string;
            total: string | number;
        } | null;
        messages: Array<{
            id: number;
            message: string;
            sender_id?: number | null;
            sender_type: string;
            is_internal_note?: boolean;
            attachments?: Array<{ name: string; url: string; size?: number; mime?: string; is_image?: boolean }> | null;
            created_at: string;
            sender?: {
                id: number;
                name: string;
                role: string;
            } | null;
            isOptimistic?: boolean;
            hasFailed?: boolean;
        }>;
    };
}

export default function VendorMessageThread({ chat }: MessageThreadProps) {
    const { resolveBilingual, isRtl } = useLocale();
    const page = usePage();
    const authUser = (page.props as any).auth?.user as { id: number; name: string } | null;

    const localizeMessage = (text?: string | null) => {
        if (!isRtl || !text) return text || '';
        const csInquiryMatch = text.match(/(?:customer\s+)?service\s+agent\s+(.*?)\s+initiated\s+an\s+inquiry\s+(?:with\s+merchant\s+store\s+)?regarding\s+Order\s+#([A-Za-z0-9\-]+)\.?/i);
        if (csInquiryMatch) {
            return `قام موظف خدمة العملاء ${csInquiryMatch[1]} ببدء استفسار مع المتجر بخصوص الطلب #${csInquiryMatch[2]}.`;
        }
        const inquiryMatch = text.match(/Inquiry\s+on\s+Order\s+#([A-Za-z0-9\-]+)(?:\s*\((.*?)\))?/i);
        if (inquiryMatch) {
            const storeSuffix = inquiryMatch[2] ? ` (${inquiryMatch[2]})` : '';
            return `استفسار بخصوص الطلب #${inquiryMatch[1]}${storeSuffix}`;
        }
        if (text.trim().toLowerCase() === 'hello') return 'مرحباً';
        return text;
    };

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

    const {
        messages: liveMessages,
        isSending: isRealtimeSending,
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

    useEffect(() => {
        scrollToBottom(false);
    }, [liveMessages]);

    const storeName = chat.store?.name ? resolveBilingual(chat.store.name) : 'Store';

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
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
            setReplyMessage(text);
            setAttachedFiles(files);
        } else {
            setTimeout(() => {
                scrollToBottom(true);
            }, 60);
        }
    };

    return (
        <PanelLayout variant="vendor" title={isRtl ? `محادثة مع ${chat.user?.name || 'العميل'}` : `Chat with ${chat.user?.name || 'Customer'}`}>
            <Head title={isRtl ? `محادثة #${chat.id} - بوابة التاجر` : `Conversation #${chat.id} - Vendor Portal`} />

            <div className="space-y-6 max-w-4xl mx-auto pb-12">
                {/* Back Link & Header */}
                <div className="flex items-center justify-between gap-4">
                    <Link
                        href="/vendor/messages"
                        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-semibold"
                    >
                        {isRtl ? <ArrowRight className="size-3.5" /> : <ArrowLeft className="size-3.5" />}
                        <span>{isRtl ? 'العودة للرسائل' : 'Back to Messages'}</span>
                    </Link>

                    <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline" className="text-[11px]">
                            {chat.status === 'open' || chat.status === 'in_progress' ? (isRtl ? 'نشطة' : 'Active') : (isRtl ? 'مغلقة' : 'Closed')}
                        </Badge>
                        <Badge variant="outline" className="gap-1 text-xs">
                            <StoreIcon className="size-3" />
                            <span>{storeName}</span>
                        </Badge>
                    </div>
                </div>

                {/* Customer & Order Context Bar */}
                <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-3">
                        <div className="size-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                            {chat.user?.name ? chat.user.name.charAt(0).toUpperCase() : 'C'}
                        </div>
                        <div>
                            <div className="font-bold text-foreground text-sm">{chat.user?.name || (isRtl ? 'العميل' : 'Customer')}</div>
                            <div className="text-muted-foreground text-[11px]">{chat.user?.email || '—'}</div>
                        </div>
                    </div>

                    {chat.order && (
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-muted/50 border border-border/50 text-[11px]">
                            <ShoppingCart className="size-3.5 text-primary" />
                            <span>{isRtl ? 'بخصوص الطلب:' : 'Referencing Order:'}</span>
                            <strong className="font-bold text-foreground font-mono">#{chat.order.order_number}</strong>
                        </div>
                    )}
                </div>

                {/* Chat Stream */}
                <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-4 min-h-[350px] flex flex-col justify-between">
                    <div ref={chatScrollContainerRef} className="space-y-4 overflow-y-auto max-h-[500px] pe-1">
                        {liveMessages.length === 0 ? (
                            <div className="text-center py-12 text-muted-foreground text-xs">
                                {isRtl ? 'لا توجد رسائل سابقة في هذه المحادثة.' : 'No messages yet in this thread.'}
                            </div>
                        ) : (
                            liveMessages.map((msg) => {
                                const isCsAgent = msg.sender_type === 'customer_service' || msg.sender_type === 'agent';
                                const isVendorReply =
                                    isCsAgent ||
                                    msg.sender?.role === 'vendor' ||
                                    (Boolean(authUser?.id) && msg.sender_id === authUser?.id);

                                return (
                                    <div
                                        key={msg.id}
                                        className={`flex flex-col ${isVendorReply ? 'items-end' : 'items-start'}`}
                                    >
                                        <div className="text-[10px] text-muted-foreground mb-1 px-1 flex items-center gap-1.5">
                                            <span>
                                                {isCsAgent && msg.sender_id !== authUser?.id
                                                    ? `${msg.sender?.name || (isRtl ? 'خدمة العملاء' : 'Support Agent')} (${isRtl ? 'الدعم' : 'CS'})`
                                                    : isVendorReply
                                                    ? (isRtl ? 'أنت (صاحب المتجر)' : 'You (Store Owner)')
                                                    : msg.sender?.name || chat.user?.name || (isRtl ? 'العميل' : 'Customer')}
                                            </span>
                                            <span>•</span>
                                            <span>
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
                                            {msg.hasFailed && (
                                                <span className="text-[10px] text-destructive font-bold">
                                                    {isRtl ? 'فشل الإرسال' : 'Failed to send'}
                                                </span>
                                            )}
                                        </div>
                                        <div
                                            className={`rounded-2xl px-4 py-2.5 text-xs max-w-[85%] sm:max-w-lg leading-relaxed ${
                                                isVendorReply
                                                    ? 'bg-primary text-primary-foreground rounded-ee-xs'
                                                    : 'bg-muted text-foreground border border-border/60 rounded-es-xs'
                                            }`}
                                        >
                                            {msg.message && <p className="whitespace-pre-line">{localizeMessage(msg.message)}</p>}
                                            {msg.attachments && msg.attachments.length > 0 && (
                                                <div className={msg.message ? 'mt-2' : ''}>
                                                    <ChatAttachmentRenderer
                                                        attachments={msg.attachments}
                                                        isOwnMessage={isVendorReply}
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>

                    {/* Reply Input Form */}
                    <form onSubmit={handleSend} className="space-y-3 pt-4 border-t border-border/60">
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
                                className="h-10 w-10 rounded-xl shrink-0"
                                title={isRtl ? 'إرفاق ملفات أو وسائط' : 'Attach files or media'}
                            >
                                <Paperclip className="size-4 text-muted-foreground" />
                            </Button>

                            <Textarea
                                rows={2}
                                placeholder={isRtl ? 'اكتب ردك وتوضيحك للعميل...' : 'Type your response to the customer...'}
                                value={replyMessage}
                                onChange={(e) => setReplyMessage(e.target.value)}
                                className="text-xs flex-1 min-h-[40px] resize-none"
                                disabled={isRealtimeSending}
                            />

                            <Button
                                type="submit"
                                size="sm"
                                disabled={isRealtimeSending || (!replyMessage.trim() && attachedFiles.length === 0)}
                                className="gap-1.5 text-xs font-bold h-10 px-4 shrink-0"
                            >
                                {isRealtimeSending ? (
                                    <Loader2 className="size-3.5 animate-spin" />
                                ) : (
                                    <Send className="size-3.5" />
                                )}
                                <span>{isRtl ? 'إرسال' : 'Send'}</span>
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </PanelLayout>
    );
}
