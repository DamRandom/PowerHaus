import { getBackendServices } from '@/server/container';
import { handleApiError, okResponse } from '@/server/api/http';

export async function GET() {
  try {
    const { catalogService } = getBackendServices();
    const categories = await catalogService.listCategories(true);
    return okResponse({
      items: categories,
      total: categories.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
