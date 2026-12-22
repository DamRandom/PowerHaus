import { Category } from '../../domain/entities/category';
import { CategoryRepository } from '../../domain/repositories/CategoryRepository';
import { JsonFileStore } from '../storage/JsonFileStore';

function isCategoryArray(data: unknown): data is Category[] {
  return (
    Array.isArray(data) &&
    data.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as Category).id === 'string' &&
        typeof (item as Category).slug === 'string' &&
        typeof (item as Category).name === 'string'
    )
  );
}

export class JsonCategoryRepository implements CategoryRepository {
  private readonly store: JsonFileStore<Category[]>;

  constructor(filePath: string) {
    this.store = new JsonFileStore<Category[]>({
      filePath,
      defaultValue: () => [],
      validate: isCategoryArray,
    });
  }

  async findAll(onlyActive = true): Promise<Category[]> {
    const categories = await this.store.read();
    const filtered = onlyActive ? categories.filter((c) => c.isActive) : categories;
    return [...filtered].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async findById(id: string): Promise<Category | null> {
    const categories = await this.store.read();
    return categories.find((c) => c.id === id) ?? null;
  }

  async findBySlug(slug: string): Promise<Category | null> {
    const categories = await this.store.read();
    return categories.find((c) => c.slug === slug) ?? null;
  }
}
