import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { createBackendServices } from '../src/server/container';
import { GET as getProductsApi } from '../src/app/api/products/route';
import { validateSalesCount } from '../src/server/application/validation/schemas';
import { ValidationError } from '../src/server/domain/errors';
import { createTempDataDir, removeTempDataDir } from './test-helpers';

describe('Catálogo Avanzado y Productos Más Vendidos (salesCount)', () => {
  it('selecciona los 6 más vendidos activos por salesCount desc con desempate determinista por id asc y excluye DRAFT', async () => {
    const dir = await createTempDataDir('ph-bestsellers-');
    try {
      const { catalogService } = createBackendServices(dir);

      const bestSellers = await catalogService.getBestSellers(6);
      assert.equal(bestSellers.length, 6);

      // prod-draft-999 tiene salesCount=500 pero status=DRAFT -> debe quedar excluido
      assert.ok(bestSellers.every((p) => p.status === 'ACTIVE'));
      assert.ok(!bestSellers.some((p) => p.id === 'prod-draft-999'));

      // Orden esperado:
      // 1. prod-lav-110 (64)
      // 2. prod-ref-520 (52)
      // 3. prod-caf-150 (41, desempate id asc frente a prod-tv-650)
      // 4. prod-tv-650  (41)
      // 5. prod-coc-900 (28)
      // 6. prod-ac-120  (19)
      assert.deepEqual(
        bestSellers.map((p) => p.id),
        [
          'prod-lav-110',
          'prod-ref-520',
          'prod-caf-150',
          'prod-tv-650',
          'prod-coc-900',
          'prod-ac-120',
        ]
      );
    } finally {
      await removeTempDataDir(dir);
    }
  });

  it('devuelve únicamente los productos disponibles cuando hay menos de 6 productos activos', async () => {
    const dir = await createTempDataDir('ph-fewer6-');
    try {
      const productsPath = path.join(dir, 'seed', 'products.json');
      const all = JSON.parse(await fs.readFile(productsPath, 'utf-8'));
      const subset = all.slice(0, 3); // solo 3 productos activos
      await fs.writeFile(productsPath, JSON.stringify(subset, null, 2), 'utf-8');

      const { catalogService } = createBackendServices(dir);
      const bestSellers = await catalogService.getBestSellers(6);
      assert.equal(bestSellers.length, 3);
      assert.deepEqual(
        bestSellers.map((p) => p.id),
        ['prod-lav-110', 'prod-ref-520', 'prod-coc-900']
      );
    } finally {
      await removeTempDataDir(dir);
    }
  });

  it('valida que salesCount sea un entero no negativo', () => {
    assert.equal(validateSalesCount(0), 0);
    assert.equal(validateSalesCount(42), 42);
    assert.throws(() => validateSalesCount(-1), ValidationError);
    assert.throws(() => validateSalesCount(3.5), ValidationError);
    assert.throws(() => validateSalesCount('10'), ValidationError);
  });

  it('soporta búsqueda por nombre, marca, modelo y SKU combinada con filtros y ordenamiento', async () => {
    const dir = await createTempDataDir('ph-search-');
    try {
      const { catalogService } = createBackendServices(dir);

      // Búsqueda por nombre
      const byName = await catalogService.listProducts({ search: 'refrigeradora' });
      assert.deepEqual(byName.map((p) => p.id), ['prod-ref-520']);

      // Búsqueda por marca
      const byBrandText = await catalogService.listProducts({ search: 'lumina' });
      assert.deepEqual(byBrandText.map((p) => p.id), ['prod-tv-650']);

      // Búsqueda por modelo
      const byModel = await catalogService.listProducts({ search: 'KH-IND-4Z' });
      assert.deepEqual(byModel.map((p) => p.id), ['prod-coc-900']);

      // Búsqueda por SKU
      const bySku = await catalogService.listProducts({ search: 'PH-PE-150' });
      assert.deepEqual(bySku.map((p) => p.id), ['prod-caf-150']);

      // Filtros combinados: marca + rango de precio + disponibilidad + orden por precio desc
      const combined = await catalogService.listProducts({
        brand: 'kuro-home',
        inStock: true,
        minPrice: 1800,
        maxPrice: 2500,
        sort: 'price-desc',
      });
      assert.deepEqual(combined.map((p) => p.id), ['prod-coc-900', 'prod-caf-150']);

      // Ordenamiento por precio ascendente
      const priceAsc = await catalogService.listProducts({ sort: 'price-asc' });
      assert.equal(priceAsc[0].id, 'prod-ac-120'); // 1790
      assert.equal(priceAsc[priceAsc.length - 1].id, 'prod-tv-650'); // 5890

      // Estado sin resultados
      const empty = await catalogService.listProducts({
        category: 'refrigeracion',
        brand: 'lumina-vision',
      });
      assert.deepEqual(empty, []);
    } finally {
      await removeTempDataDir(dir);
    }
  });

  it('sincroniza parámetros de URL en GET /api/products (?category, ?brand, ?sort, ?search, ?minPrice, ?maxPrice)', async () => {
    const dir = await createTempDataDir('ph-api-catalog-');
    const prev = process.env.POWERHAUS_DATA_DIR;
    process.env.POWERHAUS_DATA_DIR = dir;
    try {
      const res = await getProductsApi(
        new NextRequest(
          'http://localhost:3000/api/products?brand=nordic-pro&sort=price-asc&search=inverter'
        )
      );
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.ok, true);
      assert.deepEqual(
        body.data.items.map((p: { id: string }) => p.id),
        ['prod-lav-110', 'prod-ref-520']
      );

      const noMatchRes = await getProductsApi(
        new NextRequest('http://localhost:3000/api/products?search=no-existe-xyz')
      );
      assert.equal(noMatchRes.status, 200);
      const noMatchBody = await noMatchRes.json();
      assert.equal(noMatchBody.data.total, 0);
      assert.deepEqual(noMatchBody.data.items, []);
    } finally {
      if (prev === undefined) delete process.env.POWERHAUS_DATA_DIR;
      else process.env.POWERHAUS_DATA_DIR = prev;
      await removeTempDataDir(dir);
    }
  });
});
