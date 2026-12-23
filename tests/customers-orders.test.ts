import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createBackendServices } from '../src/server/container';
import { OrderService } from '../src/server/application/services/OrderService';
import { JsonCustomerRepository } from '../src/server/infrastructure/repositories/JsonCustomerRepository';
import { JsonInventoryRepository } from '../src/server/infrastructure/repositories/JsonInventoryRepository';
import { JsonProductRepository } from '../src/server/infrastructure/repositories/JsonProductRepository';
import { OrderRepository } from '../src/server/domain/repositories/OrderRepository';
import {
  ConflictError,
  InsufficientStockError,
  InvalidStateTransitionError,
  NotFoundError,
  StorageError,
  ValidationError,
} from '../src/server/domain/errors';
import { createTempDataDir, removeTempDataDir } from './test-helpers';

const VALID_ADDRESS = {
  recipientName: 'Valeria Mendoza',
  phone: '999111222',
  addressLine: 'Av. Pardo 450 Dpto 302',
  district: 'Miraflores',
  city: 'Lima',
};

describe('CustomerService y OrderService (Reglas de Negocio y Consistencia)', () => {
  it('crea clientes válidos, rechaza correos duplicados y campos prohibidos', async () => {
    const dir = await createTempDataDir();
    try {
      const { customerService } = createBackendServices(dir);

      const created = await customerService.createCustomer({
        firstName: 'Valeria',
        lastName: 'Mendoza',
        email: 'Valeria@Ejemplo.pe',
        phone: '999111222',
      });
      assert.equal(created.email, 'valeria@ejemplo.pe');

      await assert.rejects(
        () =>
          customerService.createCustomer({
            firstName: 'Otra',
            lastName: 'Persona',
            email: 'valeria@ejemplo.pe',
            phone: '999000111',
          }),
        ConflictError
      );

      await assert.rejects(
        () =>
          customerService.createCustomer({
            firstName: 'Test',
            lastName: 'Card',
            email: 'card@ejemplo.pe',
            phone: '999000111',
            cardNumber: '4111111111111111',
          }),
        ValidationError
      );
    } finally {
      await removeTempDataDir(dir);
    }
  });

  it('crea pedido calculando totales en servidor y reservando inventario en disco', async () => {
    const dir = await createTempDataDir();
    try {
      const { customerService, orderService, inventoryService } =
        createBackendServices(dir);

      const customer = await customerService.createCustomer({
        firstName: 'Valeria',
        lastName: 'Mendoza',
        email: 'valeria@ejemplo.pe',
        phone: '999111222',
      });

      const order = await orderService.createOrder({
        customerId: customer.id,
        items: [
          { productId: 'prod-ref-520', quantity: 1 },
          { productId: 'prod-caf-150', quantity: 2 },
        ],
        shippingAddress: VALID_ADDRESS,
      });

      // 4690 + (1890 * 2) = 8470 PEN >= 1500 -> shipping = 0
      assert.equal(order.subtotal, 8470);
      assert.equal(order.shipping, 0);
      assert.equal(order.taxes, 0);
      assert.equal(order.total, 8470);
      assert.equal(order.currency, 'PEN');
      assert.equal(order.status, 'PENDING_PAYMENT');
      assert.equal(order.paymentStatus, 'PENDING');

      const refInv = await inventoryService.getAvailability('prod-ref-520');
      const cafInv = await inventoryService.getAvailability('prod-caf-150');
      assert.equal(refInv.reserved, 1);
      assert.equal(refInv.available, 7);
      assert.equal(cafInv.reserved, 2);
      assert.equal(cafInv.available, 12);

      // Transiciones de estado válidas e inválidas
      const confirmed = await orderService.updateOrderStatus(order.id, 'CONFIRMED');
      assert.equal(confirmed.status, 'CONFIRMED');

      const refAfterConfirm = await inventoryService.getAvailability('prod-ref-520');
      assert.equal(refAfterConfirm.stock, 7);
      assert.equal(refAfterConfirm.reserved, 0);

      // No se puede saltar directo de CONFIRMED a DELIVERED
      await assert.rejects(
        () => orderService.updateOrderStatus(order.id, 'DELIVERED'),
        InvalidStateTransitionError
      );
    } finally {
      await removeTempDataDir(dir);
    }
  });

  it('rechaza productos inexistentes, inactivos, precios manipulados y totales enviados por cliente', async () => {
    const dir = await createTempDataDir();
    try {
      const { customerService, orderService } = createBackendServices(dir);
      const customer = await customerService.createCustomer({
        firstName: 'Carlos',
        lastName: 'Quispe',
        email: 'carlos@ejemplo.pe',
        phone: '988777666',
      });

      // Producto inexistente
      await assert.rejects(
        () =>
          orderService.createOrder({
            customerId: customer.id,
            items: [{ productId: 'prod-fantasma', quantity: 1 }],
            shippingAddress: VALID_ADDRESS,
          }),
        NotFoundError
      );

      // Producto inactivo (DRAFT)
      await assert.rejects(
        () =>
          orderService.createOrder({
            customerId: customer.id,
            items: [{ productId: 'prod-draft-999', quantity: 1 }],
            shippingAddress: VALID_ADDRESS,
          }),
        ValidationError
      );

      // Precio manipulado desde el cliente
      await assert.rejects(
        () =>
          orderService.createOrder({
            customerId: customer.id,
            items: [{ productId: 'prod-ref-520', quantity: 1, expectedUnitPrice: 10 }],
            shippingAddress: VALID_ADDRESS,
          }),
        ValidationError
      );

      // Total enviado por el cliente
      await assert.rejects(
        () =>
          orderService.createOrder({
            customerId: customer.id,
            items: [{ productId: 'prod-ref-520', quantity: 1 }],
            total: 1,
            shippingAddress: VALID_ADDRESS,
          }),
        ValidationError
      );

      // Stock insuficiente (incluso dividido en líneas duplicadas del mismo producto)
      await assert.rejects(
        () =>
          orderService.createOrder({
            customerId: customer.id,
            items: [
              { productId: 'prod-ref-520', quantity: 5 },
              { productId: 'prod-ref-520', quantity: 5 },
            ],
            shippingAddress: VALID_ADDRESS,
          }),
        InsufficientStockError
      );
    } finally {
      await removeTempDataDir(dir);
    }
  });

  it('revierte la reserva de inventario si falla la persistencia del pedido (sin descuento parcial)', async () => {
    const dir = await createTempDataDir();
    try {
      const productRepo = new JsonProductRepository(path.join(dir, 'seed', 'products.json'));
      const inventoryRepo = new JsonInventoryRepository(
        path.join(dir, 'runtime', 'inventory.json'),
        path.join(dir, 'seed', 'inventory.json')
      );
      const customerRepo = new JsonCustomerRepository(path.join(dir, 'runtime', 'customers.json'));

      const customer = await customerRepo.save({
        id: 'cust-rollback-1',
        firstName: 'Lucia',
        lastName: 'Paredes',
        email: 'lucia@ejemplo.pe',
        phone: '977666555',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      const failingOrderRepo: OrderRepository = {
        findAll: async () => [],
        findById: async () => null,
        findByOrderNumber: async () => null,
        findByCustomerId: async () => [],
        save: async () => {
          throw new StorageError('Fallo simulado al persistir pedido.');
        },
        transitionStatus: async () => {
          throw new StorageError('Fallo simulado en transición.');
        },
      };

      const orderService = new OrderService(
        failingOrderRepo,
        productRepo,
        inventoryRepo,
        customerRepo,
        { freeShippingThresholdPEN: 1500, standardShippingFeePEN: 80 }
      );

      const before = await inventoryRepo.findByProductId('prod-ref-520');
      assert.equal(before?.reserved, 0);

      await assert.rejects(
        () =>
          orderService.createOrder({
            customerId: customer.id,
            items: [{ productId: 'prod-ref-520', quantity: 2 }],
            shippingAddress: VALID_ADDRESS,
          }),
        StorageError
      );

      // El inventario debe haber liberado la reserva mediante movimiento RELEASE (delta rollback)
      const after = await inventoryRepo.findByProductId('prod-ref-520');
      assert.equal(after?.stock, before?.stock);
      assert.equal(after?.reserved, 0);
      assert.equal(after?.movements[after.movements.length - 1].type, 'RELEASE');
    } finally {
      await removeTempDataDir(dir);
    }
  });
});
