import { InventoryRecord } from '../entities/inventory';
import { InsufficientStockError, ValidationError } from '../errors';

export function assertPositiveInteger(value: number, fieldName = 'quantity'): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new ValidationError(
      `El campo "${fieldName}" debe ser un número entero mayor a 0.`,
      { [fieldName]: 'Debe ser un entero positivo.' }
    );
  }
}

export function assertNonNegativeInteger(value: number, fieldName = 'stock'): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new ValidationError(
      `El campo "${fieldName}" no puede ser negativo ni decimal.`,
      { [fieldName]: 'Debe ser un entero mayor o igual a 0.' }
    );
  }
}

export function computeAvailableStock(record: Pick<InventoryRecord, 'stock' | 'reserved'>): number {
  return Math.max(0, record.stock - record.reserved);
}

export function assertSufficientStock(
  record: Pick<InventoryRecord, 'productId' | 'stock' | 'reserved'>,
  requestedQuantity: number
): void {
  assertPositiveInteger(requestedQuantity, 'quantity');
  const available = computeAvailableStock(record);
  if (requestedQuantity > available) {
    throw new InsufficientStockError(record.productId, requestedQuantity, available);
  }
}
