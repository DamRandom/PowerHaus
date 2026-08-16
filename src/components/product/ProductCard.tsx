'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Product } from '@/types';
import { useCart } from '@/context/CartContext';
import styles from './ProductCard.module.css';

interface ProductCardProps {
  product: Product;
  priority?: boolean;
}

/**
 * Ultra-minimalist ProductCard.
 * No borders, spacious, button reveal on hover.
 */
export default function ProductCard({ product, priority = false }: ProductCardProps) {
  const { addToCart } = useCart();
  const [hovered, setHovered] = useState(false);

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, 1);
  };

  const outOfStock = product.inventory.stock === 0;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={styles.cardWrapper}
    >
      <Link
        href={`/products/${product.slug}`}
        className={styles.cardLink}
        aria-label={`View ${product.core.name}`}
      >
        {/* Image Container */}
        <div className={styles.imageContainer}>
          {/* Image with ultra-slow luxury scale */}
          <motion.div
            animate={{ scale: hovered ? 1.08 : 1 }}
            transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
            className={styles.imageWrapper}
          >
            <Image
              src={product.media.mainImage}
              alt={product.core.name}
              fill
              priority={priority}
              style={{ objectFit: 'cover' }}
              sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
          </motion.div>

          {/* Floating tag */}
          {product.organization.tags?.includes('featured') && (
            <span className={`micro-text ${styles.floatingTag}`}>
              Exclusive
            </span>
          )}

          {/* Add to cart overlay */}
          <motion.div
            initial={false}
            animate={{ opacity: hovered && !outOfStock ? 1 : 0, y: hovered ? 0 : 20 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            aria-hidden={!hovered}
            style={{ pointerEvents: hovered ? 'auto' : 'none' }}
            className={styles.addToCartOverlay}
          >
            <button
              onClick={handleAdd}
              disabled={outOfStock}
              className={`btn btn-primary ${styles.addToCartBtn}`}
            >
              {outOfStock ? 'Out of Stock' : 'Add to Bag'}
            </button>
          </motion.div>
        </div>

        {/* Info row */}
        <div className={styles.infoRow}>
          <div className={styles.infoLeft}>
            <span className="micro-text">{product.organization.category}</span>
            <h3 className={styles.productTitle}>
              {product.core.name}
            </h3>
          </div>
          <span
            className={`${styles.productPrice} ${outOfStock ? styles.priceUnavailable : styles.priceAvailable}`}
          >
            {outOfStock ? 'N/A' : `$${product.pricing.price.toFixed(2)}`}
          </span>
        </div>
      </Link>
    </div>
  );
}
