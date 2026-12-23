import { Product } from '../../domain/entities/product';
import {
  ProductQueryFilter,
  ProductRepository,
} from '../../domain/repositories/ProductRepository';
import { JsonFileStore } from '../storage/JsonFileStore';

function isProductArray(data: unknown): data is Product[] {
  return (
    Array.isArray(data) &&
    data.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as Product).id === 'string' &&
        typeof (item as Product).slug === 'string' &&
        typeof (item as Product).sku === 'string' &&
        typeof (item as Product).price === 'number' &&
        (item as Product).currency === 'PEN' &&
        typeof (item as Product).salesCount === 'number' &&
        Number.isInteger((item as Product).salesCount) &&
        (item as Product).salesCount >= 0
    )
  );
}

export class JsonProductRepository implements ProductRepository {
  private readonly store: JsonFileStore<Product[]>;

  constructor(filePath: string) {
    this.store = new JsonFileStore<Product[]>({
      filePath,
      defaultValue: () => [],
      validate: isProductArray,
    });
  }

  async findAll(filter?: ProductQueryFilter): Promise<Product[]> {
    const products = await this.store.read();
    return products.filter((p) => {
      if (filter?.status && p.status !== filter.status) return false;
      if (filter?.categoryId && p.categoryId !== filter.categoryId) return false;
      if (filter?.brandId && p.brandId !== filter.brandId) return false;
      if (typeof filter?.featured === 'boolean' && Boolean(p.featured) !== filter.featured) {
        return false;
      }
      return true;
    });
  }

  async findById(id: string): Promise<Product | null> {
    const products = await this.store.read();
    return products.find((p) => p.id === id) ?? null;
  }

  async findBySlug(slug: string): Promise<Product | null> {
    const products = await this.store.read();
    return products.find((p) => p.slug === slug) ?? null;
  }

  async findBySku(sku: string): Promise<Product | null> {
    const products = await this.store.read();
    return products.find((p) => p.sku.toLowerCase() === sku.toLowerCase()) ?? null;
  }
}
