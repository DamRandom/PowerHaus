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
 * Consulta un cliente por ID.
 * LIMITACIÓN FASE 2: Requiere correo coincidente (x-customer-email o ?email=)
 * verificado ANTES de revelar si el ID existe. Esto NO sustituye autenticación real.
 */
export async function GET(request: NextRequest, context: Context) {
  try {
    const providedEmail = requireCustomerEmailHeaderOrQuery(request);
    const { id } = await context.params;
    const { customerService } = getBackendServices();
    const customer = await customerService.getCustomerById(id);

    assertCustomerEmailMatches(providedEmail, customer.email);

    return okResponse(customer);
  } catch (error) {
    return handleApiError(error);
  }
}
