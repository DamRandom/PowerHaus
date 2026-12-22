import path from 'node:path';
import { STORE_CONFIG } from '@/config/store';
import { CatalogService } from './application/services/CatalogService';
import { CustomerService } from './application/services/CustomerService';
import { InventoryService } from './application/services/InventoryService';
import { OrderService } from './application/services/OrderService';
import { JsonBrandRepository } from './infrastructure/repositories/JsonBrandRepository';
import { JsonCategoryRepository } from './infrastructure/repositories/JsonCategoryRepository';
import { JsonCustomerRepository } from './infrastructure/repositories/JsonCustomerRepository';
import { JsonInventoryRepository } from './infrastructure/repositories/JsonInventoryRepository';
import { JsonOrderRepository } from './infrastructure/repositories/JsonOrderRepository';
import { JsonProductRepository } from './infrastructure/repositories/JsonProductRepository';
import { resolveDataPaths } from './infrastructure/storage/dataPaths';

export interface BackendServices {
  catalogService: CatalogService;
  inventoryService: InventoryService;
  customerService: CustomerService;
  orderService: OrderService;
}

/**
 * Composition Root del backend PowerHaus.
 *
 * Para migrar de JSON a PostgreSQL en una fase posterior, únicamente se deben
 * sustituir las instancias `Json*Repository` aquí por `Postgres*Repository`
 * que implementen los mismos contratos de `src/server/domain/repositories/`.
 */
export function createBackendServices(overrideDataDir?: string): BackendServices {
  const { seedDir, runtimeDir } = resolveDataPaths(overrideDataDir);

  const productRepo = new JsonProductRepository(path.join(seedDir, 'products.json'));
  const categoryRepo = new JsonCategoryRepository(path.join(seedDir, 'categories.json'));
  const brandRepo = new JsonBrandRepository(path.join(seedDir, 'brands.json'));
  const inventoryRepo = new JsonInventoryRepository(
    path.join(runtimeDir, 'inventory.json'),
    path.join(seedDir, 'inventory.json')
  );
  const customerRepo = new JsonCustomerRepository(path.join(runtimeDir, 'customers.json'));
  const orderRepo = new JsonOrderRepository(path.join(runtimeDir, 'orders.json'));

  const catalogService = new CatalogService(
    productRepo,
    categoryRepo,
    brandRepo,
    inventoryRepo
  );
  const inventoryService = new InventoryService(inventoryRepo);
  const customerService = new CustomerService(customerRepo);
  const orderService = new OrderService(
    orderRepo,
    productRepo,
    inventoryRepo,
    customerRepo,
    {
      freeShippingThresholdPEN: STORE_CONFIG.shipping.freeShippingThresholdPEN,
      standardShippingFeePEN: STORE_CONFIG.shipping.standardShippingFeePEN,
    }
  );

  return {
    catalogService,
    inventoryService,
    customerService,
    orderService,
  };
}

let cachedServices: BackendServices | null = null;
let cachedDataDir: string | undefined;

export function getBackendServices(): BackendServices {
  const currentDataDir = process.env.POWERHAUS_DATA_DIR;
  if (!cachedServices || cachedDataDir !== currentDataDir) {
    cachedServices = createBackendServices(currentDataDir);
    cachedDataDir = currentDataDir;
  }
  return cachedServices;
}
