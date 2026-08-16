'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { useCart } from '@/context/CartContext';

/**
 * Slide-out cart drawer.
 * Activates when `isCartOpen === true` in CartContext.
 */
export default function CartDrawer() {
  const { isCartOpen, setIsCartOpen, items, updateQuantity, removeFromCart, cartTotal } =
    useCart();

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
            transition={{ duration: 0.3 }}
            onClick={() => setIsCartOpen(false)}
            aria-hidden="true"
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(255,255,255,0.75)',
              backdropFilter: 'blur(6px)',
              WebkitBackdropFilter: 'blur(6px)',
              zIndex: 100,
            }}
          />

          {/* Drawer panel */}
          <motion.aside
            key="drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Shopping Bag"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.4, ease: [0.25, 1, 0.5, 1] }}
            style={{
              position: 'fixed',
              top: 0,
              right: 0,
              bottom: 0,
              width: '100%',
              maxWidth: '460px',
              backgroundColor: 'var(--color-bg)',
              borderLeft: '1px solid var(--color-border)',
              zIndex: 101,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: '2rem',
                borderBottom: '1px solid var(--color-border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <h2
                style={{
                  fontSize: '0.75rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  fontFamily: 'var(--font-sans)',
                  fontWeight: 500,
                }}
              >
                Shopping Bag
              </h2>
              <button
                onClick={() => setIsCartOpen(false)}
                className="btn btn-ghost"
                style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}
              >
                Close
              </button>
            </div>

            {/* Items list */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '2rem' }}>
              {items.length === 0 ? (
                <div style={{ textAlign: 'center', paddingTop: '4rem' }}>
                  <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem', fontSize: '0.9375rem' }}>
                    Your bag is empty.
                  </p>
                  <button onClick={() => setIsCartOpen(false)} className="btn btn-outline">
                    Explore Catalog
                  </button>
                </div>
              ) : (
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                  {items.map((item) => (
                    <li key={item.product.id} style={{ display: 'flex', gap: '1.5rem' }}>
                      {/* Thumbnail */}
                      <div
                        style={{
                          width: '80px',
                          height: '100px',
                          position: 'relative',
                          flexShrink: 0,
                          backgroundColor: 'var(--color-bg-subtle)',
                        }}
                      >
                        <Image
                          src={item.product.media.mainImage}
                          alt={item.product.core.name}
                          fill
                          style={{ objectFit: 'cover' }}
                          sizes="80px"
                        />
                      </div>

                      {/* Info */}
                      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                        <div>
                          <p style={{ fontSize: '0.9375rem', lineHeight: 1.4 }}>{item.product.core.name}</p>
                          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                            ${item.product.pricing.price.toFixed(2)}
                          </p>
                        </div>
                        {/* Qty + Remove */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '1rem',
                              border: '1px solid var(--color-border)',
                              padding: '0.25rem 0.75rem',
                            }}
                          >
                            <button
                              onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                              aria-label="Decrease quantity"
                              style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem', lineHeight: 1, color: 'var(--color-text)' }}
                            >
                              −
                            </button>
                            <span style={{ fontSize: '0.875rem', minWidth: '1rem', textAlign: 'center' }}>
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                              aria-label="Increase quantity"
                              style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem', lineHeight: 1, color: 'var(--color-text)' }}
                            >
                              +
                            </button>
                          </div>
                          <button
                            onClick={() => removeFromCart(item.product.id)}
                            style={{
                              background: 'none',
                              border: 'none',
                              cursor: 'pointer',
                              fontSize: '0.75rem',
                              textTransform: 'uppercase',
                              letterSpacing: '0.05em',
                              textDecoration: 'underline',
                              color: 'var(--color-text-muted)',
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div style={{ padding: '2rem', borderTop: '1px solid var(--color-border)' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    marginBottom: '0.5rem',
                  }}
                >
                  <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--color-text-muted)' }}>
                    Subtotal
                  </span>
                  <span style={{ fontSize: '1.25rem' }}>${cartTotal.toFixed(2)}</span>
                </div>
                <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '1.5rem', textAlign: 'right' }}>
                  {cartTotal >= 150 ? 'Free shipping activated!' : `$${(150 - cartTotal).toFixed(2)} away from free shipping.`}
                </p>
                <Link href="/checkout" style={{ display: 'block' }}>
                  <button
                    className="btn btn-primary"
                    style={{ width: '100%' }}
                    onClick={() => setIsCartOpen(false)}
                  >
                    Proceed to Checkout
                  </button>
                </Link>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
