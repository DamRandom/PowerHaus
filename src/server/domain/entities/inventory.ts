export type InventoryMovementType =
  | 'INITIAL'
  | 'RESERVATION'
  | 'RELEASE'
  | 'SALE'
  | 'RESTOCK'
  | 'ADJUSTMENT';

export interface InventoryMovement {
  id: string;
  productId: string;
  type: InventoryMovementType;
  quantityDelta: number;
  previousStock: number;
  newStock: number;
  referenceId?: string;
  reason?: string;
  createdAt: string;
}

export interface InventoryRecord {
  productId: string;
  sku: string;
  stock: number;
  reserved: number;
  updatedAt: string;
  movements: InventoryMovement[];
}

export interface InventoryAvailability {
  productId: string;
  sku: string;
  stock: number;
  reserved: number;
  available: number;
  inStock: boolean;
  updatedAt: string;
}
