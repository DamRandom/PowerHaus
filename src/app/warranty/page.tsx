import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import styles from '@/styles/prose.module.css';

export const metadata: Metadata = {
  title: 'Garantía',
  description:
    'Información general sobre la garantía de mobiliario y objetos para el hogar PowerHaus.',
  alternates: {
    canonical: '/warranty',
  },
  openGraph: {
    title: 'Garantía | PowerHaus',
    description:
      'Información general sobre la garantía de mobiliario y objetos para el hogar PowerHaus.',
    url: '/warranty',
  },
};

export default function WarrantyPage() {
  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.pageTitle}>Garantía</h1>
      <div className={styles.bodyText}>
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Cobertura de mobiliario PowerHaus</h2>
          <p>
            Nuestras piezas de mobiliario están diseñadas para el uso residencial
            cotidiano. Los plazos y términos legales definitivos de garantía por
            categoría de mueble se confirmarán antes de la apertura comercial.
          </p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Alcance referencial</h2>
          <ul className={styles.list}>
            <li>Defectos estructurales de fabricación en madera, metal o ensamblaje.</li>
            <li>Fallas de manufactura en costuras, tapizado o herrajes bajo uso normal.</li>
            <li>Defectos de acabado detectados al momento de la recepción.</li>
          </ul>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Exclusiones habituales</h2>
          <p>
            La garantía no cubre desgaste natural por uso, exposición directa a
            humedad extrema o radiación solar, golpes, manchas, modificaciones no
            autorizadas ni variaciones propias de materiales naturales como las
            vetas de madera o el mármol.
          </p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Solicitar evaluación de garantía</h2>
          <p>
            Para iniciar una evaluación, contáctanos a través de la página de{' '}
            <Link href="/contact" style={{ textDecoration: 'underline' }}>
              Contacto
            </Link>{' '}
            adjuntando tu comprobante de compra y fotografías del inconveniente.
          </p>
        </section>
      </div>
    </div>
  );
}
