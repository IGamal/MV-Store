import { useState, useEffect, useRef, useCallback } from 'react';
import { toast } from 'sonner';

export interface ChatAttachment {
    name: string;
    url: string;
    size?: number;
    mime?: string;
    is_image?: boolean;
}

export interface RealtimeChatMessage {
    id: number;
    support_chat_id?: number;
    sender_id?: number | null;
    sender_type: 'user' | 'customer_service' | 'agent' | 'system';
    message: string;
    is_internal_note?: boolean;
    attachments?: ChatAttachment[] | null;
    created_at: string;
    read_at?: string | null;
    sender?: { id: number; name: string; role?: string } | null;
    isOptimistic?: boolean;
    hasFailed?: boolean;
}

export interface UseRealtimeChatOptions {
    chatId: number | null | undefined;
    initialMessages?: RealtimeChatMessage[];
    currentUserId?: number | null;
    currentSenderType?: 'user' | 'customer_service';
    pollingIntervalMs?: number;
    onNewMessage?: (msg: RealtimeChatMessage) => void;
}

function getCsrfToken(): string {
    return (
        (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content ||
        document.cookie
            .split('; ')
            .find((row) => row.startsWith('XSRF-TOKEN='))
            ?.split('=')[1] ||
        ''
    );
}

// Gentle incoming message chime
function playChatChime() {
    try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioContextClass) return;
        const ctx = new AudioContextClass();
        const now = ctx.currentTime;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        // Gentle double-tone ping: 659.25Hz (E5) -> 880Hz (A5)
        osc.frequency.setValueAtTime(659.25, now);
        osc.frequency.exponentialRampToValueAtTime(880.0, now + 0.1);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.15, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.28);
    } catch {
        // Audio playback restricted; ignore silently
    }
}

