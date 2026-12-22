'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Product } from '@/types';
import { useCart } from '@/context/CartContext';
import {
  formatCurrency,
  formatDimensions,
  formatWeight,
} from '@/lib/format';
import { STORE_CONFIG } from '@/config/store';
import Spinner from '@/components/ui/Spinner';
import styles from './ProductDetail.module.css';

interface Props {
  product: Product;
}

/**
 * Componente cliente para el detalle de electrodomésticos.
 * Muestra atributos técnicos, eficiencia energética, dimensiones y stock real.
 */
export default function ProductDetailClient({ product }: Props) {
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const outOfStock = !product.inStock || product.availableStock <= 0;
  const maxQuantity = Math.max(1, product.availableStock);
  const hasDiscount =
    typeof product.compareAtPrice === 'number' &&
    product.compareAtPrice > product.price;
  const mainImage = product.images[0] ?? '/products/appliances/refrigerator.svg';

  const handleAddToCart = async () => {
    if (adding || outOfStock) return;
    setAdding(true);
    await new Promise((r) => setTimeout(r, 200));
    addToCart(product, quantity);
    setAdding(false);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const specRows: { label: string; value: string }[] = [
    { label: 'Marca', value: product.brandName },
    { label: 'Modelo', value: product.model },
    { label: 'Código (SKU)', value: product.sku },
    { label: 'Eficiencia energética', value: product.energyEfficiency },
    { label: 'Dimensiones', value: formatDimensions(product.dimensions) },
    { label: 'Peso aproximado', value: formatWeight(product.weight.value) },
    { label: 'Garantía', value: `${product.warranty.months} meses` },
  ];

  for (const [key, val] of Object.entries(product.specifications)) {
    specRows.push({ label: key, value: String(val) });
  }

  return (
    <div className={styles.container}>
      <div className={styles.imageSection}>
        <Image
          src={mainImage}
          alt={product.name}
          fill
          style={{ objectFit: 'cover', objectPosition: 'center' }}
          priority
          sizes="(max-width: 768px) 100vw, 50vw"
        />
      </div>

      <div className={styles.infoSection}>
        <Link href="/products" className={styles.backLink}>
          ← Volver al Catálogo
        </Link>

        <span className={styles.category}>{product.categoryName}</span>

        <h1 className={styles.title}>{product.name}</h1>

        <div className={styles.priceRow}>
          <p className={outOfStock ? styles.priceMuted : styles.price}>
            {outOfStock ? 'Agotado' : formatCurrency(product.price)}
          </p>
          {!outOfStock && hasDiscount && product.compareAtPrice !== null && (
            <p className={styles.compareAtPrice}>
              {formatCurrency(product.compareAtPrice)}
            </p>
          )}
        </div>

        <p className={styles.description}>{product.description}</p>

        <dl className={styles.specsList} aria-label="Especificaciones técnicas">
          {specRows.map((row) => (
            <div key={row.label} className={styles.specRow}>
              <dt className={styles.specLabel}>{row.label}</dt>
              <dd className={styles.specValue}>{row.value}</dd>
            </div>
          ))}
        </dl>

        {!outOfStock && (
          <div className={styles.quantityRow}>
            <span id="pdp-qty-label" className={styles.quantityLabel}>
              Cantidad
            </span>
            <div
              className={styles.quantityControl}
              role="group"
              aria-labelledby="pdp-qty-label"
            >
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="Disminuir cantidad"
                className={styles.qtyBtn}
              >
                −
              </button>
              <span className={styles.qtyValue} aria-live="polite">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                disabled={quantity >= maxQuantity}
                aria-label="Aumentar cantidad"
                className={styles.qtyBtn}
              >
                +
              </button>
            </div>
            <span className={styles.stockNote}>
              {product.availableStock} disponibles
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={handleAddToCart}
          disabled={adding || outOfStock}
          className={`btn btn-primary ${styles.addBtn}`}
        >
          {adding ? (
            <>
              <Spinner size={16} color="currentColor" /> Añadiendo...
            </>
          ) : added ? (
            '✓ Añadido a la bolsa'
          ) : outOfStock ? (
            'Sin Stock'
          ) : (
            `Añadir a la Bolsa — ${formatCurrency(product.price * quantity)}`
          )}
        </button>

        <div className={styles.policyLinks}>
          {[
            {
              text: `Envío estándar referencial sin costo desde ${formatCurrency(
                STORE_CONFIG.shipping.freeShippingThresholdPEN
              )}`,
              href: '/shipping',
            },
            { text: 'Garantía por defectos de fabricación', href: '/warranty' },
            { text: 'Política de cambios y devoluciones', href: '/returns' },
          ].map((item) => (
            <Link key={item.href} href={item.href} className={styles.policyLink}>
              — {item.text}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
