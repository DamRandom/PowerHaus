import { Product, ProductStatus } from '../entities/product';

export interface ProductQueryFilter {
  categoryId?: string;
  brandId?: string;
  status?: ProductStatus;
  featured?: boolean;
}

export interface ProductRepository {
  findAll(filter?: ProductQueryFilter): Promise<Product[]>;
  findById(id: string): Promise<Product | null>;
  findBySlug(slug: string): Promise<Product | null>;
  findBySku(sku: string): Promise<Product | null>;
}
