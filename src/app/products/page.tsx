import type { Metadata } from 'next';
import { ProductService } from '@/services/productService';
import {
  parseCatalogSort,
  parseOptionalPrice,
} from '@/server/application/validation/schemas';
import ProductsClient, { CatalogQueryState } from './ProductsClient';

export const metadata: Metadata = {
  title: 'Todos los electrodomésticos',
  description:
    'Explora el catálogo completo de electrodomésticos premium PowerHaus en refrigeración, lavado, cocina, entretenimiento y climatización.',
  alternates: {
    canonical: '/products',
  },
  openGraph: {
    title: 'Todos los electrodomésticos | PowerHaus',
    description:
      'Explora el catálogo completo de electrodomésticos premium PowerHaus en refrigeración, lavado, cocina, entretenimiento y climatización.',
    url: '/products',
  },
};

interface Props {
  searchParams: Promise<{
    category?: string;
    brand?: string;
    inStock?: string;
    minPrice?: string;
    maxPrice?: string;
    search?: string;
    sort?: string;
  }>;
}

/**
 * Página de catálogo `/products`.
 * Todo el filtrado, búsqueda y ordenamiento se ejecuta en el servidor
 * a través de ProductService -> CatalogService, reconstruyendo el estado desde la URL.
 */
export default async function ProductsPage({ searchParams }: Props) {
  const rawParams = await searchParams;

  const category = rawParams.category?.trim() || '';
  const brand = rawParams.brand?.trim() || '';
  const inStockOnly = rawParams.inStock === 'true';
  const minPrice = parseOptionalPrice(rawParams.minPrice);
  const maxPrice = parseOptionalPrice(rawParams.maxPrice);
  const search = rawParams.search?.trim() || '';
  const sort = parseCatalogSort(rawParams.sort);

  const [filteredProducts, allActiveProducts, categories, brands] =
    await Promise.all([
      ProductService.queryCatalog({
        category: category || undefined,
        brand: brand || undefined,
        inStock: inStockOnly ? true : undefined,
        minPrice,
        maxPrice,
        search: search || undefined,
        sort,
      }),
      ProductService.getAllProducts(),
      ProductService.getCatalogCategories(),
      ProductService.getCatalogBrands(),
    ]);

  // Normalizar slug de categoría/marca si vino por nombre o ID
  const matchedCat = categories.find(
    (c) =>
      c.slug.toLowerCase() === category.toLowerCase() ||
      c.id.toLowerCase() === category.toLowerCase() ||
      c.name.toLowerCase() === category.toLowerCase()
  );
  const matchedBrand = brands.find(
    (b) =>
      b.slug.toLowerCase() === brand.toLowerCase() ||
      b.id.toLowerCase() === brand.toLowerCase() ||
      b.name.toLowerCase() === brand.toLowerCase()
  );

  const initialQuery: CatalogQueryState = {
    category: matchedCat ? matchedCat.slug : category,
    brand: matchedBrand ? matchedBrand.slug : brand,
    inStock: inStockOnly,
    minPrice: minPrice !== undefined ? String(minPrice) : '',
    maxPrice: maxPrice !== undefined ? String(maxPrice) : '',
    search,
    sort,
  };

  const queryKey = `${initialQuery.search}|${initialQuery.minPrice}|${initialQuery.maxPrice}`;

  return (
    <ProductsClient
      key={queryKey}
      products={filteredProducts}
      totalCatalogCount={allActiveProducts.length}
      categories={categories}
      brands={brands}
      query={initialQuery}
    />
  );
}
