import React, { useState, useRef } from 'react';
import { useLocale } from '@/hooks/use-locale';
import {
    Palette,
    HardDrive,
    Ruler,
    Plus,
    Trash2,
    Star,
    Upload,
    Image as ImageIcon,
    Check,
    Sparkles,
    Loader2,
    Link as LinkIcon,
    AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface ColorVariantItem {
    name_en: string;
    name_ar: string;
    value: string;
    hex: string;
    image?: string;
}

export interface OptionVariantItem {
    name_en: string;
    name_ar: string;
    value: string;
    price_diff: number | string;
}

export interface ProductVariantsState {
    colors: ColorVariantItem[];
    sizes: OptionVariantItem[];
    configurations: OptionVariantItem[];
}

export interface GalleryImageItem {
    id?: number;
    image_path: string;
    variant_color?: string;
    is_primary?: boolean;
}

interface ProductVariantsManagerProps {
    variants: ProductVariantsState;
    galleryImages: GalleryImageItem[];
    onChangeVariants: (variants: ProductVariantsState) => void;
    onChangeGalleryImages: (images: GalleryImageItem[]) => void;
}

export function ProductVariantsManager({
    variants,
    galleryImages,
    onChangeVariants,
    onChangeGalleryImages,
}: ProductVariantsManagerProps) {
    const { isRtl } = useLocale();
    const [activeTab, setActiveTab] = useState<'colors' | 'configurations' | 'sizes'>('colors');
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [urlInputOpen, setUrlInputOpen] = useState(false);
    const [manualUrl, setManualUrl] = useState('');
    const fileInputRef = useRef<HTMLInputElement>(null);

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

    // --- Photo Upload Handling ---
    const handleFilesSelected = async (files: FileList | File[]) => {
        const fileList = Array.from(files);
        if (fileList.length === 0) return;

        setUploadError(null);
        setUploading(true);

        const newImages: GalleryImageItem[] = [...galleryImages];

        try {
            for (const file of fileList) {
                if (!file.type.startsWith('image/')) continue;
                if (file.size > 5 * 1024 * 1024) {
                    setUploadError('Some files were skipped: maximum file size is 5MB.');
                    continue;
                }

                const formData = new FormData();
                formData.append('image', file);
                formData.append('folder', 'products');

                const res = await fetch('/vendor/upload-image', {
                    method: 'POST',
                    headers: {
                        'X-CSRF-TOKEN': getCsrfToken(),
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                    body: formData,
                });

                if (res.ok) {
                    const data = await res.json();
                    if (data.url) {
                        const isFirst = newImages.length === 0;
                        newImages.push({
                            image_path: data.url,
                            is_primary: isFirst,
                            variant_color: '',
                        });
                    }
                } else {
                    const errData = await res.json().catch(() => ({}));
                    setUploadError(errData.message || (isRtl ? 'تعذّر رفع بعض الصور. يرجى المحاولة مرة أخرى.' : 'Failed to upload some images. Please try again.'));
                }
            }

            onChangeGalleryImages(newImages);
        } catch (err: any) {
            console.error(err);
            setUploadError('Failed to upload some images. Please try again.');
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const addManualUrl = () => {
        if (!manualUrl.trim()) return;
        const newImages = [...galleryImages];
        newImages.push({
            image_path: manualUrl.trim(),
            is_primary: newImages.length === 0,
            variant_color: '',
        });
        onChangeGalleryImages(newImages);
        setManualUrl('');
        setUrlInputOpen(false);
    };

    const removeImage = (index: number) => {
        const removed = galleryImages[index];
        const updated = galleryImages.filter((_, i) => i !== index);

        // If removed was primary, make the first remaining primary
        if (removed.is_primary && updated.length > 0) {
            updated[0].is_primary = true;
        }

        // If this image was assigned to a color, clear it from that color
        if (removed.image_path) {
            const updatedColors = variants.colors.map((c) =>
                c.image === removed.image_path ? { ...c, image: '' } : c
            );
            onChangeVariants({ ...variants, colors: updatedColors });
        }

        onChangeGalleryImages(updated);
    };

    const setPrimaryImage = (index: number) => {
        const updated = galleryImages.map((img, i) => ({
            ...img,
            is_primary: i === index,
        }));
        onChangeGalleryImages(updated);
    };

    const assignImageToColor = (imageIndex: number, colorValue: string) => {
        const img = galleryImages[imageIndex];
        if (!img) return;

        const updatedImages = galleryImages.map((item, i) => ({
            ...item,
            variant_color: i === imageIndex ? colorValue : item.variant_color,
        }));
        onChangeGalleryImages(updatedImages);

        // Also update color's image
        if (colorValue) {
            const updatedColors = variants.colors.map((c) =>
                c.value === colorValue ? { ...c, image: img.image_path } : c
            );
            onChangeVariants({ ...variants, colors: updatedColors });
        }
    };

    // --- Color Variants Handling ---
    const addColor = (nameEn = '', nameAr = '', hex = '#111827', image = '') => {
        const slug = nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `color-${Date.now()}`;
        const newColors = [
            ...variants.colors,
            {
                name_en: nameEn,
                name_ar: nameAr || nameEn,
                value: slug,
                hex,
                image,
            },
        ];
        onChangeVariants({ ...variants, colors: newColors });
    };

    const updateColor = (index: number, updates: Partial<ColorVariantItem>) => {
        const updatedColors = [...variants.colors];
        const current = updatedColors[index];
        const next = { ...current, ...updates };

        // If user changed name_en, update value slug automatically unless customized
        if (updates.name_en && (!current.value || current.value === current.name_en.toLowerCase().replace(/[^a-z0-9]+/g, '-'))) {
            next.value = updates.name_en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
        }

        updatedColors[index] = next;

        // If an image was assigned, also sync with gallery image's variant_color
        if (updates.image !== undefined) {
            const updatedImages = galleryImages.map((img) => {
                if (img.image_path === updates.image) {
                    return { ...img, variant_color: next.value };
                }
                if (img.variant_color === next.value && img.image_path !== updates.image) {
                    return { ...img, variant_color: '' };
                }
                return img;
            });
            onChangeGalleryImages(updatedImages);
        }

        onChangeVariants({ ...variants, colors: updatedColors });
    };

    const removeColor = (index: number) => {
        const colorVal = variants.colors[index].value;
        const updatedColors = variants.colors.filter((_, i) => i !== index);

        // Clear variant_color from gallery images
        const updatedImages = galleryImages.map((img) =>
            img.variant_color === colorVal ? { ...img, variant_color: '' } : img
        );
        onChangeGalleryImages(updatedImages);
        onChangeVariants({ ...variants, colors: updatedColors });
    };

    // Preset Templates
    const addPhoneColorPresets = () => {
        const presets = [
            { name_en: 'Midnight Black', name_ar: 'أسود ليلي', hex: '#111827' },
            { name_en: 'Silver White', name_ar: 'فضي أبيض', hex: '#f3f4f6' },
            { name_en: 'Titanium Blue', name_ar: 'أزرق تيتانيوم', hex: '#1e3a8a' },
            { name_en: 'Desert Gold', name_ar: 'ذهبي صحراوي', hex: '#d97706' },
        ];
        const newColors = [...variants.colors];
        presets.forEach((p) => {
            const slug = p.name_en.toLowerCase().replace(/[^a-z0-9]+/g, '-');
            if (!newColors.some((c) => c.value === slug)) {
                newColors.push({ ...p, value: slug, image: '' });
            }
        });
        onChangeVariants({ ...variants, colors: newColors });
    };

    // --- Configuration / Storage Handling ---
    const addConfiguration = (nameEn = '', nameAr = '', priceDiff: number | string = 0) => {
        const slug = nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `config-${Date.now()}`;
        const newConfigs = [
            ...variants.configurations,
            {
                name_en: nameEn,
                name_ar: nameAr || nameEn,
                value: slug,
                price_diff: priceDiff,
            },
        ];
        onChangeVariants({ ...variants, configurations: newConfigs });
    };

    const updateConfiguration = (index: number, updates: Partial<OptionVariantItem>) => {
        const updated = [...variants.configurations];
        updated[index] = { ...updated[index], ...updates };
        onChangeVariants({ ...variants, configurations: updated });
    };

    const removeConfiguration = (index: number) => {
        const updated = variants.configurations.filter((_, i) => i !== index);
        onChangeVariants({ ...variants, configurations: updated });
    };

    const addStoragePresets = () => {
        const presets = [
            { name_en: '128 GB', name_ar: '128 جيجابايت', price_diff: 0 },
            { name_en: '256 GB', name_ar: '256 جيجابايت', price_diff: 100 },
            { name_en: '512 GB', name_ar: '512 جيجابايت', price_diff: 200 },
            { name_en: '1 TB', name_ar: '1 تيرابايت', price_diff: 400 },
        ];
        const newConfigs = [...variants.configurations];
        presets.forEach((p) => {
            const slug = p.name_en.toLowerCase().replace(/[^a-z0-9]+/g, '-');
            if (!newConfigs.some((c) => c.value === slug)) {
                newConfigs.push({ ...p, value: slug });
            }
        });
        onChangeVariants({ ...variants, configurations: newConfigs });
    };

    // --- Sizes Handling ---
    const addSize = (nameEn = '', nameAr = '', priceDiff: number | string = 0) => {
        const slug = nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `size-${Date.now()}`;
        const newSizes = [
            ...variants.sizes,
            {
                name_en: nameEn,
                name_ar: nameAr || nameEn,
                value: slug,
                price_diff: priceDiff,
            },
        ];
        onChangeVariants({ ...variants, sizes: newSizes });
    };

    const updateSize = (index: number, updates: Partial<OptionVariantItem>) => {
        const updated = [...variants.sizes];
        updated[index] = { ...updated[index], ...updates };
        onChangeVariants({ ...variants, sizes: updated });
    };

    const removeSize = (index: number) => {
        const updated = variants.sizes.filter((_, i) => i !== index);
        onChangeVariants({ ...variants, sizes: updated });
    };

    const addSizePresets = () => {
        const presets = [
            { name_en: 'Small (S)', name_ar: 'صغير (S)', price_diff: 0 },
            { name_en: 'Medium (M)', name_ar: 'متوسط (M)', price_diff: 0 },
            { name_en: 'Large (L)', name_ar: 'كبير (L)', price_diff: 0 },
            { name_en: 'Extra Large (XL)', name_ar: 'كبير جداً (XL)', price_diff: 10 },
        ];
        const newSizes = [...variants.sizes];
        presets.forEach((p) => {
            const slug = p.name_en.toLowerCase().replace(/[^a-z0-9]+/g, '-');
            if (!newSizes.some((s) => s.value === slug)) {
                newSizes.push({ ...p, value: slug });
            }
        });
        onChangeVariants({ ...variants, sizes: newSizes });
    };

    return (
        <div className="space-y-6 pt-2">
            {/* 1. Multiple Photos Gallery */}
            <div className="rounded-2xl border border-border/80 bg-card p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                        <Label className="text-sm font-bold text-foreground flex items-center gap-1.5">
                            <ImageIcon className="size-4 text-primary" />
                            <span>{isRtl ? `معرض صور المنتج (${galleryImages.length} صور)` : `Product Photo Gallery (${galleryImages.length} photos)`}</span>
                        </Label>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                            {isRtl
                                ? 'رفع صور متعددة للمنتج. يمكنك تحديد صورة كغلاف رئيسي وتعيين الصور لخيارات ألوان معينة.'
                                : 'Upload multiple photos. Mark one as Primary Cover and assign photos to specific color options.'}
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <input
                            ref={fileInputRef}
                            type="file"
                            multiple
                            accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                            className="hidden"
                            onChange={(e) => e.target.files && handleFilesSelected(e.target.files)}
                        />
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploading}
                            className="h-8 text-xs font-semibold gap-1.5 rounded-xl cursor-pointer"
                        >
                            {uploading ? (
                                <Loader2 className="size-3.5 animate-spin text-primary" />
                            ) : (
                                <Upload className="size-3.5 text-primary" />
                            )}
                            <span>{uploading ? (isRtl ? 'جاري الرفع...' : 'Uploading...') : (isRtl ? 'رفع صور' : 'Upload Photos')}</span>
                        </Button>

                        <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setUrlInputOpen(!urlInputOpen)}
                            className="h-8 text-xs text-muted-foreground hover:text-foreground gap-1 rounded-xl cursor-pointer"
                        >
                            <LinkIcon className="size-3" />
                            <span>{isRtl ? 'إضافة عبر الرابط' : 'Add via URL'}</span>
                        </Button>
                    </div>
                </div>

                {urlInputOpen && (
                    <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-xl">
                        <Input
                            type="url"
                            placeholder={isRtl ? 'https://images.unsplash.com/... أو رابط الصورة' : 'https://images.unsplash.com/... or image URL'}
                            value={manualUrl}
                            onChange={(e) => setManualUrl(e.target.value)}
                            className="h-8 text-xs bg-background"
                        />
                        <Button
                            type="button"
                            size="sm"
                            onClick={addManualUrl}
                            className="h-8 text-xs font-semibold"
                        >
                            {isRtl ? 'إضافة' : 'Add'}
                        </Button>
                    </div>
                )}

                {uploadError && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                        <AlertCircle className="size-3.5" />
                        <span>{uploadError}</span>
                    </p>
                )}

                {/* Uploaded Gallery Grid */}
                {galleryImages.length === 0 ? (
                    <div
                        onClick={() => !uploading && fileInputRef.current?.click()}
                        className="rounded-xl border-2 border-dashed border-border/80 p-6 text-center cursor-pointer hover:border-primary/50 hover:bg-muted/20 transition-colors"
                    >
                        <Upload className="size-8 text-muted-foreground/40 mx-auto mb-1.5" />
                        <p className="text-xs font-semibold text-foreground">{isRtl ? 'اضغط أو اسحب وأفلت صوراً متعددة للمنتج' : 'Click or drag & drop multiple product photos'}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{isRtl ? 'يدعم PNG، JPG، WEBP حتى 5 ميجابايت لكل صورة' : 'Supports PNG, JPG, WEBP up to 5MB each'}</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-1">
                        {galleryImages.map((img, index) => {
                            const isAssignedToColor = img.variant_color;
                            const matchedColor = variants.colors.find((c) => c.value === img.variant_color);

                            return (
                                <div
                                    key={index}
                                    className={`relative group rounded-xl border overflow-hidden p-2 flex flex-col justify-between space-y-2 transition-all ${
                                        img.is_primary
                                            ? 'border-primary ring-2 ring-primary/20 bg-primary/5'
                                            : 'border-border/80 bg-background hover:border-primary/40'
                                    }`}
                                >
                                    {/* Image Thumbnail */}
                                    <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-muted">
                                        <img
                                            src={img.image_path}
                                            alt={`Product Photo ${index + 1}`}
                                            className="w-full h-full object-cover"
                                        />

                                        {/* Primary Star Indicator */}
                                        {img.is_primary ? (
                                            <div className="absolute top-1.5 start-1.5 bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-md flex items-center gap-1 shadow-xs">
                                                <Star className="size-2.5 fill-current" />
                                                <span>{isRtl ? 'رئيسية' : 'Primary'}</span>
                                            </div>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => setPrimaryImage(index)}
                                                className="absolute top-1.5 start-1.5 bg-background/90 hover:bg-primary hover:text-primary-foreground text-[10px] font-semibold px-1.5 py-0.5 rounded-md opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity shadow-xs cursor-pointer"
                                                title={isRtl ? 'تعيين كصورة غلاف رئيسية' : 'Make this the primary cover image'}
                                            >
                                                {isRtl ? 'تعيين كرئيسية' : 'Set Primary'}
                                            </button>
                                        )}

                                        {/* Delete Button */}
                                        <button
                                            type="button"
                                            onClick={() => removeImage(index)}
                                            className="absolute top-1.5 end-1.5 size-6 rounded-md bg-destructive/90 text-white flex items-center justify-center opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-destructive shadow-xs cursor-pointer"
                                            title={isRtl ? 'حذف الصورة' : 'Remove photo'}
                                        >
                                            <Trash2 className="size-3" />
                                        </button>
                                    </div>

                                    {/* Color Assignment Selector */}
                                    <div className="space-y-1">
                                        <Label className="text-[10px] text-muted-foreground flex items-center gap-1">
                                            <Palette className="size-2.5" />
                                            <span>{isRtl ? 'ربط بلون محدد:' : 'Assign to Color:'}</span>
                                        </Label>
                                        <select
                                            value={img.variant_color || ''}
                                            onChange={(e) => assignImageToColor(index, e.target.value)}
                                            className="w-full text-[11px] rounded-lg border border-input bg-background p-1.5 focus:outline-none focus:ring-1 focus:ring-ring font-medium"
                                        >
                                            <option value="">{isRtl ? 'صورة عامة (لكافة الألوان)' : 'General photo (All colors)'}</option>
                                            {variants.colors.map((c) => (
                                                <option key={c.value} value={c.value}>
                                                    {isRtl ? (c.name_ar || c.name_en) : c.name_en} {c.name_ar && !isRtl ? `(${c.name_ar})` : ''}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* 2. Options & Variants Manager */}
            <div className="rounded-2xl border border-border/80 bg-card p-4 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/70 pb-3">
                    <div>
                        <Label className="text-sm font-bold text-foreground flex items-center gap-1.5">
                            <Sparkles className="size-4 text-primary" />
                            <span>{isRtl ? 'خيارات ومواصفات المنتج (الألوان، السعة، المقاسات)' : 'Product Options & Variants (Colors, Storage, Sizes)'}</span>
                        </Label>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                            {isRtl
                                ? 'يمكن للمشترين اختيار هذه الخيارات مباشرة. واختيار اللون يغير صورة المنتج في المتجر!'
                                : 'Customers on the storefront can select these options in real time. Selecting a color switches the product image!'}
                        </p>
                    </div>

                    {/* Navigation Tabs */}
                    <div className="flex flex-wrap items-center gap-1 bg-muted/60 p-1 rounded-xl">
                        <button
                            type="button"
                            onClick={() => setActiveTab('colors')}
                            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                                activeTab === 'colors'
                                    ? 'bg-background text-foreground shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <Palette className="size-3.5 text-primary" />
                            <span>{isRtl ? `الألوان (${variants.colors.length})` : `Colors (${variants.colors.length})`}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('configurations')}
                            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                                activeTab === 'configurations'
                                    ? 'bg-background text-foreground shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <HardDrive className="size-3.5 text-primary" />
                            <span>{isRtl ? `السعة والمواصفات (${variants.configurations.length})` : `Storage & Specs (${variants.configurations.length})`}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('sizes')}
                            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                                activeTab === 'sizes'
                                    ? 'bg-background text-foreground shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <Ruler className="size-3.5 text-primary" />
                            <span>{isRtl ? `المقاسات (${variants.sizes.length})` : `Sizes (${variants.sizes.length})`}</span>
                        </button>
                    </div>
                </div>

                {/* TAB 1: COLORS */}
                {activeTab === 'colors' && (
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <Button
                                type="button"
                                size="sm"
                                onClick={() => addColor('New Color', 'لون جديد', '#111827')}
                                className="gap-1.5 font-bold rounded-xl"
                            >
                                <Plus className="size-3.5" />
                                <span>{isRtl ? 'إضافة خيار لون' : 'Add Color Option'}</span>
                            </Button>

                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={addPhoneColorPresets}
                                className="text-xs gap-1.5 rounded-xl border-dashed"
                            >
                                <Sparkles className="size-3 text-amber-500" />
                                <span>{isRtl ? '+ إضافة ألوان الهواتف الشائعة' : '+ Add Common Phone Colors'}</span>
                            </Button>
                        </div>

                        {variants.colors.length === 0 ? (
                            <div className="p-6 text-center rounded-xl border border-dashed border-border/80 bg-muted/10">
                                <Palette className="size-6 text-muted-foreground/40 mx-auto mb-1" />
                                <p className="text-xs text-muted-foreground">
                                    {isRtl
                                        ? 'لم تتم إضافة خيارات ألوان. اضغط على "إضافة خيار لون" أو الألوان الجاهزة لتفعيل تبديل الألوان.'
                                        : 'No color options added. Click "Add Color Option" or presets to enable color switching.'}
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {variants.colors.map((color, index) => (
                                    <div
                                        key={index}
                                        className="p-3 rounded-xl border border-border/70 bg-background/50 flex flex-col md:flex-row md:items-center gap-3"
                                    >
                                        {/* Color Picker Swatch */}
                                        <div className="flex items-center gap-2 shrink-0">
                                            <input
                                                type="color"
                                                value={color.hex || '#000000'}
                                                onChange={(e) => updateColor(index, { hex: e.target.value })}
                                                className="size-8 rounded-lg cursor-pointer border border-border/80 bg-transparent p-0"
                                                title={isRtl ? 'اختر رمز اللون' : 'Choose color hex'}
                                            />
                                            <Input
                                                value={color.hex || '#000000'}
                                                onChange={(e) => updateColor(index, { hex: e.target.value })}
                                                className="w-20 h-8 text-xs font-mono"
                                                placeholder="#HEX"
                                            />
                                        </div>

                                        {/* English Name */}
                                        <div className="flex-1 min-w-[120px]">
                                            <Label className="text-[10px] text-muted-foreground">{isRtl ? 'اسم اللون (بالإنجليزية)' : 'Color Name (EN)'}</Label>
                                            <Input
                                                value={color.name_en}
                                                onChange={(e) => updateColor(index, { name_en: e.target.value })}
                                                placeholder="e.g. Midnight Black"
                                                className="h-8 text-xs"
                                                required
                                            />
                                        </div>

                                        {/* Arabic Name */}
                                        <div className="flex-1 min-w-[120px]">
                                            <Label className="text-[10px] text-muted-foreground">{isRtl ? 'اسم اللون (بالعربية)' : 'اسم اللون (بالعربية)'}</Label>
                                            <Input
                                                value={color.name_ar}
                                                dir="rtl"
                                                onChange={(e) => updateColor(index, { name_ar: e.target.value })}
                                                placeholder="مثال: أسود ليلي"
                                                className="h-8 text-xs font-arabic"
                                                required
                                            />
                                        </div>

                                        {/* Assigned Image Selector */}
                                        <div className="flex-1 min-w-[160px]">
                                            <Label className="text-[10px] text-muted-foreground flex items-center gap-1">
                                                <ImageIcon className="size-2.5 text-primary" />
                                                <span>{isRtl ? 'الصورة المعروضة عند اختيار هذا اللون' : 'Photo to show when selected'}</span>
                                            </Label>
                                            <select
                                                value={color.image || ''}
                                                onChange={(e) => updateColor(index, { image: e.target.value })}
                                                className="w-full h-8 text-xs rounded-md border border-input bg-background px-2 focus:outline-none focus:ring-1 focus:ring-ring font-medium"
                                            >
                                                <option value="">{isRtl ? 'بدون صورة محددة (الإبقاء على الحالية)' : 'No specific photo (keep current)'}</option>
                                                {galleryImages.map((img, imgIdx) => (
                                                    <option key={imgIdx} value={img.image_path}>
                                                        {isRtl ? `صورة المعرض #${imgIdx + 1}` : `Gallery Photo #${imgIdx + 1}`} {img.is_primary ? (isRtl ? '(رئيسية)' : '(Primary)') : ''}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        {/* Photo Preview Thumbnail */}
                                        {color.image && (
                                            <div className="size-8 rounded-lg overflow-hidden border border-primary/40 shrink-0 shadow-xs" title={isRtl ? 'صورة اللون المحددة' : 'Assigned color photo'}>
                                                <img src={color.image} alt={color.name_en} className="w-full h-full object-cover" />
                                            </div>
                                        )}

                                        {/* Delete Color */}
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => removeColor(index)}
                                            className="h-8 px-2 text-destructive hover:bg-destructive/10 shrink-0 cursor-pointer"
                                            title={isRtl ? 'حذف اللون' : 'Delete color'}
                                        >
                                            <Trash2 className="size-3.5" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* TAB 2: CONFIGURATIONS / STORAGE */}
                {activeTab === 'configurations' && (
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <Button
                                type="button"
                                size="sm"
                                onClick={() => addConfiguration('128 GB', '128 جيجابايت', 0)}
                                className="gap-1.5 font-bold rounded-xl"
                            >
                                <Plus className="size-3.5" />
                                <span>{isRtl ? 'إضافة سعة / مواصفة' : 'Add Configuration / Storage'}</span>
                            </Button>

                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={addStoragePresets}
                                className="text-xs gap-1.5 rounded-xl border-dashed"
                            >
                                <Sparkles className="size-3 text-amber-500" />
                                <span>{isRtl ? '+ إضافة سعات الهواتف الشائعة (128GB, 256GB, 512GB, 1TB)' : '+ Add Common Storage Presets (128GB, 256GB, 512GB, 1TB)'}</span>
                            </Button>
                        </div>

                        {variants.configurations.length === 0 ? (
                            <div className="p-6 text-center rounded-xl border border-dashed border-border/80 bg-muted/10">
                                <HardDrive className="size-6 text-muted-foreground/40 mx-auto mb-1" />
                                <p className="text-xs text-muted-foreground">
                                    {isRtl
                                        ? 'لم تتم إضافة خيارات سعة تخزينية. اضغط على "إضافة سعة" لتوفير خيارات سعة مختلفة للمنتج.'
                                        : 'No storage/configuration options added. Click "Add Configuration" or presets to offer storage sizes.'}
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {variants.configurations.map((cfg, index) => (
                                    <div
                                        key={index}
                                        className="p-3 rounded-xl border border-border/70 bg-background/50 flex flex-col md:flex-row md:items-center gap-3"
                                    >
                                        <div className="flex-1">
                                            <Label className="text-[10px] text-muted-foreground">{isRtl ? 'اسم الخيار (بالإنجليزية)' : 'Option Label (EN)'}</Label>
                                            <Input
                                                value={cfg.name_en}
                                                onChange={(e) => updateConfiguration(index, { name_en: e.target.value })}
                                                placeholder="e.g. 256 GB"
                                                className="h-8 text-xs"
                                                required
                                            />
                                        </div>

                                        <div className="flex-1">
                                            <Label className="text-[10px] text-muted-foreground">{isRtl ? 'اسم الخيار (بالعربية)' : 'اسم الخيار (بالعربية)'}</Label>
                                            <Input
                                                value={cfg.name_ar}
                                                dir="rtl"
                                                onChange={(e) => updateConfiguration(index, { name_ar: e.target.value })}
                                                placeholder="مثال: 256 جيجابايت"
                                                className="h-8 text-xs font-arabic"
                                                required
                                            />
                                        </div>

                                        <div className="w-36">
                                            <Label className="text-[10px] text-muted-foreground">{isRtl ? 'فارق السعر (+)' : 'Price Modifier (+$)'}</Label>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                value={cfg.price_diff}
                                                onChange={(e) => updateConfiguration(index, { price_diff: e.target.value })}
                                                placeholder="0.00"
                                                className="h-8 text-xs"
                                            />
                                        </div>

                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => removeConfiguration(index)}
                                            className="h-8 px-2 text-destructive hover:bg-destructive/10 shrink-0 self-end md:self-auto cursor-pointer"
                                            title={isRtl ? 'حذف الخيار' : 'Delete option'}
                                        >
                                            <Trash2 className="size-3.5" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* TAB 3: SIZES */}
                {activeTab === 'sizes' && (
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <Button
                                type="button"
                                size="sm"
                                onClick={() => addSize('Medium', 'متوسط', 0)}
                                className="gap-1.5 font-bold rounded-xl"
                            >
                                <Plus className="size-3.5" />
                                <span>{isRtl ? 'إضافة خيار مقاس' : 'Add Size Option'}</span>
                            </Button>

                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={addSizePresets}
                                className="text-xs gap-1.5 rounded-xl border-dashed"
                            >
                                <Sparkles className="size-3 text-amber-500" />
                                <span>{isRtl ? '+ إضافة المقاسات الشائعة (S, M, L, XL)' : '+ Add Common Sizes (S, M, L, XL)'}</span>
                            </Button>
                        </div>

                        {variants.sizes.length === 0 ? (
                            <div className="p-6 text-center rounded-xl border border-dashed border-border/80 bg-muted/10">
                                <Ruler className="size-6 text-muted-foreground/40 mx-auto mb-1" />
                                <p className="text-xs text-muted-foreground">
                                    {isRtl
                                        ? 'لم تتم إضافة خيارات مقاسات. اضغط على "إضافة خيار مقاس" أو المقاسات الجاهزة لمنتجات الملابس والأبعاد.'
                                        : 'No size options added. Click "Add Size Option" or presets to provide apparel/dimensions sizes.'}
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {variants.sizes.map((size, index) => (
                                    <div
                                        key={index}
                                        className="p-3 rounded-xl border border-border/70 bg-background/50 flex flex-col md:flex-row md:items-center gap-3"
                                    >
                                        <div className="flex-1">
                                            <Label className="text-[10px] text-muted-foreground">{isRtl ? 'اسم المقاس (بالإنجليزية)' : 'Size Label (EN)'}</Label>
                                            <Input
                                                value={size.name_en}
                                                onChange={(e) => updateSize(index, { name_en: e.target.value })}
                                                placeholder="e.g. Medium (M)"
                                                className="h-8 text-xs"
                                                required
                                            />
                                        </div>

                                        <div className="flex-1">
                                            <Label className="text-[10px] text-muted-foreground">{isRtl ? 'المقاس (بالعربية)' : 'المقاس (بالعربية)'}</Label>
                                            <Input
                                                value={size.name_ar}
                                                dir="rtl"
                                                onChange={(e) => updateSize(index, { name_ar: e.target.value })}
                                                placeholder="مثال: متوسط"
                                                className="h-8 text-xs font-arabic"
                                                required
                                            />
                                        </div>

                                        <div className="w-36">
                                            <Label className="text-[10px] text-muted-foreground">{isRtl ? 'فارق السعر (+)' : 'Price Modifier (+$)'}</Label>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                value={size.price_diff}
                                                onChange={(e) => updateSize(index, { price_diff: e.target.value })}
                                                placeholder="0.00"
                                                className="h-8 text-xs"
                                            />
                                        </div>

                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => removeSize(index)}
                                            className="h-8 px-2 text-destructive hover:bg-destructive/10 shrink-0 self-end md:self-auto cursor-pointer"
                                            title={isRtl ? 'حذف المقاس' : 'Delete size'}
                                        >
                                            <Trash2 className="size-3.5" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
