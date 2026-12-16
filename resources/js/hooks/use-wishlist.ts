import { useSyncExternalStore, useEffect } from 'react';
import { router, usePage } from '@inertiajs/react';

const STORAGE_KEY = 'mvstore_wishlist_ids_v1';
const listeners = new Set<() => void>();

let wishlistIds: number[] = [];

const getStoredWishlist = (): number[] => {
    if (typeof window === 'undefined') return [];
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        return stored ? JSON.parse(stored) : [];
    } catch {
        return [];
    }
};

const saveWishlist = (ids: number[]) => {
    wishlistIds = ids;
    if (typeof window !== 'undefined') {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
        } catch (e) {
            console.error('Failed to save wishlist to localStorage', e);
        }
    }
    listeners.forEach((l) => l());
};

const notify = () => listeners.forEach((l) => l());

if (typeof window !== 'undefined') {
    wishlistIds = getStoredWishlist();
}

const subscribe = (callback: () => void) => {
    listeners.add(callback);
    return () => listeners.delete(callback);
};

export function useWishlist() {
    const page = usePage();
    const serverIds = (page.props as any).wishlistProductIds as number[] | undefined;

    // Synchronize server-provided IDs with local store on mount/change
    useEffect(() => {
        if (Array.isArray(serverIds)) {
            const merged = Array.from(new Set([...wishlistIds, ...serverIds]));
            if (merged.length !== wishlistIds.length || serverIds.length !== wishlistIds.length) {
                // If user is authenticated, reflect server IDs
                if ((page.props as any).auth?.user) {
                    saveWishlist(serverIds);
                } else {
                    saveWishlist(merged);
                }
            }
        }
    }, [serverIds, page.props]);

    const ids = useSyncExternalStore(
        subscribe,
        () => wishlistIds,
        () => [],
    );

    const isInWishlist = (productId: number): boolean => {
        return ids.includes(productId);
    };

    const toggleWishlist = (productId: number) => {
        const prevIds = ids;
        const isPresent = ids.includes(productId);
        const nextIds = isPresent
            ? ids.filter((id) => id !== productId)
            : [...ids, productId];

        saveWishlist(nextIds);

        // Notify server in background, rolling back on failure
        router.post(
            `/wishlist/toggle/${productId}`,
            {},
            {
                preserveScroll: true,
                preserveState: true,
                onError: () => saveWishlist(prevIds),
            }
        );
    };

    const removeFromWishlist = (productId: number) => {
        const prevIds = ids;
        const nextIds = ids.filter((id) => id !== productId);
        saveWishlist(nextIds);

        router.delete(`/wishlist/${productId}`, {
            preserveScroll: true,
            preserveState: true,
            onError: () => saveWishlist(prevIds),
        });
    };

    const clearWishlist = () => {
        const prevIds = ids;
        saveWishlist([]);

        router.delete('/wishlist-clear', {
            preserveScroll: true,
            preserveState: true,
            onError: () => saveWishlist(prevIds),
        });
    };

    return {
        wishlistIds: ids,
        totalCount: ids.length,
        isInWishlist,
        toggleWishlist,
        removeFromWishlist,
        clearWishlist,
    };
}
