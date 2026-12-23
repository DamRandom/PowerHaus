import { NextRequest } from 'next/server';
import { getBackendServices } from '@/server/container';
import { handleApiError, okResponse } from '@/server/api/http';
import {
  parseCatalogSort,
  parseOptionalPrice,
} from '@/server/application/validation/schemas';

export async function GET(request: NextRequest) {
  try {
    const { catalogService } = getBackendServices();
    const { searchParams } = request.nextUrl;

    const category = searchParams.get('category') || undefined;
    const brand = searchParams.get('brand') || undefined;
    const search = searchParams.get('search') || undefined;
    const sort = parseCatalogSort(searchParams.get('sort'));
    const minPrice = parseOptionalPrice(searchParams.get('minPrice'));
    const maxPrice = parseOptionalPrice(searchParams.get('maxPrice'));

    const featuredParam = searchParams.get('featured');
    const featured =
      featuredParam === 'true'
        ? true
        : featuredParam === 'false'
          ? false
          : undefined;

    const inStockParam = searchParams.get('inStock');
    const inStock =
      inStockParam === 'true'
        ? true
        : inStockParam === 'false'
          ? false
          : undefined;

    const limitParam = searchParams.get('limit');
    const parsedLimit = limitParam ? Number(limitParam) : undefined;
    const limit =
      parsedLimit && Number.isInteger(parsedLimit) && parsedLimit > 0
        ? parsedLimit
        : undefined;

    const products = await catalogService.listProducts({
      category,
      brand,
      featured,
      inStock,
      minPrice,
      maxPrice,
      search,
      sort,
      limit,
    });

    return okResponse({
      items: products,
      total: products.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
