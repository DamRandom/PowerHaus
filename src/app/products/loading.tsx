import React from 'react';
import Spinner from '@/components/ui/Spinner';

export default function ProductsLoading() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '55vh',
        gap: '1rem',
      }}
      role="status"
      aria-live="polite"
    >
      <Spinner size={26} color="var(--color-text-muted)" />
      <p
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '0.75rem',
          textTransform: 'uppercase',
          letterSpacing: '0.12em',
          color: 'var(--color-text-muted)',
        }}
      >
        Cargando catálogo...
      </p>
    </div>
  );
}
