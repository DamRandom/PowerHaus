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
 * ProductCard minimalista "Quiet Luxury".
 * Sin elementos interactivos anidados; accesible por teclado y dispositivos táctiles.
 */
export default function ProductCard({ product, priority = false }: ProductCardProps) {
  const { addToCart } = useCart();
  const outOfStock = !product.inStock || product.availableStock <= 0;
  const hasDiscount =
    typeof product.compareAtPrice === 'number' &&
    product.compareAtPrice > product.price;
  const mainImage = product.images[0] ?? '/products/appliances/refrigerator.svg';

  return (
    <article className={styles.cardWrapper}>
      <div className={styles.imageContainer}>
        <Link
          href={`/products/${product.slug}`}
          className={styles.imageLink}
          aria-label={`Ver ${product.name}`}
        >
          <div className={styles.imageWrapper}>
            <Image
              src={mainImage}
              alt={product.name}
              fill
              priority={priority}
              style={{ objectFit: 'cover' }}
              sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
          </div>
        </Link>

        {product.featured && (
          <span className={`micro-text ${styles.floatingTag}`}>
            Exclusivo
          </span>
        )}

        <div className={styles.addToCartOverlay}>
          <button
            type="button"
            onClick={() => addToCart(product, 1)}
            disabled={outOfStock}
            className={`btn btn-primary ${styles.addToCartBtn}`}
            aria-label={
              outOfStock
                ? `${product.name} agotado`
                : `Añadir ${product.name} a la bolsa`
            }
          >
            {outOfStock ? 'Agotado' : 'Añadir a la bolsa'}
          </button>
        </div>
      </div>

      <Link href={`/products/${product.slug}`} className={styles.infoRow}>
        <div className={styles.infoLeft}>
          <span className="micro-text">{product.categoryName}</span>
          <h3 className={styles.productTitle}>{product.name}</h3>
        </div>
        <div className={styles.priceBlock}>
          {outOfStock ? (
            <span className={`${styles.productPrice} ${styles.priceUnavailable}`}>
              Agotado
            </span>
          ) : (
            <>
              <span className={`${styles.productPrice} ${styles.priceAvailable}`}>
                {formatCurrency(product.price)}
              </span>
              {hasDiscount && product.compareAtPrice !== null && (
                <span className={styles.compareAtPrice}>
                  {formatCurrency(product.compareAtPrice)}
                </span>
              )}
            </>
          )}
        </div>
      </Link>
    </article>
  );
}
