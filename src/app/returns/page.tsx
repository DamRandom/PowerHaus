import React from 'react';
import { Metadata } from 'next';
import styles from '@/styles/prose.module.css';

export const metadata: Metadata = {
  title: 'Devoluciones | PowerHaus',
  description: 'Política de devoluciones de PowerHaus.',
};

export default function ReturnsPage() {
  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.pageTitle}>Devoluciones</h1>
      <div className={styles.bodyText}>
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Política de Devolución</h2>
          <p>
            Queremos que estés completamente satisfecho con tu compra. Si por alguna razón no lo estás, 
            puedes devolver los artículos no utilizados dentro de los 30 días posteriores a la recepción 
            para obtener un reembolso completo o cambio.
          </p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Proceso de Devolución</h2>
          <ol className={styles.list}>
            <li>Inicia sesión en tu cuenta y dirígete a tu historial de pedidos.</li>
            <li>Selecciona el pedido que contiene los artículos a devolver y haz clic en &quot;Solicitar devolución&quot;.</li>
            <li>Imprime la etiqueta de envío prepagada proporcionada.</li>
            <li>Empaqueta el artículo de forma segura en su caja original, incluyendo manuales y accesorios.</li>
            <li>Deja el paquete en cualquier sucursal de nuestro transportista asociado.</li>
          </ol>
        </section>
        
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Excepciones</h2>
          <p>
            Los artículos personalizados o en liquidación no son elegibles para devoluciones. El artículo debe 
            estar en las mismas condiciones en que lo recibiste para que el reembolso sea procesado con éxito.
          </p>
        </section>
      </div>
    </div>
  );
}
