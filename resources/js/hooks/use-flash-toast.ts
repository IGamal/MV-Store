import { router } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import type { FlashToast } from '@/types/ui';

type SharedFlash = {
    toast?: FlashToast | null;
    error?: string | null;
    success?: string | null;
    status?: string | null;
};

function resolveFlashToast(flash?: SharedFlash | null): FlashToast | null {
    if (!flash) return null;
    if (flash.toast?.message) return flash.toast;
    if (flash.error) return { type: 'error', message: flash.error };
    if (flash.success) return { type: 'success', message: flash.success };
    if (flash.status) return { type: 'success', message: flash.status };
    return null;
}

export function useFlashToast(): void {
    const lastToastRef = useRef<{ key: string; at: number }>({ key: '', at: 0 });

    useEffect(() => {
        const showOnce = (data: FlashToast | null) => {
            if (!data?.message) return;
            const key = `${data.type}:${data.message}`;
            const now = Date.now();
            if (lastToastRef.current.key === key && now - lastToastRef.current.at < 400) {
                return;
            }
            lastToastRef.current = { key, at: now };
            toast[data.type](data.message);
        };

        const unsubFlash = router.on('flash', (event) => {
            const flash = (event as CustomEvent).detail?.flash as SharedFlash | undefined;
            showOnce(resolveFlashToast(flash));
        });

        const unsubSuccess = router.on('success', (event) => {
            const flash = (event as CustomEvent).detail?.page?.props?.flash as SharedFlash | undefined;
            showOnce(resolveFlashToast(flash));
        });

        return () => {
            unsubFlash();
            unsubSuccess();
        };
    }, []);
}
