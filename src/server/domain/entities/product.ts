export type ProductStatus = 'ACTIVE' | 'DRAFT' | 'ARCHIVED';

export type EnergyEfficiencyRating =
  | 'A+++'
  | 'A++'
  | 'A+'
  | 'A'
  | 'B'
  | 'C'
  | 'N/A';

export interface ProductDimensions {
  width: number;
  height: number;
  depth: number;
  unit: 'cm';
}

export interface ProductWeight {
  value: number;
  unit: 'kg';
}

export interface ProductWarranty {
  months: number;
  description: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  brandId: string;
  categoryId: string;
  model: string;
  sku: string;
  price: number;
  compareAtPrice?: number | null;
  currency: 'PEN';
  images: string[];
  specifications: Record<string, string | number | boolean>;
  dimensions: ProductDimensions;
  weight: ProductWeight;
  warranty: ProductWarranty;
  energyEfficiency: EnergyEfficiencyRating;
  /** Referencia de stock inicial/snapshot; la fuente operativa es InventoryRecord. */
  stock: number;
  /** Cantidad histórica simulada de unidades vendidas para clasificación (entero >= 0). */
  salesCount: number;
  featured?: boolean;
  status: ProductStatus;
  createdAt: string;
  updatedAt: string;
}
