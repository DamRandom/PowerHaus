import { Brand } from '../entities/brand';

export interface BrandRepository {
  findAll(onlyActive?: boolean): Promise<Brand[]>;
  findById(id: string): Promise<Brand | null>;
  findBySlug(slug: string): Promise<Brand | null>;
}
