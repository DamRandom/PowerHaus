import { Product } from '@/types';
import { CatalogProduct } from '@/server/application/services/CatalogService';
import { getBackendServices } from '@/server/container';
import { NotFoundError } from '@/server/domain/errors';

function toStorefrontProduct(p: CatalogProduct): Product {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    brandId: p.brandId,
    brandName: p.brandName ?? 'PowerHaus',
    categoryId: p.categoryId,
    categoryName: p.categoryName ?? 'Electrodomésticos',
    model: p.model,
    sku: p.sku,
    price: p.price,
    compareAtPrice: p.compareAtPrice ?? null,
    currency: p.currency,
    images: p.images,
    specifications: p.specifications,
    dimensions: p.dimensions,
    weight: p.weight,
    warranty: p.warranty,
    energyEfficiency: p.energyEfficiency,
    stock: p.stock,
    availableStock: p.availableStock,
    inStock: p.inStock,
    featured: Boolean(p.featured),
    status: p.status,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

/**
 * Fachada de lectura para Server Components del storefront.
 * Delega completamente en la capa de aplicación (CatalogService -> Repositories).
 */
export const ProductService = {
  async getAllProducts(): Promise<Product[]> {
    const { catalogService } = getBackendServices();
    const list = await catalogService.listProducts();
    return list.map(toStorefrontProduct);
  },

  async getFeaturedProducts(): Promise<Product[]> {
    const { catalogService } = getBackendServices();
    const list = await catalogService.listProducts({ featured: true });
    return list.map(toStorefrontProduct);
  },

  async getProductBySlug(slug: string): Promise<Product | undefined> {
    const { catalogService } = getBackendServices();
    try {
      const product = await catalogService.getProductBySlug(slug);
      return toStorefrontProduct(product);
    } catch (error) {
      if (error instanceof NotFoundError) return undefined;
      throw error;
    }
  },

  async getProductsByCategory(category: string): Promise<Product[]> {
    const { catalogService } = getBackendServices();
    const list = await catalogService.listProducts({ category });
    return list.map(toStorefrontProduct);
  },

  async getAllCategories(): Promise<string[]> {
    const { catalogService } = getBackendServices();
    const categories = await catalogService.listCategories(true);
    return categories.filter((c) => c.parentId === null).map((c) => c.name);
  },
};
