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

const BRAND_ATTRIBUTES = [
  'Materiales nobles',
  'Diseño minimalista',
  'Garantía extendida',
] as const;

export default async function HomePage() {
  const featured = await ProductService.getFeaturedProducts();

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className={styles.hero}>
        <div className={`container ${styles.heroContent}`}>
          <div className={styles.metaInfo}>
            <span className={styles.metaItem}>Colección 2026</span>
            <span className={styles.metaDivider} aria-hidden="true">
              ·
            </span>
            <span className={styles.metaItem}>Diseño atemporal</span>
          </div>

          <div className={styles.typographyWrapper}>
            <h1 className={`colossal-text ${styles.heroTitle}`}>
              PRECISIÓN <br />
              <span className={styles.italicAccent}>EN EL HOGAR.</span>
            </h1>
          </div>

          <div className={styles.bottomRow}>
            <p className={styles.heroDescription}>
              Electrodomésticos premium seleccionados por su ingeniería
              silenciosa, eficiencia energética y diseño atemporal.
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
                Selección destacada
              </span>
              <h2 className={styles.featuredTitle}>Electrodomésticos</h2>
            </div>

            <Link href="/products" className={`micro-text ${styles.viewAllLink}`}>
              Ver catálogo
            </Link>
          </div>

          <div className="product-grid">
            {featured.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                priority={index < 2}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── Brand Philosophy ─────────────────────────────────── */}
      <section className={styles.philosophySection}>
        <div className={`container ${styles.philosophyContainer}`}>
          <span className={`micro-text ${styles.philosophyLabel}`}>
            Nuestra Filosofía
          </span>

          <h2 className={styles.philosophyQuote}>
            &ldquo;Ingeniería silenciosa. Eliminamos lo superfluo. Solo queda la{' '}
            <i className={styles.philosophyAccent}>precisión esencial</i> para tu
            hogar.&rdquo;
          </h2>

          <ul className={styles.attributesList} aria-label="Atributos PowerHaus">
            {BRAND_ATTRIBUTES.map((attr) => (
              <li key={attr} className={styles.attributeItem}>
                {attr}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
