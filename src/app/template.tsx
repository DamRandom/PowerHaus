'use client';

import React from 'react';
import { motion } from 'framer-motion';

/**
 * Wrapper de transición de página.
 * Next.js lo aplica automáticamente en cada navegación.
 * Proporciona un fade+slide in suave para todas las páginas.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.5, ease: [0.25, 1, 0.5, 1] }}
      style={{ display: 'flex', flexDirection: 'column', flex: 1 }}
    >
      {children}
    </motion.div>
  );
}
