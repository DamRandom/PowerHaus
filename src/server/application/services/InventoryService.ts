import crypto from 'node:crypto';
import {
  InventoryAvailability,
  InventoryMovement,
  InventoryRecord,
} from '../../domain/entities/inventory';
import { NotFoundError, ValidationError } from '../../domain/errors';
import { InventoryRepository } from '../../domain/repositories/InventoryRepository';
import {
  assertNonNegativeInteger,
  assertPositiveInteger,
  assertSufficientStock,
  computeAvailableStock,
} from '../../domain/rules/inventoryRules';

export class InventoryService {
  constructor(private readonly inventoryRepo: InventoryRepository) {}

  async getAvailability(productId: string): Promise<InventoryAvailability> {
    const record = await this.inventoryRepo.findByProductId(productId);
    if (!record) {
      throw new NotFoundError('Inventario', productId);
    }
    const available = computeAvailableStock(record);
    return {
      productId: record.productId,
      sku: record.sku,
      stock: record.stock,
      reserved: record.reserved,
      available,
      inStock: available > 0,
      updatedAt: record.updatedAt,
    };
  }

  async getRecord(productId: string): Promise<InventoryRecord> {
    const record = await this.inventoryRepo.findByProductId(productId);
    if (!record) {
      throw new NotFoundError('Inventario', productId);
    }
    return record;
  }

  async reserveStock(
    productId: string,
    quantity: number,
    referenceId?: string
  ): Promise<InventoryRecord> {
    assertPositiveInteger(quantity, 'quantity');
    const record = await this.getRecord(productId);
    assertSufficientStock(record, quantity);

    const now = new Date().toISOString();
    const movement: InventoryMovement = {
      id: `mov-${crypto.randomUUID()}`,
      productId,
      type: 'RESERVATION',
      quantityDelta: -quantity,
      previousStock: record.stock,
      newStock: record.stock,
      referenceId,
      reason: 'Reserva de stock por pedido',
      createdAt: now,
    };

    const updated: InventoryRecord = {
      ...record,
      reserved: record.reserved + quantity,
      updatedAt: now,
      movements: [...record.movements, movement],
    };

    return this.inventoryRepo.save(updated);
  }

  async releaseStock(
    productId: string,
    quantity: number,
    referenceId?: string
  ): Promise<InventoryRecord> {
    assertPositiveInteger(quantity, 'quantity');
    const record = await this.getRecord(productId);

    if (quantity > record.reserved) {
      throw new ValidationError(
        `No se puede liberar ${quantity} unidades; solo hay ${record.reserved} reservadas.`
      );
    }

    const now = new Date().toISOString();
    const movement: InventoryMovement = {
      id: `mov-${crypto.randomUUID()}`,
      productId,
      type: 'RELEASE',
      quantityDelta: quantity,
      previousStock: record.stock,
      newStock: record.stock,
      referenceId,
      reason: 'Liberación de reserva de stock',
      createdAt: now,
    };

    const updated: InventoryRecord = {
      ...record,
      reserved: record.reserved - quantity,
      updatedAt: now,
      movements: [...record.movements, movement],
    };

    return this.inventoryRepo.save(updated);
  }

  async commitSale(
    productId: string,
    quantity: number,
    referenceId?: string
  ): Promise<InventoryRecord> {
    assertPositiveInteger(quantity, 'quantity');
    const record = await this.getRecord(productId);

    const nextStock = record.stock - quantity;
    const nextReserved = Math.max(0, record.reserved - quantity);
    assertNonNegativeInteger(nextStock, 'stock');

    const now = new Date().toISOString();
    const movement: InventoryMovement = {
      id: `mov-${crypto.randomUUID()}`,
      productId,
      type: 'SALE',
      quantityDelta: -quantity,
      previousStock: record.stock,
      newStock: nextStock,
      referenceId,
      reason: 'Descuento de inventario por venta confirmada',
      createdAt: now,
    };

    const updated: InventoryRecord = {
      ...record,
      stock: nextStock,
      reserved: nextReserved,
      updatedAt: now,
      movements: [...record.movements, movement],
    };

    return this.inventoryRepo.save(updated);
  }

  async adjustStock(
    productId: string,
    quantityDelta: number,
    reason: string
  ): Promise<InventoryRecord> {
    if (!Number.isInteger(quantityDelta) || quantityDelta === 0) {
      throw new ValidationError('El ajuste de stock debe ser un entero distinto de 0.', {
        quantityDelta: 'Debe ser un entero distinto de 0.',
      });
    }

    const record = await this.getRecord(productId);
    const nextStock = record.stock + quantityDelta;
    if (nextStock < 0) {
      throw new ValidationError('El ajuste produciría stock negativo.', {
        quantityDelta: `Stock actual: ${record.stock}. No puede quedar por debajo de 0.`,
      });
    }
    if (nextStock < record.reserved) {
      throw new ValidationError(
        `El stock resultante (${nextStock}) no puede ser menor al stock reservado (${record.reserved}).`
      );
    }

    const now = new Date().toISOString();
    const movement: InventoryMovement = {
      id: `mov-${crypto.randomUUID()}`,
      productId,
      type: quantityDelta > 0 ? 'RESTOCK' : 'ADJUSTMENT',
      quantityDelta,
      previousStock: record.stock,
      newStock: nextStock,
      reason: reason.trim() || 'Ajuste de inventario',
      createdAt: now,
    };

    const updated: InventoryRecord = {
      ...record,
      stock: nextStock,
      updatedAt: now,
      movements: [...record.movements, movement],
    };

    return this.inventoryRepo.save(updated);
  }
}
