import { NextRequest } from 'next/server';
import { getBackendServices } from '@/server/container';
import { handleApiError, okResponse, parseJsonBody } from '@/server/api/http';

export async function POST(request: NextRequest) {
  try {
    const body = await parseJsonBody(request);
    const { orderService } = getBackendServices();
    const order = await orderService.createOrder(body);
    return okResponse(order, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
