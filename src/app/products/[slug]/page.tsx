import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductService } from '@/services/productService';
import ProductDetailClient from './ProductDetailClient';

interface Props {
  params: Promise<{ slug: string }>;
}

/** Genera rutas estáticas para todos los productos activos en tiempo de build. */
export async function generateStaticParams() {
  const products = await ProductService.getAllProducts();
  return products.map((p) => ({ slug: p.slug }));
}

/** Genera metadata dinámica por producto. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await ProductService.getProductBySlug(slug);
  if (!product) return { title: 'Producto no encontrado' };

  const title = product.name;
  const description = product.description;
  const mainImage = product.images[0] ?? '/products/appliances/refrigerator.svg';

  return {
    title,
    description,
    alternates: {
      canonical: `/products/${product.slug}`,
    },
    openGraph: {
      title: `${title} | PowerHaus`,
      description,
      url: `/products/${product.slug}`,
      images: [
        {
          url: mainImage,
          alt: product.name,
        },
      ],
    },
  };
}

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params;
  const product = await ProductService.getProductBySlug(slug);

  if (!product) notFound();

  return <ProductDetailClient product={product} />;
}
