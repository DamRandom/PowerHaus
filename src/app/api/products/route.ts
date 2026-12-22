import { NextRequest } from 'next/server';
import { getBackendServices } from '@/server/container';
import { handleApiError, okResponse } from '@/server/api/http';

export async function GET(request: NextRequest) {
  try {
    const { catalogService } = getBackendServices();
    const { searchParams } = request.nextUrl;

    const category = searchParams.get('category') || undefined;
    const brand = searchParams.get('brand') || undefined;
    const featuredParam = searchParams.get('featured');
    const featured =
      featuredParam === 'true'
        ? true
        : featuredParam === 'false'
          ? false
          : undefined;

    const products = await catalogService.listProducts({
      category,
      brand,
      featured,
    });

    return okResponse({
      items: products,
      total: products.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
