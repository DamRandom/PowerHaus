import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { createBackendServices } from '../src/server/container';
import { OrderService } from '../src/server/application/services/OrderService';
import { JsonCustomerRepository } from '../src/server/infrastructure/repositories/JsonCustomerRepository';
import { JsonInventoryRepository } from '../src/server/infrastructure/repositories/JsonInventoryRepository';
import { JsonOrderRepository } from '../src/server/infrastructure/repositories/JsonOrderRepository';
import { JsonProductRepository } from '../src/server/infrastructure/repositories/JsonProductRepository';
import { InventoryRepository } from '../src/server/domain/repositories/InventoryRepository';
import { OrderRepository } from '../src/server/domain/repositories/OrderRepository';
import {
  InsufficientStockError,
  InvalidStateTransitionError,
  StorageError,
  ValidationError,
} from '../src/server/domain/errors';
import { GET as getCustomerByIdApi } from '../src/app/api/customers/[id]/route';
import { GET as getOrderByIdApi } from '../src/app/api/orders/[id]/route';
import { createTempDataDir, removeTempDataDir } from './test-helpers';

const VALID_ADDRESS = {
  recipientName: 'Usuario Concurrencia',
  phone: '999000111',
  addressLine: 'Av. Concurrencia 100',
  district: 'Miraflores',
  city: 'Lima',
};

async function setSeedStock(dir: string, productId: string, stock: number): Promise<void> {
  const invPath = path.join(dir, 'seed', 'inventory.json');
  const records = JSON.parse(await fs.readFile(invPath, 'utf-8'));
  const target = records.find((r: { productId: string }) => r.productId === productId);
  if (target) {
    target.stock = stock;
    target.reserved = 0;
  }
  await fs.writeFile(invPath, JSON.stringify(records, null, 2), 'utf-8');
}

