import React, { useEffect, useState } from 'react';
import { FileText, Download, ExternalLink, Image as ImageIcon, X, Paperclip } from 'lucide-react';
import { ChatAttachment } from '@/hooks/use-realtime-chat';
import { useLocale } from '@/hooks/use-locale';

export function formatFileSize(bytes?: number): string {
    if (!bytes || isNaN(bytes)) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface ChatAttachmentRendererProps {
    attachments?: ChatAttachment[] | null;
    isOwnMessage?: boolean;
}

export function ChatAttachmentRenderer({
    attachments = [],
    isOwnMessage = false,
}: ChatAttachmentRendererProps) {
    const { isRtl } = useLocale();
    const [previewImage, setPreviewImage] = useState<string | null>(null);

    useEffect(() => {
        if (!previewImage) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setPreviewImage(null);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [previewImage]);

    if (!attachments || attachments.length === 0) return null;

    return (
        <>
            <div className="space-y-1.5 pt-1.5">
                {attachments.map((att, idx) => {
                    if (att.is_image) {
                        return (
                            <div key={idx} className="relative group max-w-xs overflow-hidden rounded-xl border border-border/40 bg-black/10">
                                <img
                                    src={att.url}
                                    alt={att.name}
                                    className="max-h-56 w-auto object-cover rounded-xl cursor-pointer hover:opacity-90 transition-opacity"
                                    onClick={() => setPreviewImage(att.url)}
                                    loading="lazy"
                                />
                                <div className="absolute bottom-1.5 end-1.5 opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 transition-opacity bg-black/60 text-white rounded-md p-1">
                                    <a
                                        href={att.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        download={att.name}
                                        className="text-white hover:text-primary transition-colors"
                                        title={isRtl ? 'تحميل الصورة' : 'Download image'}
                                    >
                                        <Download className="size-3.5" />
                                    </a>
                                </div>
                            </div>
                        );
                    }

                    return (
                        <a
                            key={idx}
                            href={att.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            download={att.name}
                            className={`flex items-center gap-2.5 p-2 rounded-xl text-xs max-w-xs transition-colors border ${
                                isOwnMessage
                                    ? 'bg-primary-foreground/10 hover:bg-primary-foreground/20 text-primary-foreground border-primary-foreground/20'
                                    : 'bg-muted/70 hover:bg-muted text-foreground border-border/60'
                            }`}
                        >
                            <div className="size-8 rounded-lg bg-black/10 flex items-center justify-center shrink-0">
                                <FileText className="size-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="font-semibold truncate text-[11px]">{att.name}</div>
                                {att.size && (
                                    <div className="text-[10px] opacity-75">{formatFileSize(att.size)}</div>
                                )}
                            </div>
                            <Download className="size-3.5 opacity-70 group-hover:opacity-100 shrink-0" />
                        </a>
                    );
                })}
            </div>

            {/* Lightbox Modal for Full Image View */}
            {previewImage && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
                    onClick={() => setPreviewImage(null)}
                >
                    <div className="relative max-w-4xl max-h-[90vh]">
                        <button
                            type="button"
                            onClick={() => setPreviewImage(null)}
                            aria-label={isRtl ? 'إغلاق المعاينة' : 'Close preview'}
                            className="absolute -top-10 end-0 p-1.5 text-white hover:text-red-400 rounded-full transition-colors cursor-pointer"
                        >
                            <X className="size-6" />
                        </button>
                        <img
                            src={previewImage}
                            alt="Full preview"
                            className="max-h-[85vh] max-w-full rounded-2xl object-contain shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        />
                    </div>
                </div>
            )}
        </>
    );
}

interface ChatAttachmentInputProps {
    files: File[];
    onFilesChanged: (files: File[]) => void;
    disabled?: boolean;
}

export function ChatAttachmentInput({ files, onFilesChanged, disabled = false }: ChatAttachmentInputProps) {
    if (files.length === 0) return null;

    const removeFile = (index: number) => {
        const next = [...files];
        next.splice(index, 1);
        onFilesChanged(next);
    };

    return (
        <div className="flex flex-wrap gap-2 p-2 bg-muted/30 border border-border/50 rounded-xl mb-2 text-xs">
            {files.map((file, idx) => {
                const isImg = file.type.startsWith('image/');
                return (
                    <div
                        key={idx}
                        className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-card border border-border shadow-2xs max-w-[200px]"
                    >
                        {isImg ? (
                            <ImageIcon className="size-3.5 text-primary shrink-0" />
                        ) : (
                            <FileText className="size-3.5 text-muted-foreground shrink-0" />
                        )}
                        <span className="truncate text-[11px] font-medium">{file.name}</span>
                        <span className="text-[10px] text-muted-foreground shrink-0 font-mono">
                            ({formatFileSize(file.size)})
                        </span>
                        <button
                            type="button"
                            disabled={disabled}
                            onClick={() => !disabled && removeFile(idx)}
                            className="p-0.5 text-muted-foreground hover:text-destructive rounded transition-colors ms-0.5 disabled:opacity-40 disabled:pointer-events-none"
                        >
                            <X className="size-3" />
                        </button>
                    </div>
                );
            })}
        </div>
    );
}
