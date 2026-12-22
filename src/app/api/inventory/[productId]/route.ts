import { NextRequest } from 'next/server';
import { getBackendServices } from '@/server/container';
import { handleApiError, okResponse } from '@/server/api/http';

interface Context {
  params: Promise<{ productId: string }>;
}

export async function GET(_request: NextRequest, context: Context) {
  try {
    const { productId } = await context.params;
    const { inventoryService } = getBackendServices();
    const availability = await inventoryService.getAvailability(productId);
    return okResponse(availability);
  } catch (error) {
    return handleApiError(error);
  }
}
