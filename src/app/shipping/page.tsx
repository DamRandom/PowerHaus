import React from 'react';
import { Metadata } from 'next';
import styles from '@/styles/prose.module.css';

export const metadata: Metadata = {
  title: 'Envíos y Entregas | PowerHaus',
  description: 'Información sobre envíos y entregas de PowerHaus.',
};

export default function ShippingPage() {
  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.pageTitle}>Envíos y Entregas</h1>
      <div className={styles.bodyText}>
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Opciones de Envío</h2>
          <p>
            Ofrecemos diversas opciones de envío para adaptarnos a tus necesidades. Desde envíos estándar gratuitos
            hasta opciones de entrega express para aquellos que necesitan su equipamiento con urgencia.
          </p>
          <ul className={styles.list}>
            <li><strong>Estándar (3-5 días hábiles):</strong> Gratuito en pedidos superiores a $150.</li>
            <li><strong>Express (1-2 días hábiles):</strong> $15.00 a nivel nacional.</li>
            <li><strong>Same-Day Delivery:</strong> Disponible en ciertas áreas metropolitanas por $25.00.</li>
          </ul>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Seguimiento de tu pedido</h2>
          <p>
            Una vez que tu pedido haya sido procesado y enviado, recibirás un correo electrónico de confirmación con
            un número de seguimiento. Podrás usar este número en nuestra plataforma o en el sitio del transportista para
            conocer el estado de tu entrega en tiempo real.
          </p>
        </section>
      </div>
    </div>
  );
}
