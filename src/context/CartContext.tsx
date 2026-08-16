/**
 * ============================================================
 * CART CONTEXT
 * ============================================================
 * Gestiona el estado global del carrito. Persiste en localStorage.
 * Úsalo envolviendo la app con <CartProvider> en layout.tsx.
 *
 * Hook de consumo: `useCart()`
 * ============================================================
 */
"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { CartItem, CartContextType, Product } from '@/types';

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = 'ph_cart_v1';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  // Rehydrate cart from localStorage after mount
  useEffect(() => {
    setIsMounted(true);
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed: CartItem[] = JSON.parse(saved);
        // Guard: filter out any corrupted items missing required fields
        const valid = parsed.filter(
          (item) =>
            item?.product?.id &&
            typeof item.product.pricing?.price === 'number' &&
            typeof item.quantity === 'number'
        );
        setItems(valid);
      }
    } catch {
      // Silently discard corrupted cart data
      localStorage.removeItem(CART_STORAGE_KEY);
    }
  }, []);

  // Persist cart to localStorage on every change
  useEffect(() => {
    if (isMounted) {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    }
  }, [items, isMounted]);

  const addToCart = useCallback((product: Product, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: i.quantity + quantity }
            : i
        );
      }
      return [...prev, { product, quantity }];
    });
    setIsCartOpen(true);
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, quantity } : i))
    );
  }, [removeFromCart]);

  const clearCart = useCallback(() => setItems([]), []);

  const cartTotal = useMemo(() => items.reduce(
    (sum, item) => sum + (item.product?.pricing?.price ?? 0) * item.quantity,
    0
  ), [items]);

  const itemCount = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        isCartOpen,
        setIsCartOpen,
        cartTotal,
        itemCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

/**
 * Hook para consumir el contexto del carrito.
 * Debe usarse dentro de un componente envuelto por <CartProvider>.
 */
export function useCart(): CartContextType {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within a CartProvider');
  return ctx;
}
