import type { MetadataRoute } from 'next';
import { ProductService } from '@/services/productService';
import { STORE_CONFIG } from '@/config/store';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = STORE_CONFIG.siteUrl.replace(/\/$/, '');
  const products = await ProductService.getAllProducts();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${baseUrl}/products`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/shipping`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/returns`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/warranty`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/contact`, changeFrequency: 'monthly', priority: 0.6 },
  ];

  const productRoutes: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${baseUrl}/products/${product.slug}`,
    lastModified: new Date(product.updatedAt),
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  return [...staticRoutes, ...productRoutes];
}
