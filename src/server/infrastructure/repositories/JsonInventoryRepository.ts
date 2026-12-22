import { InventoryRecord } from '../../domain/entities/inventory';
import { InventoryRepository } from '../../domain/repositories/InventoryRepository';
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
}
