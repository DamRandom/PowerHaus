import { NextRequest, NextResponse } from 'next/server';
import {
  DomainError,
  ForbiddenError,
  UnauthorizedError,
  ValidationError,
} from '../domain/errors';

export function okResponse<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export async function parseJsonBody(request: NextRequest): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ValidationError('El cuerpo de la solicitud no contiene JSON válido.');
  }
}

/**
 * Extrae el correo de verificación antes de consultar repositorios para evitar
 * un oráculo de existencia (404 vs 401).
 *
 * IMPORTANTE: Esto NO es autenticación ni es suficiente para producción.
 */
export function requireCustomerEmailHeaderOrQuery(request: NextRequest): string {
  const provided =
    request.headers.get('x-customer-email') ||
    request.nextUrl.searchParams.get('email');

  if (!provided || !provided.trim()) {
    throw new UnauthorizedError(
      'Se requiere verificación de correo (x-customer-email o ?email=) para consultar este recurso.'
    );
  }

  return provided.trim().toLowerCase();
}

export function assertCustomerEmailMatches(
  providedEmail: string,
  ownerEmail: string
): void {
  if (providedEmail !== ownerEmail.trim().toLowerCase()) {
    throw new ForbiddenError('No tienes autorización para consultar este recurso.');
  }
}

/**
 * Manejador centralizado de errores API.
 * Nunca expone stack traces ni rutas del sistema de archivos.
 */
export function handleApiError(error: unknown) {
  if (error instanceof DomainError) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
        },
      },
      { status: error.statusCode }
    );
  }

  return NextResponse.json(
    {
      ok: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Ocurrió un error interno al procesar la solicitud.',
      },
    },
    { status: 500 }
  );
}
