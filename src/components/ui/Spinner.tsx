/**
 * Spinner de carga reutilizable.
 *
 * @param size  - Tamaño en píxeles (por defecto 24).
 * @param color - Color del spinner (por defecto 'currentColor').
 */
'use client';

import React from 'react';
import styles from './Spinner.module.css';

interface SpinnerProps {
  size?: number;
  color?: string;
}

export default function Spinner({ size = 24, color = 'currentColor' }: SpinnerProps) {
  return (
    <div
      className={styles.spinner}
      style={{
        width: size,
        height: size,
        borderColor: color,
        borderBottomColor: 'transparent',
      }}
      aria-label="Cargando..."
      role="status"
    />
  );
}
