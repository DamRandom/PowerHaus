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
import { CatalogSortOption } from '../validation/schemas';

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
  inStock?: boolean;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  sort?: CatalogSortOption;
  limit?: number;
  includeInactive?: boolean;
}

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Ordenamiento determinista del catálogo.
 * - relevance: destacados primero, luego disponibles, luego salesCount desc, luego id asc.
 * - best-sellers: salesCount desc, desempate determinista id asc.
 * - price-asc / price-desc: precio asc/desc, desempate id asc.
 * - name-asc: nombre alfabético es-PE, desempate id asc.
 */
function sortCatalogProducts(
  products: CatalogProduct[],
  sort: CatalogSortOption = 'relevance'
): CatalogProduct[] {
  const copy = [...products];
  copy.sort((a, b) => {
    switch (sort) {
      case 'best-sellers': {
        if (b.salesCount !== a.salesCount) return b.salesCount - a.salesCount;
        return a.id.localeCompare(b.id);
      }
      case 'price-asc': {
        if (a.price !== b.price) return a.price - b.price;
        return a.id.localeCompare(b.id);
      }
      case 'price-desc': {
        if (b.price !== a.price) return b.price - a.price;
        return a.id.localeCompare(b.id);
      }
      case 'name-asc': {
        const cmp = a.name.localeCompare(b.name, 'es-PE', { sensitivity: 'base' });
        if (cmp !== 0) return cmp;
        return a.id.localeCompare(b.id);
      }
      case 'relevance':
      default: {
        const featDiff = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
        if (featDiff !== 0) return featDiff;
        const stockDiff = Number(b.inStock) - Number(a.inStock);
        if (stockDiff !== 0) return stockDiff;
        if (b.salesCount !== a.salesCount) return b.salesCount - a.salesCount;
        return a.id.localeCompare(b.id);
      }
    }
  });
  return copy;
}

export class CatalogService {
  constructor(
    private readonly productRepo: ProductRepository,
    private readonly categoryRepo: CategoryRepository,
    private readonly brandRepo: BrandRepository,
    private readonly inventoryRepo: InventoryRepository
  ) {}

  /**
   * Devuelve los productos activos más vendidos ordenados por `salesCount` descendente
   * con desempate determinista por `id` ascendente.
   */
  async getBestSellers(limit = 6): Promise<CatalogProduct[]> {
    const safeLimit = Number.isInteger(limit) && limit > 0 ? limit : 6;
    return this.listProducts({
      sort: 'best-sellers',
      limit: safeLimit,
      includeInactive: false,
    });
  }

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
      const target = normalizeSearchText(params.category);
      const matched = categories.find(
        (c) =>
          normalizeSearchText(c.id) === target ||
          normalizeSearchText(c.slug) === target ||
          normalizeSearchText(c.name) === target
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
      const target = normalizeSearchText(params.brand);
      const matched = brands.find(
        (b) =>
          normalizeSearchText(b.id) === target ||
          normalizeSearchText(b.slug) === target ||
          normalizeSearchText(b.name) === target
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

    const normalizedQuery = params?.search ? normalizeSearchText(params.search) : '';

    let enriched = products
      .filter((p) => !allowedCategoryIds || allowedCategoryIds.has(p.categoryId))
      .map((p) => this.enrichProduct(p, categoryById, brandById, inventoryByProductId));

    // Filtro de disponibilidad
    if (typeof params?.inStock === 'boolean') {
      enriched = enriched.filter((p) => p.inStock === params.inStock);
    }

    // Filtro de rango de precios (PEN)
    if (typeof params?.minPrice === 'number' && Number.isFinite(params.minPrice)) {
      enriched = enriched.filter((p) => p.price >= params.minPrice!);
    }
    if (typeof params?.maxPrice === 'number' && Number.isFinite(params.maxPrice)) {
      enriched = enriched.filter((p) => p.price <= params.maxPrice!);
    }

    // Búsqueda por nombre, marca, modelo o SKU
    if (normalizedQuery) {
      enriched = enriched.filter((p) => {
        const haystack = [
          p.name,
          p.brandName ?? '',
          p.model,
          p.sku,
        ]
          .map(normalizeSearchText)
          .join(' ');
        return haystack.includes(normalizedQuery);
      });
    }

    const sorted = sortCatalogProducts(enriched, params?.sort ?? 'relevance');

    if (typeof params?.limit === 'number' && Number.isInteger(params.limit) && params.limit > 0) {
      return sorted.slice(0, params.limit);
    }

    return sorted;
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
