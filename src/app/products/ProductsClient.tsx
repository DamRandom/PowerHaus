'use client';

import React, { useState, useEffect, useTransition, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Product } from '@/types';
import { CatalogFilterOption } from '@/services/productService';
import { CatalogSortOption } from '@/server/application/validation/schemas';
import ProductCard from '@/components/product/ProductCard';
import { formatCurrency } from '@/lib/format';
import styles from './ProductsClient.module.css';

export interface CatalogQueryState {
  category: string;
  brand: string;
  inStock: boolean;
  minPrice: string;
  maxPrice: string;
  search: string;
  sort: CatalogSortOption;
}

interface Props {
  products: Product[];
  totalCatalogCount: number;
  categories: CatalogFilterOption[];
  brands: CatalogFilterOption[];
  query: CatalogQueryState;
}

const SORT_OPTIONS: { value: CatalogSortOption; label: string }[] = [
  { value: 'relevance', label: 'Relevancia' },
  { value: 'best-sellers', label: 'Más vendidos' },
  { value: 'price-asc', label: 'Precio: menor a mayor' },
  { value: 'price-desc', label: 'Precio: mayor a menor' },
  { value: 'name-asc', label: 'Nombre: A–Z' },
];

function buildCatalogUrl(next: CatalogQueryState): string {
  const params = new URLSearchParams();
  if (next.category) params.set('category', next.category);
  if (next.brand) params.set('brand', next.brand);
  if (next.inStock) params.set('inStock', 'true');
  if (next.minPrice.trim()) params.set('minPrice', next.minPrice.trim());
  if (next.maxPrice.trim()) params.set('maxPrice', next.maxPrice.trim());
  if (next.search.trim()) params.set('search', next.search.trim());
  if (next.sort && next.sort !== 'relevance') params.set('sort', next.sort);

  const qs = params.toString();
  return qs ? `/products?${qs}` : '/products';
}

