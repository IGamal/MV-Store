import React, { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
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
} from 'lucide-react';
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
            sender_id: number;
            sender_type: string;
            created_at: string;
            sender?: {
                id: number;
                name: string;
                role: string;
            } | null;
        }>;
    };
}

export default function VendorMessageThread({ chat }: MessageThreadProps) {
    const { resolveBilingual, isRtl } = useLocale();
    const form = useForm({
        message: '',
    });

    const storeName = chat.store?.name ? resolveBilingual(chat.store.name) : 'Store';

    const handleSend = (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.data.message.trim()) return;

        form.post(`/vendor/messages/${chat.id}/reply`, {
            preserveScroll: true,
            onSuccess: () => {
                form.reset('message');
                toast.success('Reply sent successfully.');
            },
        });
    };

    return (
        <PanelLayout variant="vendor" title={`Chat with ${chat.user?.name || 'Customer'}`}>
            <Head title={`Conversation #${chat.id} - Vendor Portal`} />

            <div className="space-y-6 max-w-4xl mx-auto pb-12">
                {/* Back Link & Header */}
                <div className="flex items-center justify-between gap-4">
                    <Link
                        href="/vendor/messages"
                        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-semibold"
                    >
                        {isRtl ? <ArrowRight className="size-3.5" /> : <ArrowLeft className="size-3.5" />}
                        <span>Back to Messages</span>
                    </Link>

                    <Badge variant="outline" className="gap-1 text-xs">
                        <StoreIcon className="size-3" />
                        <span>{storeName}</span>
                    </Badge>
                </div>

                {/* Customer & Order Context Bar */}
                <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-3">
                        <div className="size-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                            {chat.user?.name ? chat.user.name.charAt(0).toUpperCase() : 'C'}
                        </div>
                        <div>
                            <div className="font-bold text-foreground text-sm">{chat.user?.name || 'Customer'}</div>
                            <div className="text-muted-foreground text-[11px]">{chat.user?.email || '—'}</div>
                        </div>
                    </div>

                    {chat.order && (
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-muted/50 border border-border/50 text-[11px]">
                            <ShoppingCart className="size-3.5 text-primary" />
                            <span>Referencing Order:</span>
                            <strong className="font-bold text-foreground font-mono">#{chat.order.order_number}</strong>
                        </div>
                    )}
                </div>

                {/* Chat Stream */}
                <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-4 min-h-[350px] flex flex-col justify-between">
                    <div className="space-y-4 overflow-y-auto max-h-[500px] pe-1">
                        {chat.messages.length === 0 ? (
                            <div className="text-center py-12 text-muted-foreground text-xs">
                                No messages yet in this thread.
                            </div>
                        ) : (
                            chat.messages.map((msg) => {
                                const isVendorReply = msg.sender_type === 'agent' || msg.sender?.role === 'vendor';

                                return (
                                    <div
                                        key={msg.id}
                                        className={`flex flex-col ${isVendorReply ? 'items-end' : 'items-start'}`}
                                    >
                                        <div className="text-[10px] text-muted-foreground mb-1 px-1 flex items-center gap-1.5">
                                            <span>{isVendorReply ? 'You (Store Owner)' : (msg.sender?.name || chat.user?.name || 'Customer')}</span>
                                            <span>•</span>
                                            <span>{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                        </div>
                                        <div
                                            className={`rounded-2xl px-4 py-2.5 text-xs max-w-lg leading-relaxed ${
                                                isVendorReply
                                                    ? 'bg-primary text-primary-foreground rounded-br-xs'
                                                    : 'bg-muted text-foreground border border-border/60 rounded-bl-xs'
                                            }`}
                                        >
                                            {msg.message}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>

                    {/* Reply Input Form */}
                    <form onSubmit={handleSend} className="space-y-3 pt-4 border-t border-border/60">
                        <Textarea
                            rows={3}
                            placeholder="Type your response to the customer..."
                            value={form.data.message}
                            onChange={(e) => form.setData('message', e.target.value)}
                            className="text-xs"
                            required
                        />
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] text-muted-foreground">
                                Press Send to reply directly to the customer.
                            </span>
                            <Button
                                type="submit"
                                size="sm"
                                disabled={form.processing || !form.data.message.trim()}
                                className="gap-1.5 text-xs font-bold"
                            >
                                <Send className="size-3.5" />
                                <span>{form.processing ? 'Sending...' : 'Send Message'}</span>
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </PanelLayout>
    );
}
