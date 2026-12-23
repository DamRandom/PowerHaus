import crypto from 'node:crypto';
import {
  InventoryMovement,
  InventoryRecord,
} from '../../domain/entities/inventory';
import { NotFoundError, ValidationError } from '../../domain/errors';
import {
  InventoryQuantityItem,
  InventoryRepository,
} from '../../domain/repositories/InventoryRepository';
import {
  assertNonNegativeInteger,
  assertPositiveInteger,
  assertSufficientStock,
} from '../../domain/rules/inventoryRules';
import { JsonFileStore } from '../storage/JsonFileStore';

function isInventoryArray(data: unknown): data is InventoryRecord[] {
  return (
    Array.isArray(data) &&
    data.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as InventoryRecord).productId === 'string' &&
        typeof (item as InventoryRecord).stock === 'number' &&
        (item as InventoryRecord).stock >= 0 &&
        typeof (item as InventoryRecord).reserved === 'number' &&
        (item as InventoryRecord).reserved >= 0 &&
        Array.isArray((item as InventoryRecord).movements)
    )
  );
}

function consolidateItems(items: InventoryQuantityItem[]): InventoryQuantityItem[] {
  const map = new Map<string, number>();
  for (const item of items) {
    assertPositiveInteger(item.quantity, 'quantity');
    map.set(item.productId, (map.get(item.productId) ?? 0) + item.quantity);
  }
  return Array.from(map.entries()).map(([productId, quantity]) => ({
    productId,
    quantity,
  }));
}

export class JsonInventoryRepository implements InventoryRepository {
  private readonly store: JsonFileStore<InventoryRecord[]>;

  constructor(runtimeFilePath: string, seedFilePath?: string) {
    this.store = new JsonFileStore<InventoryRecord[]>({
      filePath: runtimeFilePath,
      bootstrapFromPath: seedFilePath,
      defaultValue: () => [],
      validate: isInventoryArray,
    });
  }

  async findAll(): Promise<InventoryRecord[]> {
    return this.store.read();
  }

  async findByProductId(productId: string): Promise<InventoryRecord | null> {
    const records = await this.store.read();
    return records.find((r) => r.productId === productId) ?? null;
  }

  async save(record: InventoryRecord): Promise<InventoryRecord> {
    return this.store.update((records) => {
      const idx = records.findIndex((r) => r.productId === record.productId);
      const next =
        idx >= 0
          ? records.map((r, i) => (i === idx ? record : r))
          : [...records, record];
      return { nextData: next, result: record };
    });
  }

  async saveMany(updatedRecords: InventoryRecord[]): Promise<InventoryRecord[]> {
    return this.store.update((records) => {
      const map = new Map(records.map((r) => [r.productId, r]));
      for (const rec of updatedRecords) {
        map.set(rec.productId, rec);
      }
      return { nextData: Array.from(map.values()), result: updatedRecords };
    });
  }

  async reserveBatch(
    rawItems: InventoryQuantityItem[],
    referenceId?: string,
    reason = 'Reserva de stock por pedido'
  ): Promise<InventoryRecord[]> {
    const items = consolidateItems(rawItems);
    if (items.length === 0) return [];

    return this.store.update((records) => {
      const map = new Map(records.map((r) => [r.productId, r]));
      const now = new Date().toISOString();
      const updatedBatch: InventoryRecord[] = [];

      // Fase 1: Validar TODOS los ítems dentro del lock antes de mutar
      for (const item of items) {
        const record = map.get(item.productId);
        if (!record) {
          throw new NotFoundError('Inventario', item.productId);
        }
        assertSufficientStock(record, item.quantity);
      }

      // Fase 2: Aplicar deltas atómicamente
      for (const item of items) {
        const record = map.get(item.productId)!;
        const movement: InventoryMovement = {
          id: `mov-${crypto.randomUUID()}`,
          productId: item.productId,
          type: 'RESERVATION',
          quantityDelta: -item.quantity,
          previousStock: record.stock,
          newStock: record.stock,
          referenceId,
          reason,
          createdAt: now,
        };
        const updated: InventoryRecord = {
          ...record,
          reserved: record.reserved + item.quantity,
          updatedAt: now,
          movements: [...record.movements, movement],
        };
        map.set(item.productId, updated);
        updatedBatch.push(updated);
      }

      return { nextData: Array.from(map.values()), result: updatedBatch };
    });
  }

