import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import styles from './Footer.module.css';

const ESSENTIAL_LINKS = [
  { label: 'Catálogo', href: '/products' },
  { label: 'Envíos', href: '/shipping' },
  { label: 'Devoluciones', href: '/returns' },
  { label: 'Garantía', href: '/warranty' },
  { label: 'Contacto', href: '/contact' },
];

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className="container">
        <div className={styles.topRow}>
          <Link href="/" aria-label="PowerHaus — Inicio" className={styles.brandLink}>
            <Image
              src="/logo/logo.png"
              alt="PowerHaus"
              width={126}
              height={36}
              className={styles.brandLogo}
            />
          </Link>

          <nav aria-label="Enlaces del pie de página" className={styles.navLinks}>
            {ESSENTIAL_LINKS.map((item) => (
              <Link key={item.href} href={item.href} className={styles.footerLink}>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className={styles.bottomBar}>
          <p className={styles.copyright}>
            © {new Date().getFullYear()} PowerHaus — Perú. Todos los derechos reservados.
          </p>
          <p className={styles.legalNote}>
            Electrodomésticos · Políticas legales en preparación
          </p>
        </div>
      </div>
    </footer>
  );
}
