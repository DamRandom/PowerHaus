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
 * Consulta un cliente por ID.
 * LIMITACIÓN FASE 2: Requiere verificación de correo (?email= o x-customer-email)
 * como protección temporal previa a la autenticación real en Fase 3.
 */
export async function GET(request: NextRequest, context: Context) {
  try {
    const { id } = await context.params;
    const { customerService } = getBackendServices();
    const customer = await customerService.getCustomerById(id);

    assertCustomerEmailAccess(request, customer.email);

    return okResponse(customer);
  } catch (error) {
    return handleApiError(error);
  }
}
