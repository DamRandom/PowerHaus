import React from 'react';
import type { Metadata } from 'next';
import { STORE_CONFIG } from '@/config/store';
import styles from '@/styles/prose.module.css';
import ContactForm from './ContactForm';

export const metadata: Metadata = {
  title: 'Contacto',
  description:
    'Ponte en contacto con PowerHaus para consultas sobre electrodomésticos, especificaciones técnicas y entregas en Perú.',
  alternates: {
    canonical: '/contact',
  },
  openGraph: {
    title: 'Contacto | PowerHaus',
    description:
      'Ponte en contacto con PowerHaus para consultas sobre electrodomésticos, especificaciones técnicas y entregas en Perú.',
    url: '/contact',
  },
};

export default function ContactPage() {
  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.pageTitle}>Contacto</h1>

      <div className={styles.grid2col}>
        <div className={styles.bodyText}>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Asesoría en electrodomésticos</h2>
            <p>
              ¿Tienes consultas sobre medidas, materiales, disponibilidad o
              coordinación de entrega? Escríbenos a través del formulario o por
              nuestros canales de atención.
            </p>
          </section>

          <section className={styles.section}>
            <h3 className={styles.sectionSubtitle}>Correo electrónico</h3>
            <p>{STORE_CONFIG.contact.emailPlaceholder}</p>
          </section>

          <section className={styles.section}>
            <h3 className={styles.sectionSubtitle}>Teléfono / WhatsApp</h3>
            <p>
              {STORE_CONFIG.contact.phonePlaceholder}
              <br />
              {STORE_CONFIG.contact.hoursPlaceholder}
            </p>
          </section>

          <section className={styles.section}>
            <h3 className={styles.sectionSubtitle}>Ubicación</h3>
            <p>{STORE_CONFIG.contact.locationPlaceholder}</p>
          </section>
        </div>

        <div>
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
