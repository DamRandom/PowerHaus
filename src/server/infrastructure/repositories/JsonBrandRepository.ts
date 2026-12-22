import { Brand } from '../../domain/entities/brand';
import { BrandRepository } from '../../domain/repositories/BrandRepository';
import { JsonFileStore } from '../storage/JsonFileStore';

function isBrandArray(data: unknown): data is Brand[] {
  return (
    Array.isArray(data) &&
    data.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as Brand).id === 'string' &&
        typeof (item as Brand).slug === 'string' &&
        typeof (item as Brand).name === 'string'
    )
  );
}

export class JsonBrandRepository implements BrandRepository {
  private readonly store: JsonFileStore<Brand[]>;

  constructor(filePath: string) {
    this.store = new JsonFileStore<Brand[]>({
      filePath,
      defaultValue: () => [],
      validate: isBrandArray,
    });
  }

  async findAll(onlyActive = true): Promise<Brand[]> {
    const brands = await this.store.read();
    return onlyActive ? brands.filter((b) => b.isActive) : brands;
  }

  async findById(id: string): Promise<Brand | null> {
    const brands = await this.store.read();
    return brands.find((b) => b.id === id) ?? null;
  }

  async findBySlug(slug: string): Promise<Brand | null> {
    const brands = await this.store.read();
    return brands.find((b) => b.slug === slug) ?? null;
  }
}
