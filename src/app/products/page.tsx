import type { Metadata } from 'next';
import { ProductService } from '@/services/productService';
import ProductsClient from './ProductsClient';

export const metadata: Metadata = {
  title: 'Catálogo',
  description:
    'Explora el catálogo completo de electrodomésticos premium PowerHaus en refrigeración, lavado, cocina, entretenimiento y climatización.',
  alternates: {
    canonical: '/products',
  },
  openGraph: {
    title: 'Catálogo | PowerHaus',
    description:
      'Explora el catálogo completo de electrodomésticos premium PowerHaus en refrigeración, lavado, cocina, entretenimiento y climatización.',
    url: '/products',
  },
};

interface Props {
  searchParams: Promise<{ category?: string }>;
}

/**
 * Página de catálogo de productos.
 * Server Component: carga datos desde ProductService y lee el filtro inicial de categoría.
 */
export default async function ProductsPage({ searchParams }: Props) {
  const [products, categories, params] = await Promise.all([
    ProductService.getAllProducts(),
    ProductService.getAllCategories(),
    searchParams,
  ]);

  const requestedCategory = params.category ?? null;
  const initialCategory =
    requestedCategory && categories.includes(requestedCategory)
      ? requestedCategory
      : null;

  return (
    <ProductsClient
      key={initialCategory ?? 'all'}
      products={products}
      categories={categories}
      initialCategory={initialCategory}
    />
  );
}
