import React from 'react';
import Spinner from '@/components/ui/Spinner';

/** Pantalla de carga global. Next.js la muestra automáticamente durante la carga de páginas. */
export default function Loading() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '60vh',
        gap: '1.25rem',
      }}
    >
      <Spinner size={28} color="var(--color-text-muted)" />
      <p
        style={{
          fontSize: '0.75rem',
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          color: 'var(--color-text-muted)',
        }}
      >
        Cargando
      </p>
    </div>
  );
}
