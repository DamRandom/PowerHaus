import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import styles from '@/styles/prose.module.css';

export const metadata: Metadata = {
  title: 'Garantía',
  description:
    'Información general sobre la garantía de electrodomésticos PowerHaus en Perú.',
  alternates: {
    canonical: '/warranty',
  },
  openGraph: {
    title: 'Garantía | PowerHaus',
    description:
      'Información general sobre la garantía de electrodomésticos PowerHaus en Perú.',
    url: '/warranty',
  },
};

export default function WarrantyPage() {
  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.pageTitle}>Garantía</h1>
      <div className={styles.bodyText}>
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Cobertura de electrodomésticos</h2>
          <p>
            Los plazos y condiciones legales definitivas de garantía por marca y
            categoría de electrodoméstico se confirmarán antes de la apertura
            comercial de la tienda.
          </p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Alcance referencial</h2>
          <ul className={styles.list}>
            <li>Defectos de fabricación bajo condiciones normales de uso doméstico.</li>
            <li>Fallas técnicas cubiertas según la póliza vigente del fabricante.</li>
            <li>Observaciones físicas detectadas al momento de la entrega.</li>
          </ul>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Exclusiones habituales</h2>
          <p>
            La garantía no cubre desgaste normal por uso, instalación incorrecta,
            variaciones eléctricas sin protección adecuada, golpes, humedad
            indebida ni intervenciones de servicio técnico no autorizado.
          </p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Solicitar evaluación</h2>
          <p>
            Para iniciar una evaluación, contáctanos a través de la página de{' '}
            <Link href="/contact" style={{ textDecoration: 'underline' }}>
              Contacto
            </Link>{' '}
            adjuntando tu comprobante de compra y el modelo del equipo.
          </p>
        </section>
      </div>
    </div>
  );
}
