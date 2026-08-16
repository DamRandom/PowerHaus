import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ProductService } from '@/services/productService';
import styles from './Footer.module.css';

/** Architectural Footer */
export default async function Footer() {
  const categories = await ProductService.getAllCategories();

  return (
    <footer className={styles.footer}>
      <div className="container">
        {/* Massive visual separation before content */}
        <div className={styles.separator} />

        {/* Top grid */}
        <div className={styles.topGrid}>
          {/* Brand block */}
          <div className={styles.brandBlock} style={{ position: 'relative', width: '220px', height: '220px', marginLeft: '-10px' }}>
            <Link href="/" aria-label="PowerHaus" style={{ display: 'block', width: '100%', height: '100%' }}>
              <Image src="/logo/logo.png" alt="PowerHaus Logo" fill style={{ objectFit: 'contain' }} />
            </Link>
          </div>

          {/* Collections */}
          <div>
            <span className={`micro-text ${styles.sectionLabel}`}>
              01 // Colecciones
            </span>
            <ul className={styles.linkList}>
              <li>
                <Link href="/products" className={styles.footerLink}>
                  Catálogo Completo
                </Link>
              </li>
              {categories.map((cat) => (
                <li key={cat}>
                  <Link
                    href={`/products?category=${encodeURIComponent(cat)}`}
                    className={styles.footerLink}
                  >
                    {cat}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Service */}
          <div>
            <span className={`micro-text ${styles.sectionLabel}`}>
              02 // Soporte
            </span>
            <ul className={styles.linkList}>
              {[
                { label: 'Envíos', href: '/shipping' },
                { label: 'Devoluciones', href: '/returns' },
                { label: 'Garantía', href: '/warranty' },
                { label: 'Contacto', href: '/contact' },
              ].map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className={styles.footerLink}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className={styles.bottomBar}>
          <p className={styles.footerLegalLink}>
            © {new Date().getFullYear()} PowerHaus Studio.
          </p>
          <div className={styles.legalLinks}>
            {['Privacy', 'Terms', 'Cookies'].map((item) => (
              <Link key={item} href="#" className={styles.footerLegalLink}>
                {item}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
