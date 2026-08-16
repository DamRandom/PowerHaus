import type { Metadata } from 'next';
import { getAllProducts, getAllCategories } from '@/data/products';
import ProductsClient from './ProductsClient';

export const metadata: Metadata = {
  title: 'Catálogo',
  description: 'Explora nuestra colección completa de equipamiento premium.',
};

/**
 * Página de catálogo de productos.
 * Server Component: carga datos en el servidor.
 * La lógica interactiva de filtros está en ProductsClient.
 */
export default function ProductsPage() {
  const products = getAllProducts();
  const categories = getAllCategories();

  return <ProductsClient products={products} categories={categories} />;
}
