import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import styles from '@/styles/prose.module.css';

export const metadata: Metadata = {
  title: 'Cambios y Devoluciones',
  description:
    'Lineamientos generales sobre cambios y devoluciones de mobiliario en PowerHaus Perú.',
  alternates: {
    canonical: '/returns',
  },
  openGraph: {
    title: 'Cambios y Devoluciones | PowerHaus',
    description:
      'Lineamientos generales sobre cambios y devoluciones de mobiliario en PowerHaus Perú.',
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
            reembolsos para mobiliario serán publicadas antes del lanzamiento
            comercial de la tienda en línea.
          </p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Cómo solicitar asistencia</h2>
          <ol className={styles.list}>
            <li>
              Revisa tu mueble al momento de la entrega y reporta cualquier
              observación de inmediato.
            </li>
            <li>
              Conserva el comprobante de compra y el embalaje original mientras
              verificas el producto.
            </li>
            <li>
              Comunícate con nuestro equipo mediante la página de{' '}
              <Link href="/contact" style={{ textDecoration: 'underline' }}>
                Contacto
              </Link>{' '}
              indicando el detalle de tu solicitud y fotografías del producto.
            </li>
          </ol>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Consideraciones para mobiliario</h2>
          <p>
            Los muebles fabricados a pedido, personalizados en medidas o tapices,
            o con señales de uso indebido están sujetos a evaluación específica
            según las condiciones vigentes al momento de la compra.
          </p>
        </section>
      </div>
    </div>
  );
}
