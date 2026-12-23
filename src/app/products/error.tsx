'use client';

import React from 'react';
import Link from 'next/link';

interface ErrorProps {
  reset: () => void;
}

export default function ProductsError({ reset }: ErrorProps) {
  return (
    <div
      className="container"
      style={{
        padding: '6rem var(--container-pad)',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '1.25rem',
      }}
      role="alert"
    >
      <h1 style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)' }}>
        No pudimos cargar el catálogo.
      </h1>
      <p style={{ color: 'var(--color-text-muted)', maxWidth: '440px' }}>
        Ocurrió un inconveniente al consultar los productos disponibles. Intenta
        recargar la vista.
      </p>
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
        <button type="button" onClick={reset} className="btn btn-primary">
          Reintentar
        </button>
        <Link href="/" className="btn btn-outline">
          Volver al Inicio
        </Link>
      </div>
    </div>
  );
}
