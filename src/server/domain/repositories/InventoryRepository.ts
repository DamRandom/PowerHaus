import { InventoryRecord } from '../entities/inventory';

export interface InventoryRepository {
  findAll(): Promise<InventoryRecord[]>;
  findByProductId(productId: string): Promise<InventoryRecord | null>;
  save(record: InventoryRecord): Promise<InventoryRecord>;
  saveMany(records: InventoryRecord[]): Promise<InventoryRecord[]>;
}
