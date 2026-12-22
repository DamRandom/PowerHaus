'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Product } from '@/types';
import { useCart } from '@/context/CartContext';
import { formatCurrency } from '@/lib/format';
import styles from './ProductCard.module.css';

interface ProductCardProps {
  product: Product;
  priority?: boolean;
}

/**
 * ProductCard compacta para e-commerce de electrodomésticos.
 * Estructura jerárquica limpia sin elementos interactivos anidados.
 */
export default function ProductCard({ product, priority = false }: ProductCardProps) {
  const { addToCart } = useCart();
  const outOfStock = !product.inStock || product.availableStock <= 0;
  const hasDiscount =
    typeof product.compareAtPrice === 'number' &&
    product.compareAtPrice > product.price;
  const discountPercent =
    hasDiscount && product.compareAtPrice
      ? Math.round(
          ((product.compareAtPrice - product.price) / product.compareAtPrice) *
            100
        )
      : null;
  const mainImage = product.images[0] ?? '/products/appliances/refrigerator.svg';

  const badgeText =
    discountPercent && discountPercent >= 5
      ? `-${discountPercent}%`
      : product.featured
        ? 'Exclusivo'
        : null;

  return (
    <article className={styles.cardWrapper}>
      {/* Enlace principal a la ficha de detalle (imagen + datos comerciales) */}
      <Link
        href={`/products/${product.slug}`}
        className={styles.cardLink}
        aria-label={`Ver ${product.name}`}
      >
        <div className={styles.imageContainer}>
          <div className={styles.imageWrapper}>
            <Image
              src={mainImage}
              alt={product.name}
              fill
              priority={priority}
              style={{ objectFit: 'contain' }}
              sizes="(max-width: 767px) 46vw, (max-width: 1279px) 31vw, 23vw"
            />
          </div>

          {badgeText && <span className={styles.badge}>{badgeText}</span>}
        </div>

        <div className={styles.infoBody}>
          <span className={styles.category}>{product.categoryName}</span>

          <h3 className={styles.productTitle}>{product.name}</h3>

          <div className={styles.priceBlock}>
            <span className={styles.currentPrice}>
              {formatCurrency(product.price)}
            </span>
            {hasDiscount && product.compareAtPrice !== null && (
              <span className={styles.compareAtPrice}>
                {formatCurrency(product.compareAtPrice)}
              </span>
            )}
          </div>

          <span
            className={`${styles.availability} ${
              outOfStock ? styles.availabilityOut : styles.availabilityIn
            }`}
          >
            {outOfStock ? 'Agotado' : 'Disponible'}
          </span>
        </div>
      </Link>

      {/* Acción independiente de añadir al carrito (hermano del Link, sin anidamiento) */}
      <div className={styles.actionRow}>
        <button
          type="button"
          onClick={() => addToCart(product, 1)}
          disabled={outOfStock}
          className={styles.addBtn}
          aria-label={
            outOfStock
              ? `${product.name} agotado`
              : `Añadir ${product.name} al carrito`
          }
        >
          {outOfStock ? 'Agotado' : 'Añadir al carrito'}
        </button>
      </div>
    </article>
  );
}
