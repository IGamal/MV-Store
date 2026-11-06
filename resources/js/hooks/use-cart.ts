import { useSyncExternalStore } from 'react';

export interface CartItemData {
    id: number;
    name: Record<string, string>;
    price: number;
    compare_at_price?: number | null;
    quantity: number;
    image?: string | null;
    storeName?: Record<string, string>;
    sku?: string;
}

const STORAGE_KEY = 'mvstore_cart_v1';
const listeners = new Set<() => void>();

let cartItems: CartItemData[] = [];
let isCartDrawerOpen = false;

const getStoredCart = (): CartItemData[] => {
    if (typeof window === 'undefined') return [];
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        return stored ? JSON.parse(stored) : [];
    } catch {
        return [];
    }
};

const saveCart = (items: CartItemData[]) => {
    cartItems = items;
    if (typeof window !== 'undefined') {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
        } catch (e) {
            console.error('Failed to save cart to localStorage', e);
        }
    }
    listeners.forEach((l) => l());
};

const notify = () => listeners.forEach((l) => l());

// Initialize cart from localStorage on script evaluation
if (typeof window !== 'undefined') {
    cartItems = getStoredCart();
}

const subscribe = (callback: () => void) => {
    listeners.add(callback);
    return () => listeners.delete(callback);
};

export function useCart() {
    const items = useSyncExternalStore(
        subscribe,
        () => cartItems,
        () => [],
    );

    const isOpen = useSyncExternalStore(
        subscribe,
        () => isCartDrawerOpen,
        () => false,
    );

    const toggleCart = (open?: boolean) => {
        isCartDrawerOpen = open !== undefined ? open : !isCartDrawerOpen;
        notify();
    };

    const addItem = (product: {
        id: number;
        name: Record<string, string>;
        price: number | string;
        compare_at_price?: number | string | null;
        thumbnail?: string | null;
        images?: Array<{ image_path: string; is_primary?: boolean }>;
        store?: { name: Record<string, string> };
        sku?: string;
    }, quantity = 1) => {
        const priceNum = Number(product.price);
        const compareNum = product.compare_at_price ? Number(product.compare_at_price) : null;
        const img =
            product.thumbnail ||
            product.images?.find((i) => i.is_primary)?.image_path ||
            product.images?.[0]?.image_path ||
            null;

        const current = [...cartItems];
        const existingIndex = current.findIndex((item) => item.id === product.id);

        if (existingIndex > -1) {
            current[existingIndex].quantity += quantity;
        } else {
            current.push({
                id: product.id,
                name: product.name,
                price: priceNum,
                compare_at_price: compareNum,
                quantity,
                image: img,
                storeName: product.store?.name,
                sku: product.sku,
            });
        }

        saveCart(current);
        isCartDrawerOpen = true;
        notify();
    };

    const updateQuantity = (id: number, quantity: number) => {
        if (quantity <= 0) {
            removeItem(id);
            return;
        }
        const current = cartItems.map((item) =>
            item.id === id ? { ...item, quantity } : item
        );
        saveCart(current);
    };

    const removeItem = (id: number) => {
        const current = cartItems.filter((item) => item.id !== id);
        saveCart(current);
    };

    const clearCart = () => {
        saveCart([]);
    };

    const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    return {
        items,
        isOpen,
        toggleCart,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        totalCount,
        subtotal,
    };
}
