import { Brand } from '../../domain/entities/brand';
import { Category } from '../../domain/entities/category';
import { Product } from '../../domain/entities/product';
import { NotFoundError } from '../../domain/errors';
import { BrandRepository } from '../../domain/repositories/BrandRepository';
import { CategoryRepository } from '../../domain/repositories/CategoryRepository';
import { InventoryRepository } from '../../domain/repositories/InventoryRepository';
import { ProductRepository } from '../../domain/repositories/ProductRepository';
import {
  assertPositiveInteger,
  computeAvailableStock,
} from '../../domain/rules/inventoryRules';

export interface CatalogProduct extends Product {
  availableStock: number;
  inStock: boolean;
  categoryName?: string;
  categorySlug?: string;
  brandName?: string;
  brandSlug?: string;
}

export interface ListProductsParams {
  category?: string;
  brand?: string;
  featured?: boolean;
  includeInactive?: boolean;
}

export class CatalogService {
  constructor(
    private readonly productRepo: ProductRepository,
    private readonly categoryRepo: CategoryRepository,
    private readonly brandRepo: BrandRepository,
    private readonly inventoryRepo: InventoryRepository
  ) {}

  async listProducts(params?: ListProductsParams): Promise<CatalogProduct[]> {
    const [categories, brands, inventoryList] = await Promise.all([
      this.categoryRepo.findAll(false),
      this.brandRepo.findAll(false),
      this.inventoryRepo.findAll(),
    ]);

    const categoryById = new Map(categories.map((c) => [c.id, c]));
    const brandById = new Map(brands.map((b) => [b.id, b]));
    const inventoryByProductId = new Map(inventoryList.map((i) => [i.productId, i]));

    // Resolver filtro de categoría por ID, slug o nombre (incluyendo subcategorías)
    let allowedCategoryIds: Set<string> | null = null;
    if (params?.category) {
      const target = params.category.trim().toLowerCase();
      const matched = categories.find(
        (c) =>
          c.id.toLowerCase() === target ||
          c.slug.toLowerCase() === target ||
          c.name.toLowerCase() === target
      );
      if (!matched) {
        return [];
      }
      allowedCategoryIds = new Set([matched.id]);
      for (const c of categories) {
        if (c.parentId === matched.id) {
          allowedCategoryIds.add(c.id);
        }
      }
    }

    // Resolver filtro de marca por ID, slug o nombre
    let matchedBrandId: string | undefined;
    if (params?.brand) {
      const target = params.brand.trim().toLowerCase();
      const matched = brands.find(
        (b) =>
          b.id.toLowerCase() === target ||
          b.slug.toLowerCase() === target ||
          b.name.toLowerCase() === target
      );
      if (!matched) {
        return [];
      }
      matchedBrandId = matched.id;
    }

    const products = await this.productRepo.findAll({
      status: params?.includeInactive ? undefined : 'ACTIVE',
      brandId: matchedBrandId,
      featured: params?.featured,
    });

    return products
      .filter((p) => !allowedCategoryIds || allowedCategoryIds.has(p.categoryId))
      .map((p) => this.enrichProduct(p, categoryById, brandById, inventoryByProductId));
  }

  async getProductById(id: string, includeInactive = false): Promise<CatalogProduct> {
    const product = await this.productRepo.findById(id);
    if (!product || (!includeInactive && product.status !== 'ACTIVE')) {
      throw new NotFoundError('Producto', id);
    }
    return this.enrichSingleProduct(product);
  }

  async getProductBySlug(slug: string, includeInactive = false): Promise<CatalogProduct> {
    const product = await this.productRepo.findBySlug(slug);
    if (!product || (!includeInactive && product.status !== 'ACTIVE')) {
      throw new NotFoundError('Producto', slug);
    }
    return this.enrichSingleProduct(product);
  }

  async getProductByIdOrSlug(identifier: string, includeInactive = false): Promise<CatalogProduct> {
    const byId = await this.productRepo.findById(identifier);
    const product = byId ?? (await this.productRepo.findBySlug(identifier));
    if (!product || (!includeInactive && product.status !== 'ACTIVE')) {
      throw new NotFoundError('Producto', identifier);
    }
    return this.enrichSingleProduct(product);
  }

  async listCategories(onlyActive = true): Promise<Category[]> {
    return this.categoryRepo.findAll(onlyActive);
  }

  async listBrands(onlyActive = true): Promise<Brand[]> {
    return this.brandRepo.findAll(onlyActive);
  }

  async checkAvailability(
    productId: string,
    quantity = 1
  ): Promise<{ productId: string; available: number; requested: number; isAvailable: boolean }> {
    assertPositiveInteger(quantity, 'quantity');
    const product = await this.productRepo.findById(productId);
    if (!product || product.status !== 'ACTIVE') {
      throw new NotFoundError('Producto', productId);
    }
    const inv = await this.inventoryRepo.findByProductId(productId);
    const available = inv ? computeAvailableStock(inv) : 0;
    return {
      productId,
      available,
      requested: quantity,
      isAvailable: available >= quantity,
    };
  }

  private async enrichSingleProduct(product: Product): Promise<CatalogProduct> {
    const [category, brand, inv] = await Promise.all([
      this.categoryRepo.findById(product.categoryId),
      this.brandRepo.findById(product.brandId),
      this.inventoryRepo.findByProductId(product.id),
    ]);
    const availableStock = inv ? computeAvailableStock(inv) : 0;
    return {
      ...product,
      stock: inv ? inv.stock : product.stock,
      availableStock,
      inStock: availableStock > 0,
      categoryName: category?.name,
      categorySlug: category?.slug,
      brandName: brand?.name,
      brandSlug: brand?.slug,
    };
  }

  private enrichProduct(
    product: Product,
    categoryById: Map<string, Category>,
    brandById: Map<string, Brand>,
    inventoryByProductId: Map<string, { stock: number; reserved: number }>
  ): CatalogProduct {
    const category = categoryById.get(product.categoryId);
    const brand = brandById.get(product.brandId);
    const inv = inventoryByProductId.get(product.id);
    const availableStock = inv ? computeAvailableStock(inv) : 0;

    return {
      ...product,
      stock: inv ? inv.stock : product.stock,
      availableStock,
      inStock: availableStock > 0,
      categoryName: category?.name,
      categorySlug: category?.slug,
      brandName: brand?.name,
      brandSlug: brand?.slug,
    };
  }
}
