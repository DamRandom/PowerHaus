import type { Metadata } from 'next';
import Link from 'next/link';
import { ProductService } from '@/services/productService';
import ProductCard from '@/components/product/ProductCard';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: {
    absolute: 'PowerHaus | Electrodomésticos Premium',
  },
  description:
    'Electrodomésticos premium de diseño contemporáneo y alta eficiencia energética para el hogar en Perú.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'PowerHaus | Electrodomésticos Premium',
    description:
      'Electrodomésticos premium de diseño contemporáneo y alta eficiencia energética para el hogar en Perú.',
    url: '/',
  },
};

/**
 * HomePage "Quiet Luxury"
 * Uses React Server Components (RSC) and async data fetching.
 */
export default async function HomePage() {
  // Fetch data asynchronously (simulating real DB interaction)
  const featured = await ProductService.getFeaturedProducts();

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className={styles.hero}>
        <div className={`container ${styles.heroContent}`}>
          <div className={styles.metaInfo}>
            <span className="micro-text">Colección 2026</span>
            <span className={`micro-text ${styles.metaRight}`}>
              Diseño <br /> Atemporal
            </span>
          </div>

          <div className={styles.typographyWrapper}>
            <h1 className={`colossal-text ${styles.heroTitle}`}>
              ESPACIOS <br />
              <span className={styles.italicAccent}>CON ALMA.</span>
            </h1>
          </div>

          <div className={styles.bottomRow}>
            <p className={styles.heroDescription}>
              Electrodomésticos de diseño contemporáneo seleccionados para quienes
              buscan precisión, eficiencia energética y estética atemporal.
            </p>

            <Link href="/products" className="btn btn-primary magnetic-hover">
              Explorar Catálogo
            </Link>
          </div>
        </div>
      </section>

      {/* ── Featured Products ─────────────────────────────────── */}
      <section id="featured" className={styles.featuredSection}>
        <div className="container">
          <div className={styles.featuredHeader}>
            <div>
              <span className={`micro-text ${styles.featuredLabel}`}>
                01 // Destacados
              </span>
              <h2 className={styles.featuredTitle}>
                Colección Principal
              </h2>
            </div>
            
            <Link href="/products" className={`micro-text ${styles.viewAllLink}`}>
              Ver todo el catálogo
            </Link>
          </div>

          <div className="product-grid">
            {featured.map((product, index) => (
              <ProductCard key={product.id} product={product} priority={index === 0} />
            ))}
          </div>
        </div>
      </section>

      {/* ── Brand Statement ───────────────────────────────────── */}
      <section className={styles.philosophySection}>
        <div className={`container ${styles.philosophyContainer}`}>
          <span className={`micro-text ${styles.philosophyLabel}`}>
            Nuestra Filosofía
          </span>

          <h2 className={styles.philosophyQuote}>
            &ldquo;Reducimos el ruido. Eliminamos lo superfluo. <br />
            Solo queda la <i className={styles.philosophyAccent}>esencia pura</i> del hogar.&rdquo;
          </h2>

          <div className={styles.featuresGrid}>
            {[
              { num: '01', title: 'Materiales Nobles' },
              { num: '02', title: 'Diseño Minimalista' },
              { num: '03', title: 'Garantía Extendida' },
            ].map((f) => (
              <div key={f.num} className={styles.featureItem}>
                <span className={`micro-text ${styles.featureNum}`}>
                  {f.num}
                </span>
                <span className={styles.featureTitle}>
                  {f.title}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}