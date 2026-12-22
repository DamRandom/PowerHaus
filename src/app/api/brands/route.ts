import { getBackendServices } from '@/server/container';
import { handleApiError, okResponse } from '@/server/api/http';

export async function GET() {
  try {
    const { catalogService } = getBackendServices();
    const brands = await catalogService.listBrands(true);
    return okResponse({
      items: brands,
      total: brands.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
