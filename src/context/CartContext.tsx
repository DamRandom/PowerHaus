/**
 * ============================================================
 * CART CONTEXT
 * ============================================================
 * Gestiona el estado global del carrito con persistencia en localStorage.
 * Usa `useSyncExternalStore` para hidratación SSR segura sin efectos síncronos.
 */
'use client';

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useSyncExternalStore,
} from 'react';
import { MotionConfig } from 'framer-motion';
import { CartItem, CartContextType, Product } from '@/types';

const CartContext = createContext<CartContextType | undefined>(undefined);

// v3: catálogo de electrodomésticos conectado a Fase 2 (PEN)
const CART_STORAGE_KEY = 'ph_cart_v3';
const EMPTY_CART: CartItem[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedItems: CartItem[] = EMPTY_CART;

function emitChange() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const handleStorage = (e: StorageEvent) => {
    if (e.key === CART_STORAGE_KEY) {
      emitChange();
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', handleStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', handleStorage);
    }
  };
}

function getSnapshot(): CartItem[] {
  if (typeof window === 'undefined') return EMPTY_CART;
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw === cachedRaw) return cachedItems;
    cachedRaw = raw;
    if (!raw) {
      cachedItems = EMPTY_CART;
      return cachedItems;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedItems = EMPTY_CART;
      return cachedItems;
    }
    cachedItems = parsed.filter(
      (item): item is CartItem =>
        Boolean(item?.product?.id) &&
        typeof item.product.price === 'number' &&
        item.product.currency === 'PEN' &&
        typeof item.quantity === 'number' &&
        item.quantity > 0
    );
    return cachedItems;
  } catch {
    try {
      window.localStorage.removeItem(CART_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    cachedRaw = null;
    cachedItems = EMPTY_CART;
    return cachedItems;
  }
}

function getServerSnapshot(): CartItem[] {
  return EMPTY_CART;
}

function writeCart(nextItems: CartItem[]) {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(nextItems);
    window.localStorage.setItem(CART_STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedItems = nextItems;
  } catch {
    cachedItems = nextItems;
  }
  emitChange();
}

function clampQuantity(product: Product, requested: number): number {
  const maxAvailable = Math.max(0, product.availableStock);
  return Math.min(Math.max(1, requested), maxAvailable);
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const addToCart = useCallback((product: Product, quantity = 1) => {
    if (product.availableStock <= 0) {
      return;
    }
    const current = getSnapshot();
    const existing = current.find((i) => i.product.id === product.id);
    const nextItems = existing
      ? current.map((i) =>
          i.product.id === product.id
            ? { ...i, product, quantity: clampQuantity(product, i.quantity + quantity) }
            : i
        )
      : [...current, { product, quantity: clampQuantity(product, quantity) }];

    writeCart(nextItems);
    setIsCartOpen(true);
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    const current = getSnapshot();
    writeCart(current.filter((i) => i.product.id !== productId));
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    const current = getSnapshot();
    if (quantity <= 0) {
      writeCart(current.filter((i) => i.product.id !== productId));
      return;
    }
    const nextItems = current.map((i) =>
      i.product.id === productId
        ? { ...i, quantity: clampQuantity(i.product, quantity) }
        : i
    );
    writeCart(nextItems);
  }, []);

  const clearCart = useCallback(() => {
    writeCart([]);
  }, []);

  const cartTotal = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + (item.product?.price ?? 0) * item.quantity,
        0
      ),
    [items]
  );

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const value = useMemo<CartContextType>(
    () => ({
      items,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      isCartOpen,
      setIsCartOpen,
      cartTotal,
      itemCount,
    }),
    [
      items,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      isCartOpen,
      cartTotal,
      itemCount,
    ]
  );

  return (
    <MotionConfig reducedMotion="user">
      <CartContext.Provider value={value}>{children}</CartContext.Provider>
    </MotionConfig>
  );
}

export function useCart(): CartContextType {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within a CartProvider');
  return ctx;
}
