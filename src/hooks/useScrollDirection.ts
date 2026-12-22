'use client';

import { useState, useEffect, useRef } from 'react';

interface ScrollState {
  scrolled: boolean;
  hidden: boolean;
}

/**
 * Hook compartido para detectar estado de scroll y ocultar/mostrar
 * barras flotantes de forma sincronizada entre Navbar y barras sticky.
 */
export function useScrollVisibility(
  scrolledThreshold = 50,
  hideThreshold = 200
): ScrollState {
  const [state, setState] = useState<ScrollState>({
    scrolled: false,
    hidden: false,
  });
  const lastScrollY = useRef(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const isScrolled = currentScrollY > scrolledThreshold;
      const isHidden =
        currentScrollY > lastScrollY.current && currentScrollY > hideThreshold;

      lastScrollY.current = currentScrollY;

      setState((prev) =>
        prev.scrolled === isScrolled && prev.hidden === isHidden
          ? prev
          : { scrolled: isScrolled, hidden: isHidden }
      );
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [scrolledThreshold, hideThreshold]);

  return state;
}
