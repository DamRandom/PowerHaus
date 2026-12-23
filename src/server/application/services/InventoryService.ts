import {
  InventoryAvailability,
  InventoryRecord,
} from '../../domain/entities/inventory';
import { NotFoundError } from '../../domain/errors';
import { InventoryRepository } from '../../domain/repositories/InventoryRepository';
import { computeAvailableStock } from '../../domain/rules/inventoryRules';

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
    const [updated] = await this.inventoryRepo.reserveBatch(
      [{ productId, quantity }],
      referenceId,
      'Reserva de stock por pedido'
    );
    return updated;
  }

  async releaseStock(
    productId: string,
    quantity: number,
    referenceId?: string
  ): Promise<InventoryRecord> {
    const [updated] = await this.inventoryRepo.releaseBatch(
      [{ productId, quantity }],
      referenceId,
      'Liberación de reserva de stock'
    );
    return updated;
  }

  async commitSale(
    productId: string,
    quantity: number,
    referenceId?: string
  ): Promise<InventoryRecord> {
    const [updated] = await this.inventoryRepo.commitSaleBatch(
      [{ productId, quantity }],
      referenceId,
      'Descuento de inventario por venta confirmada'
    );
    return updated;
  }

  async adjustStock(
    productId: string,
    quantityDelta: number,
    reason: string
  ): Promise<InventoryRecord> {
    return this.inventoryRepo.adjustStock(productId, quantityDelta, reason);
  }
}