  async releaseBatch(
    rawItems: InventoryQuantityItem[],
    referenceId?: string,
    reason = 'Liberación de reserva de stock'
  ): Promise<InventoryRecord[]> {
    const items = consolidateItems(rawItems);
    if (items.length === 0) return [];

    return this.store.update((records) => {
      const map = new Map(records.map((r) => [r.productId, r]));
      const now = new Date().toISOString();
      const updatedBatch: InventoryRecord[] = [];

      // Validar que no haya doble liberación ni reserved negativo
      for (const item of items) {
        const record = map.get(item.productId);
        if (!record) {
          throw new NotFoundError('Inventario', item.productId);
        }
        if (item.quantity > record.reserved) {
          throw new ValidationError(
            `No se puede liberar ${item.quantity} unidades de ${item.productId}; solo hay ${record.reserved} reservadas.`
          );
        }
      }

      for (const item of items) {
        const record = map.get(item.productId)!;
        const movement: InventoryMovement = {
          id: `mov-${crypto.randomUUID()}`,
          productId: item.productId,
          type: 'RELEASE',
          quantityDelta: item.quantity,
          previousStock: record.stock,
          newStock: record.stock,
          referenceId,
          reason,
          createdAt: now,
        };
        const updated: InventoryRecord = {
          ...record,
          reserved: record.reserved - item.quantity,
          updatedAt: now,
          movements: [...record.movements, movement],
        };
        map.set(item.productId, updated);
        updatedBatch.push(updated);
      }

      return { nextData: Array.from(map.values()), result: updatedBatch };
    });
  }

  async commitSaleBatch(
    rawItems: InventoryQuantityItem[],
    referenceId?: string,
    reason = 'Descuento de inventario por venta confirmada'
  ): Promise<InventoryRecord[]> {
    const items = consolidateItems(rawItems);
    if (items.length === 0) return [];

    return this.store.update((records) => {
      const map = new Map(records.map((r) => [r.productId, r]));
      const now = new Date().toISOString();
      const updatedBatch: InventoryRecord[] = [];

      for (const item of items) {
        const record = map.get(item.productId);
        if (!record) {
          throw new NotFoundError('Inventario', item.productId);
        }
        if (item.quantity > record.reserved) {
          throw new ValidationError(
            `No existe reserva suficiente para confirmar ${item.quantity} unidades de ${item.productId} (reservadas: ${record.reserved}).`
          );
        }
        assertNonNegativeInteger(record.stock - item.quantity, 'stock');
      }

      for (const item of items) {
        const record = map.get(item.productId)!;
        const nextStock = record.stock - item.quantity;
        const movement: InventoryMovement = {
          id: `mov-${crypto.randomUUID()}`,
          productId: item.productId,
          type: 'SALE',
          quantityDelta: -item.quantity,
          previousStock: record.stock,
          newStock: nextStock,
          referenceId,
          reason,
          createdAt: now,
        };
        const updated: InventoryRecord = {
          ...record,
          stock: nextStock,
          reserved: record.reserved - item.quantity,
          updatedAt: now,
          movements: [...record.movements, movement],
        };
        map.set(item.productId, updated);
        updatedBatch.push(updated);
      }

      return { nextData: Array.from(map.values()), result: updatedBatch };
    });
  }

  async restockBatch(
    rawItems: InventoryQuantityItem[],
    referenceId?: string,
    reason = 'Reposición de inventario'
  ): Promise<InventoryRecord[]> {
    const items = consolidateItems(rawItems);
    if (items.length === 0) return [];

    return this.store.update((records) => {
      const map = new Map(records.map((r) => [r.productId, r]));
      const now = new Date().toISOString();
      const updatedBatch: InventoryRecord[] = [];

      for (const item of items) {
        const record = map.get(item.productId);
        if (!record) {
          throw new NotFoundError('Inventario', item.productId);
        }
      }

      for (const item of items) {
        const record = map.get(item.productId)!;
        const nextStock = record.stock + item.quantity;
        const movement: InventoryMovement = {
          id: `mov-${crypto.randomUUID()}`,
          productId: item.productId,
          type: 'RESTOCK',
          quantityDelta: item.quantity,
          previousStock: record.stock,
          newStock: nextStock,
          referenceId,
          reason,
          createdAt: now,
        };
        const updated: InventoryRecord = {
          ...record,
          stock: nextStock,
          updatedAt: now,
          movements: [...record.movements, movement],
        };
        map.set(item.productId, updated);
        updatedBatch.push(updated);
      }

      return { nextData: Array.from(map.values()), result: updatedBatch };
    });
  }

  async adjustStock(
    productId: string,
    quantityDelta: number,
    reason: string
  ): Promise<InventoryRecord> {
    if (!Number.isInteger(quantityDelta) || quantityDelta === 0) {
      throw new ValidationError(
        'El ajuste de stock debe ser un entero distinto de 0.',
        { quantityDelta: 'Debe ser un entero distinto de 0.' }
      );
    }

    return this.store.update((records) => {
      const idx = records.findIndex((r) => r.productId === productId);
      if (idx < 0) {
        throw new NotFoundError('Inventario', productId);
      }
      const record = records[idx];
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

      const next = records.map((r, i) => (i === idx ? updated : r));
      return { nextData: next, result: updated };
    });
  }
}
