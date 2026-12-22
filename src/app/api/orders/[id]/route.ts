import { NextRequest } from 'next/server';
import { getBackendServices } from '@/server/container';
import {
  assertCustomerEmailAccess,
  handleApiError,
  okResponse,
} from '@/server/api/http';

interface Context {
  params: Promise<{ id: string }>;
}

/**
 * Consulta un pedido por ID.
 * LIMITACIÓN FASE 2: Requiere verificación de correo (?email= o x-customer-email)
 * del propietario del pedido como protección temporal previa a autenticación real.
 */
export async function GET(request: NextRequest, context: Context) {
  try {
    const { id } = await context.params;
    const { orderService, customerService } = getBackendServices();
    const order = await orderService.getOrderById(id);
    const owner = await customerService.getCustomerById(order.customerId);

    assertCustomerEmailAccess(request, owner.email);

    return okResponse(order);
  } catch (error) {
    return handleApiError(error);
  }
}
