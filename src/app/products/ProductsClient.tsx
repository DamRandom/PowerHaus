'use client';

import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { Product } from '@/types';
import ProductCard from '@/components/product/ProductCard';

interface Props {
  products: Product[];
  categories: string[];
}

/**
 * Componente cliente para el catálogo de productos.
 * Gestiona el estado de filtrado por categoría.
 */
export default function ProductsClient({ products, categories }: Props) {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [navHidden, setNavHidden] = useState(false);
  const lastScrollY = useRef(0);

  const handleScroll = useCallback(() => {
    const currentScrollY = window.scrollY;
    if (currentScrollY > lastScrollY.current && currentScrollY > 200) {
      setNavHidden(true);
    } else {
      setNavHidden(false);
    }
    lastScrollY.current = currentScrollY;
  }, []);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  const filtered = useMemo(() => {
    if (!activeCategory) return products;
    return products.filter((p) => p.organization.category === activeCategory);
  }, [products, activeCategory]);

  return (
    <div>
      {/* Page header */}
      <div
        style={{
          padding: '5rem 0 4rem',
          textAlign: 'center',
          borderBottom: '1px solid var(--color-border)',
          backgroundColor: 'var(--color-bg-subtle)',
        }}
      >
        <div className="container">
          <h1 style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)', marginBottom: '1rem' }}>
            Catálogo.
          </h1>
          <p
            style={{
              fontFamily: 'var(--font-serif)',
              fontStyle: 'italic',
              fontSize: '1.0625rem',
              color: 'var(--color-text-muted)',
              maxWidth: '500px',
              margin: '0 auto',
            }}
          >
            Nuestra colección completa de artículos para el hogar.
          </p>
        </div>
      </div>

      {/* Filter bar */}
      <div
        style={{
          borderBottom: '1px solid var(--color-border)',
          position: 'sticky',
          top: navHidden ? '0px' : 'var(--navbar-height)',
          backgroundColor: 'var(--color-bg)',
          zIndex: 10,
          transition: 'top 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <div
          className="container"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0',
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          {/* "Todos" button */}
          <FilterButton
            label="Todos"
            count={products.length}
            active={activeCategory === null}
            onClick={() => setActiveCategory(null)}
          />
          {/* Category buttons */}
          {categories.map((cat) => (
            <FilterButton
              key={cat}
              label={cat}
              count={products.filter((p) => p.organization.category === cat).length}
              active={activeCategory === cat}
              onClick={() => setActiveCategory(cat)}
            />
          ))}

          <span
            style={{
              marginLeft: 'auto',
              fontSize: '0.75rem',
              color: 'var(--color-text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              whiteSpace: 'nowrap',
              paddingRight: '1rem',
            }}
          >
            {filtered.length} artículo{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length > 0 ? (
        <div className="container" style={{ padding: '4rem var(--container-pad) 8rem' }}>
          <div className="product-grid">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      ) : (
        <div
          style={{
            padding: '8rem 0',
            textAlign: 'center',
            color: 'var(--color-text-muted)',
          }}
        >
          <p style={{ fontSize: '1rem' }}>
            No hay productos en esta categoría.
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Sub-component ──────────────────────────────────────────────
interface FilterButtonProps {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}

function FilterButton({ label, count, active, onClick }: FilterButtonProps) {
  return (
    <button
      onClick={onClick}
      style={{
        background: 'none',
        border: 'none',
        borderBottom: active ? '2px solid var(--color-text)' : '2px solid transparent',
        padding: '1.25rem 1.5rem',
        fontSize: '0.8rem',
        textTransform: 'uppercase',
        letterSpacing: '0.06em',
        cursor: 'pointer',
        whiteSpace: 'nowrap',
        color: active ? 'var(--color-text)' : 'var(--color-text-muted)',
        transition: 'all 0.2s ease',
        marginBottom: '-1px', // Overlap border-bottom of parent
      }}
    >
      {label}
      <span
        style={{
          marginLeft: '0.5rem',
          fontSize: '0.65rem',
          color: active ? 'var(--color-accent)' : 'var(--color-text-muted)',
        }}
      >
        ({count})
      </span>
    </button>
  );
}
