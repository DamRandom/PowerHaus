import React from 'react';
import type { Metadata } from 'next';
import { STORE_CONFIG } from '@/config/store';
import { formatCurrency } from '@/lib/format';
import styles from '@/styles/prose.module.css';

export const metadata: Metadata = {
  title: 'Envíos y Entregas',
  description:
    'Información referencial sobre despacho, entrega y coordinación de mobiliario PowerHaus en Perú.',
  alternates: {
    canonical: '/shipping',
  },
  openGraph: {
    title: 'Envíos y Entregas | PowerHaus',
    description:
      'Información referencial sobre despacho, entrega y coordinación de mobiliario PowerHaus en Perú.',
    url: '/shipping',
  },
};

export default function ShippingPage() {
  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.pageTitle}>Envíos y Entregas</h1>
      <div className={styles.bodyText}>
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Despacho de mobiliario en Perú</h2>
          <p>
            Cada pieza de mobiliario requiere embalaje y transporte especializado.
            Las tarifas y plazos definitivos por distrito (Lima Metropolitana,
            Callao y envíos a provincias) se confirmarán al habilitar la cobertura
            logística comercial.
          </p>
          <ul className={styles.list}>
            <li>
              <strong>Tarifa estándar referencial (placeholder):</strong>{' '}
              {formatCurrency(STORE_CONFIG.shipping.standardShippingFeePEN)} en
              pedidos menores a{' '}
              {formatCurrency(STORE_CONFIG.shipping.freeShippingThresholdPEN)}.
            </li>
            <li>
              <strong>Umbral referencial sin costo (placeholder):</strong>{' '}
              Pedidos desde{' '}
              {formatCurrency(STORE_CONFIG.shipping.freeShippingThresholdPEN)}.
            </li>
            <li>
              <strong>Coordinación de entrega:</strong> Antes del despacho se
              verifican accesos, piso, ascensor y ventana horaria de recepción.
            </li>
          </ul>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Recomendaciones previas a la entrega</h2>
          <p>
            Te recomendamos verificar las dimensiones publicadas en la ficha de
            cada mueble frente a puertas, pasadizos, escaleras y ascensores de
            tu inmueble antes de confirmar tu compra.
          </p>
        </section>
      </div>
    </div>
  );
}
