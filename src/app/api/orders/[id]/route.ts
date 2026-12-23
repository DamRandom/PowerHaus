import { NextRequest } from 'next/server';
import { getBackendServices } from '@/server/container';
import {
  assertCustomerEmailMatches,
  handleApiError,
  okResponse,
  requireCustomerEmailHeaderOrQuery,
} from '@/server/api/http';

interface Context {
  params: Promise<{ id: string }>;
}

/**
 * Consulta un pedido por ID.
 * LIMITACIÓN FASE 2: Requiere correo coincidente del propietario (x-customer-email o ?email=)
 * verificado ANTES de revelar si el ID existe. Esto NO sustituye autenticación real.
 */
export async function GET(request: NextRequest, context: Context) {
  try {
    const providedEmail = requireCustomerEmailHeaderOrQuery(request);
    const { id } = await context.params;
    const { orderService, customerService } = getBackendServices();
    const order = await orderService.getOrderById(id);
    const owner = await customerService.getCustomerById(order.customerId);

    assertCustomerEmailMatches(providedEmail, owner.email);

    return okResponse(order);
  } catch (error) {
    return handleApiError(error);
  }
}
