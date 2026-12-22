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
            <Link href="/" aria-label="PowerHaus — Inicio">
              <Image
                src="/logo/logo.png"
                alt="PowerHaus"
                width={140}
                height={40}
                className={styles.brandLogo}
              />
            </Link>

            <p className={styles.brandDescription}>
              Mobiliario contemporáneo, materiales nobles y piezas diseñadas
              para transformar tu hogar en espacios atemporales.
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
              02 // Atención al Cliente
            </span>

            <ul className={styles.linkList}>
              {[
                { label: 'Envíos y Entregas', href: '/shipping' },
                { label: 'Devoluciones', href: '/returns' },
                { label: 'Garantía', href: '/warranty' },
                { label: 'Contacto', href: '/contact' },
              ].map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={styles.footerLink}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className={styles.bottomBar}>
          <p className={styles.footerLegalText}>
            © {new Date().getFullYear()} PowerHaus — Perú.
          </p>

          <p className={styles.footerLegalText}>
            Políticas legales y Libro de Reclamaciones en preparación para lanzamiento.
          </p>
        </div>
      </div>
    </footer>
  );
}
