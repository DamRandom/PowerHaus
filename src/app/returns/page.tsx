import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import styles from '@/styles/prose.module.css';

export const metadata: Metadata = {
  title: 'Cambios y Devoluciones',
  description:
    'Lineamientos generales sobre cambios y devoluciones de electrodomésticos en PowerHaus Perú.',
  alternates: {
    canonical: '/returns',
  },
  openGraph: {
    title: 'Cambios y Devoluciones | PowerHaus',
    description:
      'Lineamientos generales sobre cambios y devoluciones de electrodomésticos en PowerHaus Perú.',
    url: '/returns',
  },
};

export default function ReturnsPage() {
  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.pageTitle}>Cambios y Devoluciones</h1>
      <div className={styles.bodyText}>
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Condiciones generales</h2>
          <p>
            Las condiciones comerciales definitivas de cambios, devoluciones y
            reembolsos para electrodomésticos serán publicadas antes del
            lanzamiento comercial de la tienda en línea.
          </p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Cómo solicitar asistencia</h2>
          <ol className={styles.list}>
            <li>
              Revisa el equipo y su empaque al momento de la entrega y reporta
              cualquier observación de inmediato.
            </li>
            <li>
              Conserva el comprobante de compra, accesorios, manuales y el
              embalaje original mientras verificas el producto.
            </li>
            <li>
              Comunícate con nuestro equipo mediante la página de{' '}
              <Link href="/contact" style={{ textDecoration: 'underline' }}>
                Contacto
              </Link>{' '}
              indicando el detalle de tu solicitud y fotografías del equipo.
            </li>
          </ol>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Consideraciones para electrodomésticos</h2>
          <p>
            Los equipos ya instalados, sin sellos de fábrica o con señales de uso
            indebido están sujetos a evaluación técnica según las condiciones
            comerciales vigentes al momento de la compra.
          </p>
        </section>
      </div>
    </div>
  );
}
