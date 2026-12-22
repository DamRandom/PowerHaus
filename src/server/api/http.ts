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
 * Guardia temporal de privacidad (Fase 2, previa a autenticación real en Fase 3):
 * Exige que el solicitante proporcione el correo electrónico del propietario del
 * recurso mediante query `?email=` o cabecera `x-customer-email` para evitar
 * enumeración libre de datos privados por ID.
 */
export function assertCustomerEmailAccess(
  request: NextRequest,
  ownerEmail: string
): void {
  const provided =
    request.nextUrl.searchParams.get('email') ||
    request.headers.get('x-customer-email');

  if (!provided || !provided.trim()) {
    throw new UnauthorizedError(
      'Se requiere verificación de correo (?email= o x-customer-email) para consultar este recurso.'
    );
  }

  if (provided.trim().toLowerCase() !== ownerEmail.trim().toLowerCase()) {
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