describe('Concurrencia Intra-Proceso, Consistencia, Rollback y Privacidad', () => {
  it('dos compras simultáneas con stock=1: exactamente una reserva y crea pedido, la otra recibe InsufficientStockError', async () => {
    const dir = await createTempDataDir('ph-conc-1-');
    try {
      await setSeedStock(dir, 'prod-ref-520', 1);
      const { customerService, orderService, inventoryService } =
        createBackendServices(dir);

      const c1 = await customerService.createCustomer({
        firstName: 'Uno',
        lastName: 'Test',
        email: 'uno@test.pe',
        phone: '999111111',
      });
      const c2 = await customerService.createCustomer({
        firstName: 'Dos',
        lastName: 'Test',
        email: 'dos@test.pe',
        phone: '999222222',
      });

      const results = await Promise.allSettled([
        orderService.createOrder({
          customerId: c1.id,
          items: [{ productId: 'prod-ref-520', quantity: 1 }],
          shippingAddress: VALID_ADDRESS,
        }),
        orderService.createOrder({
          customerId: c2.id,
          items: [{ productId: 'prod-ref-520', quantity: 1 }],
          shippingAddress: VALID_ADDRESS,
        }),
      ]);

      const fulfilled = results.filter((r) => r.status === 'fulfilled');
      const rejected = results.filter((r) => r.status === 'rejected');

      assert.equal(fulfilled.length, 1);
      assert.equal(rejected.length, 1);
      assert.ok(
        (rejected[0] as PromiseRejectedResult).reason instanceof
          InsufficientStockError
      );

      const inv = await inventoryService.getAvailability('prod-ref-520');
      assert.equal(inv.stock, 1);
      assert.equal(inv.reserved, 1);
      assert.equal(inv.available, 0);

      const ordersOnDisk = JSON.parse(
        await fs.readFile(path.join(dir, 'runtime', 'orders.json'), 'utf-8')
      );
      assert.equal(ordersOnDisk.length, 1);
    } finally {
      await removeTempDataDir(dir);
    }
  });

  it('diez reservas simultáneas con stock=5: exactamente 5 tienen éxito y 5 son rechazadas sin reservas perdidas', async () => {
    const dir = await createTempDataDir('ph-conc-5-');
    try {
      await setSeedStock(dir, 'prod-ref-520', 5);
      const { inventoryService } = createBackendServices(dir);

      const results = await Promise.allSettled(
        Array.from({ length: 10 }, (_, idx) =>
          inventoryService.reserveStock('prod-ref-520', 1, `ref-${idx}`)
        )
      );

      const fulfilled = results.filter((r) => r.status === 'fulfilled');
      const rejected = results.filter((r) => r.status === 'rejected');

      assert.equal(fulfilled.length, 5);
      assert.equal(rejected.length, 5);
      assert.ok(
        rejected.every(
          (r) =>
            (r as PromiseRejectedResult).reason instanceof InsufficientStockError
        )
      );

      const record = await inventoryService.getRecord('prod-ref-520');
      assert.equal(record.stock, 5);
      assert.equal(record.reserved, 5);
      // 1 INITIAL + 5 RESERVATION = 6 movimientos intactos
      assert.equal(record.movements.length, 6);
    } finally {
      await removeTempDataDir(dir);
    }
  });

  it('rollback compensatorio por delta NO sobrescribe reservas concurrentes válidas de otros pedidos', async () => {
    const dir = await createTempDataDir('ph-rollback-conc-');
    try {
      await setSeedStock(dir, 'prod-ref-520', 5);
      const productRepo = new JsonProductRepository(path.join(dir, 'seed', 'products.json'));
      const inventoryRepo = new JsonInventoryRepository(
        path.join(dir, 'runtime', 'inventory.json'),
        path.join(dir, 'seed', 'inventory.json')
      );
      const customerRepo = new JsonCustomerRepository(path.join(dir, 'runtime', 'customers.json'));

      const customer = await customerRepo.save({
        id: 'cust-rb-1',
        firstName: 'Ana',
        lastName: 'Ramos',
        email: 'ana@test.pe',
        phone: '999333444',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      // Simula que mientras falla el guardado del Pedido A, el Pedido B reserva 2 unidades
      const failingOrderRepoWithConcurrentActivity: OrderRepository = {
        findAll: async () => [],
        findById: async () => null,
        findByOrderNumber: async () => null,
        findByCustomerId: async () => [],
        save: async () => {
          await inventoryRepo.reserveBatch(
            [{ productId: 'prod-ref-520', quantity: 2 }],
            'ord-concurrent-B',
            'Reserva concurrente Pedido B'
          );
          throw new StorageError('Fallo al persistir Pedido A.');
        },
        transitionStatus: async () => {
          throw new StorageError('No usado');
        },
      };

      const orderService = new OrderService(
        failingOrderRepoWithConcurrentActivity,
        productRepo,
        inventoryRepo,
        customerRepo,
        { freeShippingThresholdPEN: 1500, standardShippingFeePEN: 80 }
      );

      await assert.rejects(
        () =>
          orderService.createOrder({
            customerId: customer.id,
            items: [{ productId: 'prod-ref-520', quantity: 1 }],
            shippingAddress: VALID_ADDRESS,
          }),
        StorageError
      );

      const finalInv = await inventoryRepo.findByProductId('prod-ref-520');
      assert.equal(finalInv?.stock, 5);
      // Debe conservar exactamente las 2 unidades reservadas del Pedido B (1+2-1 = 2)
      assert.equal(finalInv?.reserved, 2);
      assert.ok(
        finalInv?.movements.some((m) => m.referenceId === 'ord-concurrent-B')
      );
    } finally {
      await removeTempDataDir(dir);
    }
  });

  it('fallo al escribir inventario impide crear pedidos huérfanos', async () => {
    const dir = await createTempDataDir('ph-inv-fail-');
    try {
      const productRepo = new JsonProductRepository(path.join(dir, 'seed', 'products.json'));
      const customerRepo = new JsonCustomerRepository(path.join(dir, 'runtime', 'customers.json'));
      const orderRepo = new JsonOrderRepository(path.join(dir, 'runtime', 'orders.json'));

      const customer = await customerRepo.save({
        id: 'cust-inv-fail',
        firstName: 'Luis',
        lastName: 'Vega',
        email: 'luis@test.pe',
        phone: '999444555',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      const failingInventoryRepo: InventoryRepository = {
        findAll: async () => [],
        findByProductId: async () => null,
        save: async () => {
          throw new StorageError('Fallo de escritura en inventario.');
        },
        saveMany: async () => {
          throw new StorageError('Fallo de escritura en inventario.');
        },
        reserveBatch: async () => {
          throw new StorageError('Fallo de escritura al reservar inventario.');
        },
        releaseBatch: async () => [],
        commitSaleBatch: async () => [],
        restockBatch: async () => [],
        adjustStock: async () => {
          throw new StorageError('Fallo de ajuste.');
        },
      };

      const orderService = new OrderService(
        orderRepo,
        productRepo,
        failingInventoryRepo,
        customerRepo,
        { freeShippingThresholdPEN: 1500, standardShippingFeePEN: 80 }
      );

      await assert.rejects(
        () =>
          orderService.createOrder({
            customerId: customer.id,
            items: [{ productId: 'prod-ref-520', quantity: 1 }],
            shippingAddress: VALID_ADDRESS,
          }),
        StorageError
      );

      const persistedOrders = await orderRepo.findAll();
      assert.equal(persistedOrders.length, 0);
    } finally {
      await removeTempDataDir(dir);
    }
  });

  it('máquina de estados: rechaza confirmación concurrente duplicada, cancela liberando/reponiendo stock e impide doble liberación', async () => {
    const dir = await createTempDataDir('ph-sm-conc-');
    try {
      await setSeedStock(dir, 'prod-ref-520', 5);
      const { customerService, orderService, inventoryService } =
        createBackendServices(dir);

      const c1 = await customerService.createCustomer({
        firstName: 'Rosa',
        lastName: 'Diaz',
        email: 'rosa@test.pe',
        phone: '999555666',
      });

      // 1. Dos confirmaciones simultáneas del mismo pedido -> solo 1 debe pasar
      const ord1 = await orderService.createOrder({
        customerId: c1.id,
        items: [{ productId: 'prod-ref-520', quantity: 2 }],
        shippingAddress: VALID_ADDRESS,
      });

      const confirmResults = await Promise.allSettled([
        orderService.updateOrderStatus(ord1.id, 'CONFIRMED'),
        orderService.updateOrderStatus(ord1.id, 'CONFIRMED'),
      ]);
      assert.equal(
        confirmResults.filter((r) => r.status === 'fulfilled').length,
        1
      );
      assert.equal(
        confirmResults.filter((r) => r.status === 'rejected').length,
        1
      );
      const rejectedReason = (
        confirmResults.find((r) => r.status === 'rejected') as PromiseRejectedResult
      ).reason;
      assert.ok(rejectedReason instanceof InvalidStateTransitionError);

      const invAfterConfirm = await inventoryService.getAvailability('prod-ref-520');
      assert.equal(invAfterConfirm.stock, 3);
      assert.equal(invAfterConfirm.reserved, 0);

      // 2. Cancelación de pedido ya confirmado repone stock
      await orderService.updateOrderStatus(ord1.id, 'CANCELLED');
      const invAfterRestock = await inventoryService.getAvailability('prod-ref-520');
      assert.equal(invAfterRestock.stock, 5);
      assert.equal(invAfterRestock.reserved, 0);

      // 3. Cancelación de pedido PENDING_PAYMENT libera reserva
      const ord2 = await orderService.createOrder({
        customerId: c1.id,
        items: [{ productId: 'prod-ref-520', quantity: 2 }],
        shippingAddress: VALID_ADDRESS,
      });
      await orderService.updateOrderStatus(ord2.id, 'CANCELLED');
      const invAfterCancel = await inventoryService.getAvailability('prod-ref-520');
      assert.equal(invAfterCancel.stock, 5);
      assert.equal(invAfterCancel.reserved, 0);

      // 4. Doble liberación rechazada (reserved nunca negativo)
      await assert.rejects(
        () => inventoryService.releaseStock('prod-ref-520', 1, ord2.id),
        ValidationError
      );
      const invFinal = await inventoryService.getAvailability('prod-ref-520');
      assert.equal(invFinal.reserved, 0);
    } finally {
      await removeTempDataDir(dir);
    }
  });

  it('privacidad API: rechaza 401 antes de revelar existencia (sin oráculo 404) y 403 para correos ajenos', async () => {
    const dir = await createTempDataDir('ph-privacy-');
    const prev = process.env.POWERHAUS_DATA_DIR;
    process.env.POWERHAUS_DATA_DIR = dir;
    try {
      const { customerService, orderService } = createBackendServices(dir);
      const owner = await customerService.createCustomer({
        firstName: 'Owner',
        lastName: 'User',
        email: 'owner@test.pe',
        phone: '999777888',
      });
      const order = await orderService.createOrder({
        customerId: owner.id,
        items: [{ productId: 'prod-ac-120', quantity: 1 }],
        shippingAddress: VALID_ADDRESS,
      });

      // ID inexistente SIN email debe devolver 401 (no 404 -> evita oráculo de existencia)
      const missingNoEmail = await getCustomerByIdApi(
        new NextRequest('http://localhost:3000/api/customers/cust-no-existe'),
        { params: Promise.resolve({ id: 'cust-no-existe' }) }
      );
      assert.equal(missingNoEmail.status, 401);

      const missingOrderNoEmail = await getOrderByIdApi(
        new NextRequest('http://localhost:3000/api/orders/ord-no-existe'),
        { params: Promise.resolve({ id: 'ord-no-existe' }) }
      );
      assert.equal(missingOrderNoEmail.status, 401);

      // Correo de tercero por header x-customer-email -> 403
      const otherOrder = await getOrderByIdApi(
        new NextRequest(`http://localhost:3000/api/orders/${order.id}`, {
          headers: { 'x-customer-email': 'atacante@test.pe' },
        }),
        { params: Promise.resolve({ id: order.id }) }
      );
      assert.equal(otherOrder.status, 403);

      // Correo propietario por header x-customer-email -> 200
      const okOrder = await getOrderByIdApi(
        new NextRequest(`http://localhost:3000/api/orders/${order.id}`, {
          headers: { 'x-customer-email': 'owner@test.pe' },
        }),
        { params: Promise.resolve({ id: order.id }) }
      );
      assert.equal(okOrder.status, 200);
    } finally {
      if (prev === undefined) delete process.env.POWERHAUS_DATA_DIR;
      else process.env.POWERHAUS_DATA_DIR = prev;
      await removeTempDataDir(dir);
    }
  });
});
