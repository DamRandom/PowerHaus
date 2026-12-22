import { NextRequest } from 'next/server';
import { getBackendServices } from '@/server/container';
import { handleApiError, okResponse } from '@/server/api/http';

interface Context {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, context: Context) {
  try {
    const { id } = await context.params;
    const { catalogService } = getBackendServices();
    const product = await catalogService.getProductByIdOrSlug(id);
    return okResponse(product);
  } catch (error) {
    return handleApiError(error);
  }
}
