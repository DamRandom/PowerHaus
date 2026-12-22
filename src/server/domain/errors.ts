/**
 * Errores de dominio e infraestructura del backend PowerHaus.
 * Permiten traducir fallos de negocio a códigos HTTP sin filtrar detalles internos.
 */

export class DomainError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly details?: Record<string, string>;

  constructor(
    message: string,
    code: string,
    statusCode: number,
    details?: Record<string, string>
  ) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export class ValidationError extends DomainError {
  constructor(message: string, details?: Record<string, string>) {
    super(message, 'VALIDATION_ERROR', 400, details);
  }
}

export class UnauthorizedError extends DomainError {
  constructor(message = 'Se requiere verificación de acceso.') {
    super(message, 'UNAUTHORIZED', 401);
  }
}

export class ForbiddenError extends DomainError {
  constructor(message = 'No tienes permiso para acceder a este recurso.') {
    super(message, 'FORBIDDEN', 403);
  }
}

export class NotFoundError extends DomainError {
  constructor(resource: string, identifier?: string) {
    const suffix = identifier ? ` (${identifier})` : '';
    super(`${resource} no encontrado${suffix}.`, 'NOT_FOUND', 404);
  }
}

export class ConflictError extends DomainError {
  constructor(message: string) {
    super(message, 'CONFLICT', 409);
  }
}

export class InsufficientStockError extends DomainError {
  public readonly productId: string;
  public readonly requested: number;
  public readonly available: number;

  constructor(productId: string, requested: number, available: number) {
    super(
      `Stock insuficiente para el producto ${productId}: solicitado ${requested}, disponible ${available}.`,
      'INSUFFICIENT_STOCK',
      409
    );
    this.productId = productId;
    this.requested = requested;
    this.available = available;
  }
}

export class InvalidStateTransitionError extends DomainError {
  constructor(fromStatus: string, toStatus: string) {
    super(
      `Transición de estado no permitida: ${fromStatus} -> ${toStatus}.`,
      'INVALID_STATE_TRANSITION',
      409
    );
  }
}

export class StorageError extends DomainError {
  constructor(message = 'Error interno de persistencia de datos.') {
    super(message, 'STORAGE_ERROR', 500);
  }
}
