'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Product } from '@/types';
import ProductCard from '@/components/product/ProductCard';
import { useScrollVisibility } from '@/hooks/useScrollDirection';
import styles from './ProductsClient.module.css';

interface Props {
  products: Product[];
  categories: string[];
  initialCategory?: string | null;
}

/**
 * Componente cliente para el catálogo de productos.
 * Gestiona el estado de filtrado por categoría sincronizado con la URL.
 */
export default function ProductsClient({
  products,
  categories,
  initialCategory = null,
}: Props) {
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState<string | null>(initialCategory);
  const { hidden: navHidden } = useScrollVisibility(12, 200);

  const handleCategoryChange = (category: string | null) => {
    setActiveCategory(category);
    const targetUrl = category
      ? `/products?category=${encodeURIComponent(category)}`
      : '/products';
    router.replace(targetUrl, { scroll: false });
  };

  const filtered = useMemo(() => {
    if (!activeCategory) return products;
    return products.filter((p) => p.categoryName === activeCategory);
  }, [products, activeCategory]);

  return (
    <div>
      {/* Page header */}
      <div className={styles.header}>
        <div className="container">
          <h1 className={styles.title}>Catálogo.</h1>
          <p className={styles.subtitle}>
            Nuestra colección de electrodomésticos premium para el hogar.
          </p>
        </div>
      </div>

      {/* Filter bar */}
      <div
        className={styles.filterBar}
        style={{ top: navHidden ? '0px' : 'var(--navbar-height)' }}
      >
        <div
          className={`container ${styles.filterInner}`}
          role="group"
          aria-label="Filtrar por categoría"
        >
          <FilterButton
            label="Todos"
            count={products.length}
            active={activeCategory === null}
            onClick={() => handleCategoryChange(null)}
          />
          {categories.map((cat) => (
            <FilterButton
              key={cat}
              label={cat}
              count={products.filter((p) => p.categoryName === cat).length}
              active={activeCategory === cat}
              onClick={() => handleCategoryChange(cat)}
            />
          ))}

          <span className={styles.countLabel} aria-live="polite">
            {filtered.length} {filtered.length === 1 ? 'artículo' : 'artículos'}
          </span>
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length > 0 ? (
        <div className={`container ${styles.gridWrapper}`}>
          <div className="product-grid">
            {filtered.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                priority={index === 0}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className={styles.emptyState}>
          <p>No hay productos disponibles en esta categoría.</p>
        </div>
      )}
    </div>
  );
}

interface FilterButtonProps {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}

function FilterButton({ label, count, active, onClick }: FilterButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`${styles.filterBtn} ${active ? styles.filterBtnActive : ''}`}
    >
      {label}
      <span className={styles.filterCount}>({count})</span>
    </button>
  );
}
