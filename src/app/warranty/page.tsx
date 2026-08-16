import React from 'react';
import { Metadata } from 'next';
import styles from '@/styles/prose.module.css';

export const metadata: Metadata = {
  title: 'Garantía | PowerHaus',
  description: 'Información sobre la garantía de los productos PowerHaus.',
};

export default function WarrantyPage() {
  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.pageTitle}>Garantía</h1>
      <div className={styles.bodyText}>
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Garantía PowerHaus</h2>
          <p>
            Construimos equipamiento de precisión hecho para durar. Todos nuestros productos PowerHaus vienen
            con una garantía limitada de 2 años contra defectos de fabricación y materiales desde la fecha 
            de compra original.
          </p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>¿Qué cubre esta garantía?</h2>
          <ul className={styles.list}>
            <li>Defectos en los materiales utilizados para fabricar el producto.</li>
            <li>Defectos de mano de obra bajo condiciones normales de uso.</li>
            <li>Roturas de componentes internos no relacionadas con mal uso o caídas severas.</li>
          </ul>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>¿Qué NO cubre?</h2>
          <p>
            Nuestra garantía no cubre el desgaste normal, daños causados por mal uso, accidentes, negligencia, 
            o modificaciones no autorizadas al producto. Tampoco cubre daños cosméticos como rasguños y abolladuras.
          </p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Hacer un reclamo</h2>
          <p>
            Si crees que tu producto tiene un defecto cubierto por esta garantía, por favor contacta a nuestro 
            equipo de soporte a través de la página de contacto con tu comprobante de compra y fotos del problema.
          </p>
        </section>
      </div>
    </div>
  );
}
