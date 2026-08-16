import React from 'react';
import { Metadata } from 'next';
import styles from '@/styles/prose.module.css';

export const metadata: Metadata = {
  title: 'Contacto | PowerHaus',
  description: 'Ponte en contacto con PowerHaus.',
};

export default function ContactPage() {
  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.pageTitle}>Contacto</h1>
      
      <div className={styles.grid2col}>
        <div className={styles.bodyText}>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Ponte en contacto</h2>
            <p>
              ¿Tienes preguntas sobre nuestros productos, necesitas ayuda con tu pedido o simplemente quieres saludarnos? 
              Estamos aquí para ayudarte. Completa el formulario o utiliza los canales directos.
            </p>
          </section>

          <section className={styles.section}>
            <h3 className={styles.sectionSubtitle}>Email</h3>
            <p>soporte@powerhaus.com</p>
          </section>

          <section className={styles.section}>
            <h3 className={styles.sectionSubtitle}>Teléfono</h3>
            <p>+1 (800) 123-4567<br/>Lunes a Viernes, 9am - 6pm EST</p>
          </section>
        </div>

        <div>
          <form 
            aria-label="Formulario de contacto"
            style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}
          >
            <div>
              <label htmlFor="name" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Nombre</label>
              <input
                type="text"
                id="name"
                placeholder="Ej. Juan Pérez"
                className="input"
                required
              />
            </div>
            
            <div>
              <label htmlFor="email" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Correo Electrónico</label>
              <input
                type="email"
                id="email"
                placeholder="ejemplo@correo.com"
                className="input"
                required
              />
            </div>

            <div>
              <label htmlFor="message" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Mensaje</label>
              <textarea
                id="message"
                placeholder="¿En qué te podemos ayudar?"
                rows={5}
                className="input"
                style={{ resize: 'vertical' }}
                required
              ></textarea>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ alignSelf: 'flex-start', marginTop: '1rem' }}
            >
              Enviar Mensaje
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
