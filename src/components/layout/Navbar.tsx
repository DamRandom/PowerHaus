'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { useCart } from '@/context/CartContext';
import { useScrollVisibility } from '@/hooks/useScrollDirection';
import styles from './Navbar.module.css';

const NAV_LINKS = [
  { href: '/products', label: 'Catálogo' },
  { href: '/#featured', label: 'Destacados' },
  { href: '/contact', label: 'Contacto' },
];

/**
 * Navbar "Quiet Luxury" con iconos accesibles de carrito y menú,
 * fondo marfil con opacidad real y backdrop-filter blur.
 */
export default function Navbar() {
  const { itemCount, setIsCartOpen } = useCart();
  const { scrolled, hidden } = useScrollVisibility(8, 220);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const firstMobileLinkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    firstMobileLinkRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  return (
    <>
      <motion.header
        initial={{ y: -90 }}
        animate={{ y: hidden && !mobileMenuOpen ? -90 : 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className={`${styles.navbar} ${scrolled || mobileMenuOpen ? styles.scrolled : styles.resting}`}
      >
        <div className={`container ${styles.container}`}>
          <div className={styles.leftSection}>
            <Link
              href="/"
              aria-label="PowerHaus — Inicio"
              className={styles.brandMark}
              onClick={closeMobileMenu}
            >
              <Image
                src="/logo/logo.png"
                alt="PowerHaus"
                width={156}
                height={45}
                className={styles.brandLogo}
                priority
              />
            </Link>

            <nav aria-label="Navegación principal" className={styles.navLinks}>
              {NAV_LINKS.map((link) => (
                <Link key={link.href} href={link.href} className={styles.navLink}>
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className={styles.rightSection}>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setIsCartOpen(true);
              }}
              aria-label={
                itemCount > 0
                  ? `Abrir carrito de compras, ${itemCount} ${itemCount === 1 ? 'producto' : 'productos'}`
                  : 'Abrir carrito de compras'
              }
              className={styles.iconBtn}
            >
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.65"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="9" cy="20" r="1.25" />
                <circle cx="17" cy="20" r="1.25" />
                <path d="M3 4h2.5l2.1 10.6a1.5 1.5 0 0 0 1.47 1.2h8.7a1.5 1.5 0 0 0 1.45-1.13L21 7.5H6.2" />
              </svg>
              <AnimatePresence mode="popLayout">
                {itemCount > 0 && (
                  <motion.span
                    key="count"
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    className={styles.cartBadge}
                    aria-hidden="true"
                  >
                    {itemCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={mobileMenuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
              className={`${styles.iconBtn} ${styles.mobileMenuBtn}`}
            >
              {mobileMenuOpen ? (
                <svg
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <line x1="5" y1="5" x2="19" y2="19" />
                  <line x1="19" y1="5" x2="5" y2="19" />
                </svg>
              ) : (
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <line x1="4" y1="7" x2="20" y2="7" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="17" x2="20" y2="17" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              key="mobile-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={closeMobileMenu}
              aria-hidden="true"
              className={styles.mobileBackdrop}
            />
            <motion.nav
              id="mobile-navigation-drawer"
              key="mobile-drawer"
              aria-label="Navegación móvil"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className={styles.mobileDrawer}
            >
              <div className={`container ${styles.mobileDrawerInner}`}>
                <ul className={styles.mobileNavList}>
                  {NAV_LINKS.map((link, idx) => (
                    <li key={link.href}>
                      <Link
                        ref={idx === 0 ? firstMobileLinkRef : undefined}
                        href={link.href}
                        className={styles.mobileNavLink}
                        onClick={closeMobileMenu}
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>

                <div className={styles.mobileSecondaryLinks}>
                  <Link href="/shipping" className={styles.mobileSubLink} onClick={closeMobileMenu}>
                    Envíos
                  </Link>
                  <Link href="/returns" className={styles.mobileSubLink} onClick={closeMobileMenu}>
                    Devoluciones
                  </Link>
                  <Link href="/warranty" className={styles.mobileSubLink} onClick={closeMobileMenu}>
                    Garantía
                  </Link>
                </div>
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
