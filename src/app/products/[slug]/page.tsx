import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getAllProducts, getProductBySlug } from '@/data/products';
import ProductDetailClient from './ProductDetailClient';

interface Props {
  params: Promise<{ slug: string }>;
}

/** Genera rutas estáticas para todos los productos en tiempo de build. */
export async function generateStaticParams() {
  return getAllProducts().map((p) => ({ slug: p.slug }));
}

/** Genera metadata dinámica por producto. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) return { title: 'Producto no encontrado' };
  return {
    title: product.seo.title || product.core.name,
    description: product.seo.description || product.core.description,
  };
}

/**
 * Página de detalle de producto.
 * Server Component — renderiza el producto encontrado o redirige a 404.
 */
export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params;
  const product = getProductBySlug(slug);

  if (!product) notFound();

  return <ProductDetailClient product={product} />;
}