export default function ProductsClient({
  products,
  totalCatalogCount,
  categories,
  brands,
  query,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Estados controlados locales para inputs de texto/precio antes de sincronizar URL
  const [searchInput, setSearchInput] = useState(query.search);
  const [minPriceInput, setMinPriceInput] = useState(query.minPrice);
  const [maxPriceInput, setMaxPriceInput] = useState(query.maxPrice);

  // Estado del drawer móvil de filtros
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState<CatalogQueryState>(query);
  const filterDrawerRef = useRef<HTMLElement>(null);
  const filterTriggerRef = useRef<HTMLButtonElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);

  // Accesibilidad del drawer móvil: Escape, trampa de foco, bloqueo de scroll y restauración de foco
  useEffect(() => {
    if (!drawerOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    drawerCloseRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        filterTriggerRef.current?.focus();
        return;
      }
      if (e.key === 'Tab' && filterDrawerRef.current) {
        const focusable = Array.from(
          filterDrawerRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'
          )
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

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const navigateWithQuery = (next: CatalogQueryState) => {
    const url = buildCatalogUrl(next);
    startTransition(() => {
      router.replace(url, { scroll: false });
    });
  };

  const updateField = <K extends keyof CatalogQueryState>(
    field: K,
    value: CatalogQueryState[K]
  ) => {
    navigateWithQuery({ ...query, [field]: value });
  };

  const resetAllFilters = () => {
    const cleared: CatalogQueryState = {
      category: '',
      brand: '',
      inStock: false,
      minPrice: '',
      maxPrice: '',
      search: '',
      sort: 'relevance',
    };
    setSearchInput('');
    setMinPriceInput('');
    setMaxPriceInput('');
    setDraftFilters(cleared);
    setDrawerOpen(false);
    navigateWithQuery(cleared);
  };

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    updateField('search', searchInput.trim());
  };

  const handlePriceApply = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    navigateWithQuery({
      ...query,
      minPrice: minPriceInput.trim(),
      maxPrice: maxPriceInput.trim(),
    });
  };

  const openMobileDrawer = () => {
    setDraftFilters(query);
    setDrawerOpen(true);
  };

  const applyMobileDrawer = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setDrawerOpen(false);
    navigateWithQuery({
      ...draftFilters,
      search: searchInput.trim(),
      sort: query.sort,
    });
  };

  // Contar filtros activos (excluyendo sort)
  const activeFilterCount =
    (query.category ? 1 : 0) +
    (query.brand ? 1 : 0) +
    (query.inStock ? 1 : 0) +
    (query.minPrice ? 1 : 0) +
    (query.maxPrice ? 1 : 0) +
    (query.search ? 1 : 0);

  const activeCategoryLabel =
    categories.find((c) => c.slug === query.category)?.name ?? query.category;
  const activeBrandLabel =
    brands.find((b) => b.slug === query.brand)?.name ?? query.brand;

  return (
    <div className={styles.page}>
      {/* ── Cabecera compacta del catálogo ────────────────────── */}
      <header className={styles.header}>
        <div className={`container ${styles.headerInner}`}>
          <div>
            <h1 className={styles.title}>Todos los electrodomésticos</h1>
            <p className={styles.subtitle}>
              Selección de línea blanca, cocina, entretenimiento y climatización para tu hogar.
            </p>
          </div>
          <p className={styles.resultCount} aria-live="polite">
            {products.length}{' '}
            {products.length === 1 ? 'producto disponible' : 'productos disponibles'}
          </p>
        </div>
      </header>

      {/* ── Barra de búsqueda, ordenamiento y filtros ─────────── */}
      <section aria-label="Controles del catálogo" className={styles.controlsSection}>
        <div className="container">
          {/* Fila principal: Búsqueda + Ordenar + Botón Filtros móvil */}
          <div className={styles.toolbar}>
            <form
              onSubmit={handleSearchSubmit}
              role="search"
              aria-label="Buscar electrodomésticos"
              className={styles.searchForm}
            >
              <label htmlFor="catalog-search" className={styles.srOnly}>
                Buscar por nombre, marca, modelo o SKU
              </label>
              <input
                id="catalog-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Buscar por nombre, marca, modelo o SKU"
                className={styles.searchInput}
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    if (query.search) updateField('search', '');
                  }}
                  aria-label="Limpiar búsqueda"
                  className={styles.searchClearBtn}
                >
                  ×
                </button>
              )}
              <button type="submit" className={styles.searchSubmitBtn}>
                Buscar
              </button>
            </form>

            <div className={styles.toolbarActions}>
              <button
                ref={filterTriggerRef}
                type="button"
                onClick={openMobileDrawer}
                aria-expanded={drawerOpen}
                aria-controls="catalog-filter-drawer"
                className={styles.mobileFilterBtn}
              >
                <span>Filtros</span>
                {activeFilterCount > 0 && (
                  <span className={styles.filterBadge}>{activeFilterCount}</span>
                )}
              </button>

              <div className={styles.sortWrap}>
                <label htmlFor="catalog-sort" className={styles.sortLabel}>
                  Ordenar
                </label>
                <select
                  id="catalog-sort"
                  value={query.sort}
                  onChange={(e) =>
                    updateField('sort', e.target.value as CatalogSortOption)
                  }
                  className={styles.select}
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Barra de filtros inline para escritorio (>= 1024px) */}
          <div className={styles.desktopFilters} aria-label="Filtros de escritorio">
            <div className={styles.filterGroup}>
              <label htmlFor="desktop-category" className={styles.filterLabel}>
                Categoría
              </label>
              <select
                id="desktop-category"
                value={query.category}
                onChange={(e) => updateField('category', e.target.value)}
                className={styles.select}
              >
                <option value="">Todas</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.filterGroup}>
              <label htmlFor="desktop-brand" className={styles.filterLabel}>
                Marca
              </label>
              <select
                id="desktop-brand"
                value={query.brand}
                onChange={(e) => updateField('brand', e.target.value)}
                className={styles.select}
              >
                <option value="">Todas</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.slug}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <form onSubmit={handlePriceApply} className={styles.priceForm}>
              <span className={styles.filterLabel}>Precio (S/)</span>
              <input
                type="number"
                min="0"
                step="10"
                inputMode="numeric"
                aria-label="Precio mínimo en soles"
                placeholder="Mín."
                value={minPriceInput}
                onChange={(e) => setMinPriceInput(e.target.value)}
                className={styles.priceInput}
              />
              <span className={styles.priceDash} aria-hidden="true">
                –
              </span>
              <input
                type="number"
                min="0"
                step="10"
                inputMode="numeric"
                aria-label="Precio máximo en soles"
                placeholder="Máx."
                value={maxPriceInput}
                onChange={(e) => setMaxPriceInput(e.target.value)}
                className={styles.priceInput}
              />
              <button type="submit" className={styles.priceApplyBtn}>
                Aplicar
              </button>
            </form>

            <label className={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={query.inStock}
                onChange={(e) => updateField('inStock', e.target.checked)}
                className={styles.checkbox}
              />
              <span>Solo disponibles</span>
            </label>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetAllFilters}
                className={styles.clearAllBtn}
              >
                Limpiar filtros
              </button>
            )}
          </div>

          {/* Chips de filtros activos */}
          {activeFilterCount > 0 && (
            <div className={styles.activeChips} aria-label="Filtros activos">
              {query.category && (
                <button
                  type="button"
                  onClick={() => updateField('category', '')}
                  className={styles.chip}
                >
                  Categoría: {activeCategoryLabel} ×
                </button>
              )}
              {query.brand && (
                <button
                  type="button"
                  onClick={() => updateField('brand', '')}
                  className={styles.chip}
                >
                  Marca: {activeBrandLabel} ×
                </button>
              )}
              {query.inStock && (
                <button
                  type="button"
                  onClick={() => updateField('inStock', false)}
                  className={styles.chip}
                >
                  Solo disponibles ×
                </button>
              )}
              {query.minPrice && (
                <button
                  type="button"
                  onClick={() => updateField('minPrice', '')}
                  className={styles.chip}
                >
                  Desde {formatCurrency(Number(query.minPrice))} ×
                </button>
              )}
              {query.maxPrice && (
                <button
                  type="button"
                  onClick={() => updateField('maxPrice', '')}
                  className={styles.chip}
                >
                  Hasta {formatCurrency(Number(query.maxPrice))} ×
                </button>
              )}
              {query.search && (
                <button
                  type="button"
                  onClick={() => updateField('search', '')}
                  className={styles.chip}
                >
                  Búsqueda: &ldquo;{query.search}&rdquo; ×
                </button>
              )}
              <button
                type="button"
                onClick={resetAllFilters}
                className={styles.clearInlineLink}
              >
                Restablecer todo
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ── Grid de productos / Estados vacíos ────────────────── */}
      <section
        aria-label="Resultados del catálogo"
        className={`container ${styles.resultsSection} ${
          isPending ? styles.resultsPending : ''
        }`}
      >
        {totalCatalogCount === 0 ? (
          <div className={styles.emptyState}>
            <h2 className={styles.emptyTitle}>Catálogo en preparación</h2>
            <p className={styles.emptyText}>
              Actualmente no hay electrodomésticos publicados en la tienda.
            </p>
          </div>
        ) : products.length === 0 ? (
          <div className={styles.emptyState}>
            <h2 className={styles.emptyTitle}>
              No encontramos resultados con estos filtros
            </h2>
            <p className={styles.emptyText}>
              Prueba ajustando la búsqueda, cambiando la categoría o limpiando los
              filtros activos.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="btn btn-outline"
            >
              Restablecer filtros
            </button>
          </div>
        ) : (
          <div className="product-grid">
            {products.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                priority={index < 2}
              />
            ))}
          </div>
        )}
      </section>

      {/* ── Drawer móvil de filtros ───────────────────────────── */}
      {drawerOpen && (
        <>
          <div
            className={styles.drawerBackdrop}
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside
            ref={filterDrawerRef}
            id="catalog-filter-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="filter-drawer-title"
            className={styles.drawer}
          >
            <div className={styles.drawerHeader}>
              <h2 id="filter-drawer-title" className={styles.drawerTitle}>
                Filtros
              </h2>
              <button
                ref={drawerCloseRef}
                type="button"
                onClick={() => setDrawerOpen(false)}
                className={styles.drawerCloseBtn}
                aria-label="Cerrar panel de filtros"
              >
                Cerrar
              </button>
            </div>

            <form onSubmit={applyMobileDrawer} className={styles.drawerForm}>
              <div className={styles.drawerBody}>
                <div className={styles.drawerField}>
                  <label htmlFor="mobile-category" className={styles.drawerLabel}>
                    Categoría
                  </label>
                  <select
                    id="mobile-category"
                    value={draftFilters.category}
                    onChange={(e) =>
                      setDraftFilters((prev) => ({
                        ...prev,
                        category: e.target.value,
                      }))
                    }
                    className={styles.drawerSelect}
                  >
                    <option value="">Todas las categorías</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.drawerField}>
                  <label htmlFor="mobile-brand" className={styles.drawerLabel}>
                    Marca
                  </label>
                  <select
                    id="mobile-brand"
                    value={draftFilters.brand}
                    onChange={(e) =>
                      setDraftFilters((prev) => ({
                        ...prev,
                        brand: e.target.value,
                      }))
                    }
                    className={styles.drawerSelect}
                  >
                    <option value="">Todas las marcas</option>
                    {brands.map((b) => (
                      <option key={b.id} value={b.slug}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.drawerField}>
                  <span className={styles.drawerLabel}>Rango de precio (S/)</span>
                  <div className={styles.drawerPriceRow}>
                    <input
                      type="number"
                      min="0"
                      step="10"
                      inputMode="numeric"
                      aria-label="Precio mínimo en soles"
                      placeholder="Mínimo"
                      value={draftFilters.minPrice}
                      onChange={(e) =>
                        setDraftFilters((prev) => ({
                          ...prev,
                          minPrice: e.target.value,
                        }))
                      }
                      className={styles.drawerPriceInput}
                    />
                    <span aria-hidden="true">–</span>
                    <input
                      type="number"
                      min="0"
                      step="10"
                      inputMode="numeric"
                      aria-label="Precio máximo en soles"
                      placeholder="Máximo"
                      value={draftFilters.maxPrice}
                      onChange={(e) =>
                        setDraftFilters((prev) => ({
                          ...prev,
                          maxPrice: e.target.value,
                        }))
                      }
                      className={styles.drawerPriceInput}
                    />
                  </div>
                </div>

                <label className={styles.drawerCheckbox}>
                  <input
                    type="checkbox"
                    checked={draftFilters.inStock}
                    onChange={(e) =>
                      setDraftFilters((prev) => ({
                        ...prev,
                        inStock: e.target.checked,
                      }))
                    }
                    className={styles.checkbox}
                  />
                  <span>Mostrar solo productos disponibles</span>
                </label>
              </div>

              <div className={styles.drawerFooter}>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="btn btn-outline"
                  style={{ flex: 1 }}
                >
                  Limpiar
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                >
                  Aplicar
                </button>
              </div>
            </form>
          </aside>
        </>
      )}
    </div>
  );
}
