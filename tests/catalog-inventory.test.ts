import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createBackendServices } from '../src/server/container';
import {
  InsufficientStockError,
  NotFoundError,
  ValidationError,
} from '../src/server/domain/errors';
import { createTempDataDir, removeTempDataDir } from './test-helpers';

describe('CatalogService e InventoryService', () => {
  it('lista solo productos activos, filtra por categoría y marca, y resuelve por ID o slug', async () => {
    const dir = await createTempDataDir();
    try {
      const { catalogService } = createBackendServices(dir);

      const activeProducts = await catalogService.listProducts();
      assert.equal(activeProducts.length, 6);
      assert.ok(activeProducts.every((p) => p.status === 'ACTIVE'));

      const byCategory = await catalogService.listProducts({ category: 'refrigeracion' });
      assert.equal(byCategory.length, 1);
      assert.equal(byCategory[0].id, 'prod-ref-520');

      const byBrand = await catalogService.listProducts({ brand: 'nordic-pro' });
      assert.equal(byBrand.length, 2);

      const byId = await catalogService.getProductById('prod-lav-110');
      assert.equal(byId.slug, 'lavaseca-carga-frontal-11kg');

      const bySlug = await catalogService.getProductBySlug('encimera-induccion-4-zonas');
      assert.equal(bySlug.id, 'prod-coc-900');

      await assert.rejects(
        () => catalogService.getProductById('prod-inexistente'),
        NotFoundError
      );
      await assert.rejects(
        () => catalogService.getProductById('prod-draft-999'),
        NotFoundError
      );
    } finally {
      await removeTempDataDir(dir);
    }
  });

  it('consulta disponibilidad, reserva, libera, confirma venta y previene stock negativo', async () => {
    const dir = await createTempDataDir();
    try {
      const { inventoryService } = createBackendServices(dir);

      const initial = await inventoryService.getAvailability('prod-ref-520');
      assert.equal(initial.stock, 8);
      assert.equal(initial.reserved, 0);
      assert.equal(initial.available, 8);
      assert.equal(initial.inStock, true);

      // Reserva válida
      await inventoryService.reserveStock('prod-ref-520', 3, 'ord-test-1');
      const afterReserve = await inventoryService.getAvailability('prod-ref-520');
      assert.equal(afterReserve.stock, 8);
      assert.equal(afterReserve.reserved, 3);
      assert.equal(afterReserve.available, 5);

      // Stock insuficiente
      await assert.rejects(
        () => inventoryService.reserveStock('prod-ref-520', 6, 'ord-test-2'),
        InsufficientStockError
      );

      // Cantidades inválidas
      await assert.rejects(
        () => inventoryService.reserveStock('prod-ref-520', 0),
        ValidationError
      );
      await assert.rejects(
        () => inventoryService.reserveStock('prod-ref-520', -2),
        ValidationError
      );
      await assert.rejects(
        () => inventoryService.reserveStock('prod-ref-520', 1.5),
        ValidationError
      );

      // Prevención de stock negativo en ajuste
      await assert.rejects(
        () => inventoryService.adjustStock('prod-ref-520', -9, 'Baja inválida'),
        ValidationError
      );
      // Prevención de dejar stock debajo del reservado
      await assert.rejects(
        () => inventoryService.adjustStock('prod-ref-520', -6, 'Debajo de reservado'),
        ValidationError
      );

      // Liberación y verificación
      await inventoryService.releaseStock('prod-ref-520', 1, 'ord-test-1');
      const afterRelease = await inventoryService.getAvailability('prod-ref-520');
      assert.equal(afterRelease.reserved, 2);
      assert.equal(afterRelease.available, 6);

      // Confirmar venta descuenta stock y reserva
      await inventoryService.commitSale('prod-ref-520', 2, 'ord-test-1');
      const afterSale = await inventoryService.getAvailability('prod-ref-520');
      assert.equal(afterSale.stock, 6);
      assert.equal(afterSale.reserved, 0);
      assert.equal(afterSale.available, 6);
    } finally {
      await removeTempDataDir(dir);
    }
  });
});
