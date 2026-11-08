import React from 'react';
import { Head, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    MessageSquare,
    Store as StoreIcon,
    User,
    Clock,
    ArrowRight,
    ArrowLeft,
    CheckCircle2,
    Search,
} from 'lucide-react';

interface ChatItem {
    id: number;
    user_id: number;
    store_id: number;
    subject?: string;
    status: string;
    last_message_at: string;
    user?: {
        id: number;
        name: string;
        email: string;
    } | null;
    store?: {
        id: number;
        name: { en: string; ar: string } | string;
        slug: string;
    } | null;
    messages?: Array<{
        id: number;
        message: string;
        created_at: string;
        sender_type: string;
    }>;
}

interface VendorMessagesProps {
    chats: ChatItem[];
    stores: Array<{ id: number; name: { en: string; ar: string } | string; slug: string }>;
}

export default function VendorMessagesIndex({ chats = [], stores = [] }: VendorMessagesProps) {
    const { resolveBilingual, isRtl } = useLocale();

    return (
        <PanelLayout variant="vendor" title="Customer Inquiries">
            <Head title="Customer Messages - Vendor Portal" />

            <div className="space-y-6 max-w-6xl mx-auto pb-12">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <MessageSquare className="size-6 text-primary" />
                            <span>Customer Messages & Inquiries</span>
                        </h1>
                        <p className="text-xs text-muted-foreground mt-1">
                            Communicate directly with customers inquiring about your products, shipping, and storefront.
                        </p>
                    </div>
                </div>

                {/* Conversation List */}
                <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                    {chats.length === 0 ? (
                        <div className="py-16 text-center text-muted-foreground">
                            <MessageSquare className="size-10 mx-auto mb-3 opacity-30" />
                            <h3 className="font-semibold text-foreground text-sm">No customer inquiries yet</h3>
                            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                                Messages initiated by customers from your store page or product listings will appear here.
                            </p>
                        </div>
                    ) : (
                        <div className="divide-y divide-border/60">
                            {chats.map((chat) => {
                                const storeName = chat.store?.name ? resolveBilingual(chat.store.name) : 'Store';
                                const lastMsg = chat.messages?.[0];

                                return (
                                    <Link
                                        key={chat.id}
                                        href={`/vendor/messages/${chat.id}`}
                                        className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-muted/30 transition-colors block group"
                                    >
                                        <div className="flex items-start gap-3.5 min-w-0">
                                            <div className="size-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0">
                                                {chat.user?.name ? chat.user.name.charAt(0).toUpperCase() : 'U'}
                                            </div>
                                            <div className="space-y-1 min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="font-bold text-foreground text-sm group-hover:text-primary transition-colors">
                                                        {chat.user?.name || 'Customer'}
                                                    </span>
                                                    <Badge variant="outline" className="text-[10px] gap-1 py-0">
                                                        <StoreIcon className="size-2.5" />
                                                        <span>{storeName}</span>
                                                    </Badge>
                                                    {chat.status === 'open' ? (
                                                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-600">
                                                            Active
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-muted text-muted-foreground">
                                                            Closed
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-muted-foreground truncate max-w-xl">
                                                    {lastMsg ? lastMsg.message : (chat.subject || 'Direct conversation')}
                                                </p>
                                                <div className="text-[11px] text-muted-foreground/80 flex items-center gap-1">
                                                    <Clock className="size-3" />
                                                    <span>{new Date(chat.last_message_at || Date.now()).toLocaleString()}</span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="shrink-0 flex items-center text-muted-foreground group-hover:text-primary transition-colors">
                                            {isRtl ? <ArrowLeft className="size-4" /> : <ArrowRight className="size-4" />}
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </PanelLayout>
    );
}
