import { InventoryRecord } from '../entities/inventory';

export interface InventoryQuantityItem {
  productId: string;
  quantity: number;
}

export interface InventoryRepository {
  findAll(): Promise<InventoryRecord[]>;
  findByProductId(productId: string): Promise<InventoryRecord | null>;
  save(record: InventoryRecord): Promise<InventoryRecord>;
  saveMany(records: InventoryRecord[]): Promise<InventoryRecord[]>;

  /**
   * Reserva atómica en lote: valida stock disponible y aplica reserva dentro
   * de una misma sección crítica (all-or-nothing).
   */
  reserveBatch(
    items: InventoryQuantityItem[],
    referenceId?: string,
    reason?: string
  ): Promise<InventoryRecord[]>;

  /**
   * Liberación atómica por delta: descuenta únicamente las unidades indicadas
   * de `reserved` sin sobrescribir cambios concurrentes.
   */
  releaseBatch(
    items: InventoryQuantityItem[],
    referenceId?: string,
    reason?: string
  ): Promise<InventoryRecord[]>;

  /**
   * Confirmación atómica de venta: descuenta `stock` y `reserved` dentro de la
   * misma sección crítica, impidiendo stock o reservas negativas.
   */
  commitSaleBatch(
    items: InventoryQuantityItem[],
    referenceId?: string,
    reason?: string
  ): Promise<InventoryRecord[]>;

  /**
   * Reposición atómica en lote (por ejemplo, al cancelar un pedido ya confirmado).
   */
  restockBatch(
    items: InventoryQuantityItem[],
    referenceId?: string,
    reason?: string
  ): Promise<InventoryRecord[]>;

  /**
   * Ajuste atómico de stock individual dentro de la sección crítica.
   */
  adjustStock(
    productId: string,
    quantityDelta: number,
    reason: string
  ): Promise<InventoryRecord>;
}
