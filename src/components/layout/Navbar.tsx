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
  { href: '/#featured', label: 'Colección' },
  { href: '/contact', label: 'Contacto' },
];

/**
 * Navbar "Quiet Luxury".
 * Flotante, translúcida y con menú móvil accesible.
 */
export default function Navbar() {
  const { itemCount, setIsCartOpen } = useCart();
  const { scrolled, hidden } = useScrollVisibility(12, 200);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const firstMobileLinkRef = useRef<HTMLAnchorElement>(null);

  // Cerrar con Escape, bloquear scroll del body y restaurar foco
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
        initial={{ y: -100 }}
        animate={{ y: hidden && !mobileMenuOpen ? -100 : 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className={`${styles.navbar} ${scrolled || mobileMenuOpen ? styles.scrolled : styles.transparent}`}
      >
        <div className={`container ${styles.container}`}>
          <div className={styles.leftSection}>
            {/* Logo */}
            <Link
              href="/"
              aria-label="PowerHaus — Inicio"
              className={styles.brandMark}
              onClick={closeMobileMenu}
            >
              <Image
                src="/logo/logo.png"
                alt="PowerHaus"
                width={180}
                height={52}
                className={styles.brandLogo}
                priority
              />
            </Link>

            {/* Desktop navigation */}
            <nav aria-label="Navegación principal" className={styles.navLinks}>
              {NAV_LINKS.map((link) => (
                <Link key={link.href} href={link.href} className={styles.navLink}>
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Right: Cart & Mobile Menu Toggle */}
          <div className={styles.rightSection}>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setIsCartOpen(true);
              }}
              aria-label={
                itemCount > 0
                  ? `Abrir bolsa de compras, ${itemCount} ${itemCount === 1 ? 'artículo' : 'artículos'}`
                  : 'Abrir bolsa de compras'
              }
              className={styles.cartBtn}
            >
              <span className={styles.cartLabel}>Bolsa</span>
              <AnimatePresence mode="popLayout">
                {itemCount > 0 && (
                  <motion.span
                    key="count"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className={styles.cartCount}
                    aria-hidden="true"
                  >
                    ({itemCount})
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
              className={styles.mobileMenuBtn}
            >
              <span className={styles.menuIcon} aria-hidden="true">
                <span className={`${styles.menuBar} ${mobileMenuOpen ? styles.menuBarTopOpen : ''}`} />
                <span className={`${styles.menuBar} ${mobileMenuOpen ? styles.menuBarBottomOpen : ''}`} />
              </span>
              <span className={styles.cartLabel}>{mobileMenuOpen ? 'Cerrar' : 'Menú'}</span>
            </button>
          </div>
        </div>
      </motion.header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              key="mobile-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={closeMobileMenu}
              aria-hidden="true"
              className={styles.mobileBackdrop}
            />
            <motion.nav
              id="mobile-navigation-drawer"
              key="mobile-drawer"
              aria-label="Navegación móvil"
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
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
                    Envíos y Entregas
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
