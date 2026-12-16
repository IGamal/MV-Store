import React, { useState, useRef } from 'react';
import { Upload, X, Image as ImageIcon, Link as LinkIcon, Loader2, RefreshCw } from 'lucide-react';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface ImageUploadFieldProps {
    id?: string;
    label: string;
    value?: string;
    onChange: (url: string, file?: File | null) => void;
    folder?: 'stores' | 'products' | 'banners' | 'general';
    aspect?: 'square' | 'banner' | 'auto';
    hint?: string;
    error?: string;
    required?: boolean;
    uploadUrl?: string;
}

export function ImageUploadField({
    id,
    label,
    value = '',
    onChange,
    folder = 'general',
    aspect = 'auto',
    hint,
    error,
    required = false,
    uploadUrl,
}: ImageUploadFieldProps) {
    const { isRtl } = useLocale();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [mode, setMode] = useState<'upload' | 'url'>('upload');
    const [isDragging, setIsDragging] = useState(false);

    const aspectClasses = {
        square: 'w-24 h-24 rounded-2xl',
        banner: 'w-full h-32 rounded-2xl',
        auto: 'w-32 h-32 rounded-2xl',
    }[aspect];

    const getCsrfToken = () => {
        return (
            (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content ||
            document.cookie
                .split('; ')
                .find((row) => row.startsWith('XSRF-TOKEN='))
                ?.split('=')[1] ||
            ''
        );
    };

    const handleFileSelected = async (file: File) => {
        if (!file.type.startsWith('image/')) {
            setUploadError(isRtl ? 'يرجى اختيار ملف صورة صالح (PNG, JPG, WEBP, GIF, SVG).' : 'Please select a valid image file (PNG, JPG, WEBP, GIF, SVG).');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setUploadError(isRtl ? 'يجب أن يكون حجم الصورة أقل من 5 ميجابايت.' : 'Image size must be less than 5MB.');
            return;
        }

        setUploadError(null);
        setUploading(true);

        const formData = new FormData();
        formData.append('image', file);
        formData.append('folder', folder);

        const resolvedUploadUrl =
            uploadUrl ||
            (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')
                ? '/admin/upload-image'
                : '/vendor/upload-image');

        try {
            const res = await fetch(resolvedUploadUrl, {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: formData,
            });

            if (!res.ok) {
                const errData = await res.json().catch(() => ({}));
                throw new Error(errData.message || 'Image upload failed.');
            }

            const data = await res.json();
            if (data.url) {
                onChange(data.url, file);
            }
        } catch (err: any) {
            console.error('Upload error:', err);
            setUploadError(err.message || 'Failed to upload image. Please try again.');
        } finally {
            setUploading(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFileSelected(e.dataTransfer.files[0]);
        }
    };

    return (
        <div className="space-y-1.5">
            <div className="flex items-center justify-between">
                <Label htmlFor={id} className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <ImageIcon className="size-3.5 text-primary" />
                    <span>{label}</span>
                    {required && <span className="text-destructive">*</span>}
                </Label>

                <div className="flex items-center gap-1 text-[11px]">
                    <button
                        type="button"
                        onClick={() => setMode('upload')}
                        className={`px-2 py-0.5 rounded-md transition-colors ${
                            mode === 'upload'
                                ? 'bg-primary/10 text-primary font-bold'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        {isRtl ? 'رفع ملف' : 'Upload File'}
                    </button>
                    <span className="text-muted-foreground/40">|</span>
                    <button
                        type="button"
                        onClick={() => setMode('url')}
                        className={`px-2 py-0.5 rounded-md transition-colors ${
                            mode === 'url'
                                ? 'bg-primary/10 text-primary font-bold'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        {isRtl ? 'رابط صورة' : 'Image URL'}
                    </button>
                </div>
            </div>

            {/* Hidden File Input */}
            <input
                ref={fileInputRef}
                id={id}
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/webp,image/gif,image/svg+xml"
                className="hidden"
                onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                        handleFileSelected(e.target.files[0]);
                    }
                }}
            />

            {/* Preview or Upload Zone */}
            {value ? (
                <div className="relative group rounded-2xl border border-border/80 bg-muted/40 p-2 flex items-center gap-3 overflow-hidden">
                    <div className={`${aspectClasses} relative overflow-hidden bg-background border border-border/60 shrink-0 shadow-xs flex items-center justify-center`}>
                        <img
                            src={value}
                            alt={label}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                                (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="%23999" stroke-width="2"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>';
                            }}
                        />
                        {uploading && (
                            <div className="absolute inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center">
                                <Loader2 className="size-5 text-primary animate-spin" />
                            </div>
                        )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-foreground truncate">{label}</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                {isRtl ? 'تم التعيين' : 'Set'}
                            </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate max-w-xs">{value}</p>

                        <div className="flex items-center gap-2 pt-1">
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={uploading}
                                className="h-7 text-xs rounded-lg gap-1 cursor-pointer"
                            >
                                <RefreshCw className={`size-3 ${uploading ? 'animate-spin' : ''}`} />
                                <span>{isRtl ? 'تغيير الصورة' : 'Change Image'}</span>
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => onChange('', null)}
                                className="h-7 text-xs text-destructive hover:bg-destructive/10 rounded-lg gap-1 cursor-pointer"
                            >
                                <X className="size-3" />
                                <span>{isRtl ? 'إزالة' : 'Remove'}</span>
                            </Button>
                        </div>
                    </div>
                </div>
            ) : mode === 'upload' ? (
                <div
                    onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => !uploading && fileInputRef.current?.click()}
                    className={`rounded-2xl border-2 border-dashed p-4 text-center cursor-pointer transition-all ${
                        isDragging
                            ? 'border-primary bg-primary/10 scale-[1.01]'
                            : 'border-border/80 hover:border-primary/50 hover:bg-muted/30 bg-card'
                    }`}
                >
                    {uploading ? (
                        <div className="py-3 flex flex-col items-center justify-center gap-2">
                            <Loader2 className="size-6 text-primary animate-spin" />
                            <p className="text-xs font-semibold text-foreground">{isRtl ? 'جاري رفع الصورة...' : 'Uploading image...'}</p>
                        </div>
                    ) : (
                        <div className="py-2 flex flex-col items-center justify-center gap-1.5">
                            <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                                <Upload className="size-5" />
                            </div>
                            <div className="text-xs font-semibold text-foreground">
                                {isRtl ? `اضغط أو اسحب الملف هنا لرفع ${label}` : `Click or drag & drop to upload ${label.toLowerCase()}`}
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                                {isRtl ? 'يدعم PNG، JPG، WEBP، GIF، SVG حتى 5 ميجابايت' : 'Supports PNG, JPG, WEBP, GIF, SVG up to 5MB'}
                            </p>
                        </div>
                    )}
                </div>
            ) : (
                <div className="space-y-1.5">
                    <div className="relative">
                        <LinkIcon className="absolute start-3 top-2.5 size-4 text-muted-foreground" />
                        <Input
                            type="url"
                            value={value}
                            onChange={(e) => onChange(e.target.value)}
                            placeholder="https://images.unsplash.com/... or /storage/..."
                            className="ps-9 text-xs"
                        />
                    </div>
                </div>
            )}

            {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
            {uploadError && <p className="text-[11px] text-destructive font-medium">{uploadError}</p>}
            {error && <p className="text-[11px] text-destructive font-medium">{error}</p>}
        </div>
    );
}
