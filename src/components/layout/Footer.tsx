import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ProductService } from '@/services/productService';
import styles from './Footer.module.css';

export default async function Footer() {
  const categories = await ProductService.getAllCategories();

  return (
    <footer className={styles.footer}>
      <div className="container">
        <div className={styles.topGrid}>
          <div className={styles.brandBlock}>
            <Link href="/" aria-label="PowerHaus">
              <Image
                src="/logo/logo.png"
                alt="PowerHaus Logo"
                width={220}
                height={220}
                style={{
                  width: '140px',
                  height: 'auto',
                  display: 'block',
                }}
                priority
              />
            </Link>

            <p className={styles.brandText}>
              Diseño contemporáneo, materiales excepcionales y piezas creadas
              para transformar espacios en experiencias.
            </p>
          </div>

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