export function useRealtimeChat({
    chatId,
    initialMessages = [],
    currentUserId,
    currentSenderType = 'user',
    pollingIntervalMs = 2500,
    onNewMessage,
}: UseRealtimeChatOptions) {
    const [messages, setMessages] = useState<RealtimeChatMessage[]>(initialMessages);
    const [isSending, setIsSending] = useState(false);
    const [chatStatus, setChatStatus] = useState<string | null>(null);

    // Keep track of the highest message ID
    const highestIdRef = useRef<number>(0);
    const isPollingRef = useRef<boolean>(false);

    // Sync initial messages when chatId or initialMessages change
    useEffect(() => {
        setMessages(initialMessages);
        const maxId = initialMessages.reduce((max, m) => (m.id > max ? m.id : max), 0);
        highestIdRef.current = maxId;
    }, [chatId, initialMessages]);

    // Poll for new messages
    const pollNewMessages = useCallback(async () => {
        if (!chatId || isPollingRef.current) return;
        isPollingRef.current = true;

        try {
            const afterId = highestIdRef.current;
            const res = await fetch(`/api/chats/${chatId}/messages?after_id=${afterId}`, {
                headers: {
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });

            if (!res.ok) return;

            const data = await res.json();
            if (data.status) {
                setChatStatus(data.status);
            }

            const incoming: RealtimeChatMessage[] = data.messages || [];
            if (incoming.length > 0) {
                let hasForeignMessage = false;

                setMessages((prev) => {
                    const existingIds = new Set(prev.map((m) => m.id));
                    const newToAdd: RealtimeChatMessage[] = [];

                    for (const msg of incoming) {
                        if (!existingIds.has(msg.id)) {
                            newToAdd.push(msg);
                            if (msg.sender_id !== currentUserId && msg.sender_type !== currentSenderType) {
                                hasForeignMessage = true;
                            }
                            if (msg.id > highestIdRef.current) {
                                highestIdRef.current = msg.id;
                            }
                        }
                    }

                    if (newToAdd.length === 0) return prev;
                    return [...prev, ...newToAdd];
                });

                if (hasForeignMessage) {
                    playChatChime();
                }

                if (onNewMessage && incoming[incoming.length - 1]) {
                    onNewMessage(incoming[incoming.length - 1]);
                }
            }
        } catch {
            // Network glitch; retry on next poll interval
        } finally {
            isPollingRef.current = false;
        }
    }, [chatId, currentUserId, currentSenderType, onNewMessage]);

    // Background interval timer
    useEffect(() => {
        if (!chatId) return;

        // Immediate poll on mount / active chat change
        pollNewMessages();

        const interval = setInterval(pollNewMessages, pollingIntervalMs);
        return () => clearInterval(interval);
    }, [chatId, pollNewMessages, pollingIntervalMs]);

    // Send message with optional file and media attachments
    const sendMessage = useCallback(
        async ({
            message,
            files = [],
            isInternalNote = false,
        }: {
            message: string;
            files?: File[];
            isInternalNote?: boolean;
        }): Promise<boolean> => {
            if (!chatId) return false;

            const trimmedMessage = message.trim();
            if (!trimmedMessage && files.length === 0) return false;

            setIsSending(true);

            // Generate optimistic attachments for immediate preview
            const optimisticAttachments: ChatAttachment[] = files.map((file) => ({
                name: file.name,
                url: URL.createObjectURL(file),
                size: file.size,
                mime: file.type,
                is_image: file.type.startsWith('image/'),
            }));

            // Temporary optimistic message
            const tempId = -Date.now();
            const optimisticMsg: RealtimeChatMessage = {
                id: tempId,
                support_chat_id: chatId,
                sender_id: currentUserId ?? null,
                sender_type: currentSenderType,
                message: trimmedMessage,
                is_internal_note: isInternalNote,
                attachments: optimisticAttachments.length > 0 ? optimisticAttachments : null,
                created_at: new Date().toISOString(),
                isOptimistic: true,
            };

            // Immediate optimistic append to local state
            setMessages((prev) => [...prev, optimisticMsg]);

            try {
                const formData = new FormData();
                if (trimmedMessage) {
                    formData.append('message', trimmedMessage);
                }
                if (isInternalNote) {
                    formData.append('is_internal_note', '1');
                }
                files.forEach((f) => {
                    formData.append('files[]', f);
                });

                const res = await fetch(`/api/chats/${chatId}/messages`, {
                    method: 'POST',
                    headers: {
                        'X-CSRF-TOKEN': getCsrfToken(),
                        'X-Requested-With': 'XMLHttpRequest',
                        Accept: 'application/json',
                    },
                    body: formData,
                });

                if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    throw new Error(err.message || 'Failed to send message.');
                }

                const data = await res.json();
                const confirmedMessage: RealtimeChatMessage = data.message;

                if (data.chat_status) {
                    setChatStatus(data.chat_status);
                }

                // Replace optimistic message with confirmed server message and revoke temporary object URLs
                optimisticAttachments.forEach((att) => {
                    if (att.url.startsWith('blob:')) {
                        URL.revokeObjectURL(att.url);
                    }
                });
                setMessages((prev) =>
                    prev.map((m) => (m.id === tempId ? { ...confirmedMessage, isOptimistic: false } : m))
                );

                if (confirmedMessage.id > highestIdRef.current) {
                    highestIdRef.current = confirmedMessage.id;
                }

                return true;
            } catch (err: any) {
                console.error('Chat error:', err);
                toast.error(err.message || 'Failed to deliver message. Please retry.');

                // Mark message as failed
                setMessages((prev) =>
                    prev.map((m) => (m.id === tempId ? { ...m, isOptimistic: false, hasFailed: true } : m))
                );

                return false;
            } finally {
                setIsSending(false);
            }
        },
        [chatId, currentUserId, currentSenderType]
    );

    return {
        messages,
        setMessages,
        isSending,
        chatStatus,
        sendMessage,
        refresh: pollNewMessages,
    };
}
