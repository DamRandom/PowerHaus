'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Product } from '@/types';
import { useCart } from '@/context/CartContext';
import Spinner from '@/components/ui/Spinner';
import styles from './ProductDetail.module.css';

interface Props {
  product: Product;
}

/**
 * Componente cliente para el detalle del producto.
 * Gestiona la cantidad seleccionada y la acción de añadir al carrito.
 */
export default function ProductDetailClient({ product }: Props) {
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const outOfStock = product.inventory.stock === 0;

  const handleAddToCart = async () => {
    if (adding || outOfStock) return;
    setAdding(true);
    await new Promise((r) => setTimeout(r, 400)); // Simulate micro-latency
    addToCart(product, quantity);
    setAdding(false);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className={styles.container}>
      {/* ── Left: Image ────────────────────────────────────── */}
      <div className={styles.imageSection}>
        <Image
          src={product.media.mainImage}
          alt={product.core.name}
          fill
          style={{ objectFit: 'cover', objectPosition: 'center' }}
          priority
          sizes="50vw"
        />
      </div>

      {/* ── Right: Info ─────────────────────────────────────── */}
      <div className={styles.infoSection}>
        {/* Back link */}
        <Link
          href="/products"
          style={{
            fontSize: '0.75rem',
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            color: 'var(--color-text-muted)',
            marginBottom: '3rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
          }}
        >
          ← Volver al Archivo
        </Link>

        {/* Category */}
        <span
          style={{
            fontSize: '0.65rem',
            textTransform: 'uppercase',
            letterSpacing: '0.15em',
            color: 'var(--color-accent)',
            marginBottom: '1rem',
          }}
        >
          {product.organization.category}
        </span>

        {/* Name */}
        <h1
          style={{
            fontSize: 'clamp(1.75rem, 3vw, 2.75rem)',
            lineHeight: 1.15,
            marginBottom: '1.25rem',
          }}
        >
          {product.core.name}
        </h1>

        {/* Price */}
        <p
          style={{
            fontSize: '1.375rem',
            color: outOfStock ? 'var(--color-text-muted)' : 'var(--color-text)',
            marginBottom: '2.5rem',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {outOfStock ? 'Agotado' : `$${product.pricing.price.toFixed(2)}`}
        </p>

        {/* Description */}
        <p
          style={{
            fontSize: '1rem',
            color: 'var(--color-text-muted)',
            lineHeight: 1.8,
            marginBottom: '3rem',
            maxWidth: '480px',
          }}
        >
          {product.core.description}
        </p>

        {/* Attributes (if any) */}
        {product.specifications && Object.keys(product.specifications).length > 0 && (
          <div
            style={{
              borderTop: '1px solid var(--color-border)',
              borderBottom: '1px solid var(--color-border)',
              padding: '1.5rem 0',
              marginBottom: '2.5rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
            }}
          >
            {Object.entries(product.specifications).map(([key, val]) => {
              if (key === 'dimensions' || typeof val === 'object') return null; // Simplified for MVP
              return (
                <div key={key} style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', textTransform: 'capitalize' }}>
                    {key}
                  </span>
                  <span style={{ fontSize: '0.8125rem' }}>{String(val)}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* Quantity selector */}
        {!outOfStock && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
            <label style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--color-text-muted)' }}>
              Cantidad
            </label>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                border: '1px solid var(--color-border)',
                padding: '0.5rem 1rem',
              }}
            >
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Disminuir"
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.125rem', lineHeight: 1, color: 'var(--color-text)' }}
              >
                −
              </button>
              <span style={{ fontSize: '0.9375rem', minWidth: '1.5rem', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>
                {quantity}
              </span>
              <button
                onClick={() => setQuantity((q) => Math.min(product.inventory.stock, q + 1))}
                aria-label="Aumentar"
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.125rem', lineHeight: 1, color: 'var(--color-text)' }}
              >
                +
              </button>
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
              {product.inventory.stock} disponibles
            </span>
          </div>
        )}

        {/* Add to cart */}
        <button
          onClick={handleAddToCart}
          disabled={adding || outOfStock}
          className="btn btn-primary"
          style={{ width: '100%', maxWidth: '400px', justifyContent: 'center', gap: '0.75rem' }}
        >
          {adding ? (
            <><Spinner size={16} color="currentColor" /> Añadiendo...</>
          ) : added ? (
            '✓ Añadido'
          ) : outOfStock ? (
            'Sin Stock'
          ) : (
            `Añadir al Carrito — $${(product.pricing.price * quantity).toFixed(2)}`
          )}
        </button>

        <div
          style={{
            marginTop: '3rem',
            paddingTop: '2rem',
            borderTop: '1px solid var(--color-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
          }}
        >
          {[
            { text: 'Envío gratuito en pedidos superiores a $150', href: '/shipping' },
            { text: '2 años de garantía limitada', href: '/warranty' },
            { text: 'Devoluciones en 30 días', href: '/returns' },
          ].map((item) => (
            <Link key={item.text} href={item.href} style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', textDecoration: 'underline' }}>
              — {item.text}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
