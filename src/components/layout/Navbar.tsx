"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import styles from "./Navbar.module.css";

/**
 * Navbar "Quiet Luxury".
 * Floating, translucent, no hard borders.
 */
export default function Navbar() {
  const { itemCount, setIsCartOpen } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastScrollY = useRef(0);

  const handleScroll = useCallback(() => {
    const currentScrollY = window.scrollY;

    // Activate blur background after 50px
    setScrolled(currentScrollY > 50);

    // Hide on scroll down, show on scroll up (if below hero)
    if (currentScrollY > lastScrollY.current && currentScrollY > 200) {
      setHidden(true);
    } else {
      setHidden(false);
    }

    lastScrollY.current = currentScrollY;
  }, []);

  useEffect(() => {
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: hidden ? -100 : 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className={`${styles.navbar} ${scrolled ? styles.scrolled : styles.transparent}`}
    >
      <div className={`container ${styles.container}`}>
        <div className={styles.leftSection}>
          {/* Logo */}
          <Link
            href="/"
            aria-label="PowerHaus"
            className={styles.brandMark}
            style={{
              display: "flex",
              alignItems: "center",
            }}
          >
            <Image
              src="/logo/logo.png"
              alt="PowerHaus Logo"
              width={180}
              height={180}
              style={{
                width: "180px",
                height: "auto",
                display: "block",
              }}
              priority
            />
          </Link>

          {/* Nav links */}
          <nav aria-label="Primary" className={styles.navLinks}>
            <Link href="/products" className={styles.navLink}>
              Catálogo
            </Link>
            <Link href="/#featured" className={styles.navLink}>
              Colección
            </Link>
          </nav>
        </div>

        {/* RIGHT: Cart */}
        <div className={styles.rightSection}>
          <button
            onClick={() => setIsCartOpen(true)}
            aria-label={`Open cart`}
            className={styles.cartBtn}
          >
            <span className={styles.cartLabel}>Cart</span>
            <AnimatePresence mode="popLayout">
              {itemCount > 0 && (
                <motion.span
                  key="count"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className={styles.cartCount}
                >
                  ({itemCount})
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </div>
    </motion.nav>
  );
}
