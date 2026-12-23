import { Product } from '@/types';
import {
  CatalogProduct,
  ListProductsParams,
} from '@/server/application/services/CatalogService';
import { getBackendServices } from '@/server/container';
import { NotFoundError } from '@/server/domain/errors';

export interface CatalogFilterOption {
  id: string;
  slug: string;
  name: string;
}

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

  async queryCatalog(params?: ListProductsParams): Promise<Product[]> {
    const { catalogService } = getBackendServices();
    const list = await catalogService.listProducts(params);
    return list.map(toStorefrontProduct);
  },

  async getBestSellers(limit = 6): Promise<Product[]> {
    const { catalogService } = getBackendServices();
    const list = await catalogService.getBestSellers(limit);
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

  async getCatalogCategories(): Promise<CatalogFilterOption[]> {
    const { catalogService } = getBackendServices();
    const categories = await catalogService.listCategories(true);
    return categories
      .filter((c) => c.parentId === null)
      .map((c) => ({ id: c.id, slug: c.slug, name: c.name }));
  },

  async getCatalogBrands(): Promise<CatalogFilterOption[]> {
    const { catalogService } = getBackendServices();
    const brands = await catalogService.listBrands(true);
    return brands.map((b) => ({ id: b.id, slug: b.slug, name: b.name }));
  },
};
