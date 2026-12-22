import { Category } from '../entities/category';

export interface CategoryRepository {
  findAll(onlyActive?: boolean): Promise<Category[]>;
  findById(id: string): Promise<Category | null>;
  findBySlug(slug: string): Promise<Category | null>;
}
