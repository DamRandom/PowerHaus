'use client';

import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { useCart } from '@/context/CartContext';
import { formatCurrency } from '@/lib/format';
import { STORE_CONFIG } from '@/config/store';
import styles from './CartDrawer.module.css';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

/**
 * Panel lateral de la bolsa de compras.
 * Implementa cierre con Escape, trampa de foco, restauración de foco y bloqueo de scroll.
 */
export default function CartDrawer() {
  const {
    isCartOpen,
    setIsCartOpen,
    items,
    updateQuantity,
    removeFromCart,
    cartTotal,
  } = useCart();

  const drawerRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isCartOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Mover foco al botón de cierre al abrir
    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 20);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsCartOpen(false);
        return;
      }

      if (e.key === 'Tab' && drawerRef.current) {
        const focusable = Array.from(
          drawerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus();
    };
  }, [isCartOpen, setIsCartOpen]);

  const freeThreshold = STORE_CONFIG.shipping.freeShippingThresholdPEN;
  const remainingForFreeShipping = Math.max(0, freeThreshold - cartTotal);

  return (
    <AnimatePresence>
      {isCartOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setIsCartOpen(false)}
            aria-hidden="true"
            className={styles.backdrop}
          />

          {/* Drawer panel */}
          <motion.aside
            ref={drawerRef}
            key="drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-drawer-title"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.35, ease: [0.25, 1, 0.5, 1] }}
            className={styles.drawer}
          >
            {/* Header */}
            <div className={styles.header}>
              <h2 id="cart-drawer-title" className={styles.title}>
                Bolsa de Compras
              </h2>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setIsCartOpen(false)}
                className={`btn btn-ghost ${styles.closeBtn}`}
                aria-label="Cerrar bolsa de compras"
              >
                Cerrar
              </button>
            </div>

            {/* Items list */}
            <div className={styles.body}>
              {items.length === 0 ? (
                <div className={styles.emptyState}>
                  <p className={styles.emptyText}>Tu bolsa está vacía.</p>
                  <Link
                    href="/products"
                    onClick={() => setIsCartOpen(false)}
                    className="btn btn-outline"
                  >
                    Explorar Catálogo
                  </Link>
                </div>
              ) : (
                <ul className={styles.itemList}>
                  {items.map((item) => {
                    const maxStock = Math.max(0, item.product.availableStock);
                    const atMaxStock = item.quantity >= maxStock;
                    const thumbSrc =
                      item.product.images[0] ?? '/products/appliances/refrigerator.svg';

                    return (
                      <li key={item.product.id} className={styles.itemRow}>
                        <div className={styles.thumb}>
                          <Image
                            src={thumbSrc}
                            alt={item.product.name}
                            fill
                            style={{ objectFit: 'cover' }}
                            sizes="80px"
                          />
                        </div>

                        <div className={styles.itemInfo}>
                          <div>
                            <Link
                              href={`/products/${item.product.slug}`}
                              onClick={() => setIsCartOpen(false)}
                              className={styles.itemName}
                            >
                              {item.product.name}
                            </Link>
                            <p className={styles.itemPrice}>
                              {formatCurrency(item.product.price)}
                            </p>
                          </div>

                          <div className={styles.itemActions}>
                            <div className={styles.qtyControl}>
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.product.id, item.quantity - 1)
                                }
                                aria-label={`Disminuir cantidad de ${item.product.name}`}
                                className={styles.qtyBtn}
                              >
                                −
                              </button>
                              <span className={styles.qtyValue} aria-live="polite">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.product.id, item.quantity + 1)
                                }
                                disabled={atMaxStock}
                                aria-label={`Aumentar cantidad de ${item.product.name}`}
                                className={styles.qtyBtn}
                              >
                                +
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeFromCart(item.product.id)}
                              aria-label={`Eliminar ${item.product.name} de la bolsa`}
                              className={styles.removeBtn}
                            >
                              Eliminar
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className={styles.footer}>
                <div className={styles.subtotalRow}>
                  <span className={styles.subtotalLabel}>Subtotal</span>
                  <span className={styles.subtotalValue}>
                    {formatCurrency(cartTotal)}
                  </span>
                </div>
                <p className={styles.shippingNote}>
                  {remainingForFreeShipping === 0
                    ? 'Envío estándar referencial sin costo aplicado.'
                    : `Te faltan ${formatCurrency(remainingForFreeShipping)} para envío referencial gratuito.`}
                </p>
                <Link
                  href="/checkout"
                  onClick={() => setIsCartOpen(false)}
                  className={`btn btn-primary ${styles.checkoutLink}`}
                >
                  Finalizar Compra
                </Link>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
