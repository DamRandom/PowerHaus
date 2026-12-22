import crypto from 'node:crypto';
import {
  InventoryMovement,
  InventoryRecord,
} from '../../domain/entities/inventory';
import {
  Order,
  OrderItem,
  OrderStatus,
} from '../../domain/entities/order';
import { NotFoundError, ValidationError } from '../../domain/errors';
import { CustomerRepository } from '../../domain/repositories/CustomerRepository';
import { InventoryRepository } from '../../domain/repositories/InventoryRepository';
import { OrderRepository } from '../../domain/repositories/OrderRepository';
import { ProductRepository } from '../../domain/repositories/ProductRepository';
import { assertSufficientStock } from '../../domain/rules/inventoryRules';
import {
  assertValidOrderTransition,
  calculateOrderTotals,
  roundCurrency,
  ShippingCalculationPolicy,
} from '../../domain/rules/orderRules';
import {
  validateCreateOrderInput,
  validateOrderStatus,
} from '../validation/schemas';

function generateOrderNumber(now: Date): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `PH-${y}${m}${d}-${suffix}`;
}

export class OrderService {
  constructor(
    private readonly orderRepo: OrderRepository,
    private readonly productRepo: ProductRepository,
    private readonly inventoryRepo: InventoryRepository,
    private readonly customerRepo: CustomerRepository,
    private readonly shippingPolicy: ShippingCalculationPolicy
  ) {}

  /**
   * Crea un pedido real:
   * 1. Valida payload y rechaza totales/precios manipulados.
   * 2. Verifica cliente, productos activos y stock suficiente ANTES de escribir.
   * 3. Reserva inventario en lote y persiste el pedido.
   * 4. Si falla la persistencia del pedido, revierte la reserva de inventario
   *    para evitar descuentos parciales.
   */
  async createOrder(rawInput: unknown): Promise<Order> {
    const input = validateCreateOrderInput(rawInput);

    const customer = await this.customerRepo.findById(input.customerId);
    if (!customer) {
      throw new NotFoundError('Cliente', input.customerId);
    }

    // Consolidar cantidades por productId para evitar bypass de stock con líneas duplicadas
    const consolidated = new Map<
      string,
      { quantity: number; expectedUnitPrice?: number }
    >();
    for (const line of input.items) {
      const prev = consolidated.get(line.productId);
      if (prev) {
        if (
          line.expectedUnitPrice !== undefined &&
          prev.expectedUnitPrice !== undefined &&
          Math.abs(line.expectedUnitPrice - prev.expectedUnitPrice) > 0.001
        ) {
          throw new ValidationError(
            `Precios inconsistentes enviados para el producto ${line.productId}.`
          );
        }
        consolidated.set(line.productId, {
          quantity: prev.quantity + line.quantity,
          expectedUnitPrice: line.expectedUnitPrice ?? prev.expectedUnitPrice,
        });
      } else {
        consolidated.set(line.productId, {
          quantity: line.quantity,
          expectedUnitPrice: line.expectedUnitPrice,
        });
      }
    }

    const orderItems: OrderItem[] = [];
    const originalInventorySnapshots: InventoryRecord[] = [];
    const updatedInventoryBatch: InventoryRecord[] = [];

    const nowDate = new Date();
    const nowIso = nowDate.toISOString();
    const orderId = `ord-${crypto.randomUUID()}`;
    const orderNumber = generateOrderNumber(nowDate);

    // Fase de validación completa (ninguna escritura todavía)
    for (const [productId, req] of consolidated.entries()) {
      const product = await this.productRepo.findById(productId);
      if (!product) {
        throw new NotFoundError('Producto', productId);
      }
      if (product.status !== 'ACTIVE') {
        throw new ValidationError(
          `El producto "${product.name}" no está disponible para la venta (estado: ${product.status}).`
        );
      }
      if (product.price <= 0) {
        throw new ValidationError(
          `El producto "${product.name}" tiene un precio inválido en catálogo.`
        );
      }

      // Si el cliente envió un precio de referencia y difiere del precio real, rechazar
      if (
        req.expectedUnitPrice !== undefined &&
        Math.abs(req.expectedUnitPrice - product.price) > 0.001
      ) {
        throw new ValidationError(
          `El precio enviado para "${product.name}" no coincide con el precio vigente del catálogo.`,
          { price: 'Precio manipulado o desactualizado.' }
        );
      }

      const inv = await this.inventoryRepo.findByProductId(productId);
      if (!inv) {
        throw new NotFoundError('Inventario', productId);
      }
      assertSufficientStock(inv, req.quantity);

      const lineTotal = roundCurrency(product.price * req.quantity);
      orderItems.push({
        productId: product.id,
        sku: product.sku,
        name: product.name,
        model: product.model,
        unitPrice: product.price,
        quantity: req.quantity,
        lineTotal,
      });

      originalInventorySnapshots.push(inv);

      const movement: InventoryMovement = {
        id: `mov-${crypto.randomUUID()}`,
        productId: product.id,
        type: 'RESERVATION',
        quantityDelta: -req.quantity,
        previousStock: inv.stock,
        newStock: inv.stock,
        referenceId: orderId,
        reason: `Reserva para pedido ${orderNumber}`,
        createdAt: nowIso,
      };

      updatedInventoryBatch.push({
        ...inv,
        reserved: inv.reserved + req.quantity,
        updatedAt: nowIso,
        movements: [...inv.movements, movement],
      });
    }

    const totals = calculateOrderTotals(orderItems, this.shippingPolicy);

    const order: Order = {
      id: orderId,
      orderNumber,
      customerId: customer.id,
      items: orderItems,
      subtotal: totals.subtotal,
      shipping: totals.shipping,
      taxes: totals.taxes,
      total: totals.total,
      currency: 'PEN',
      status: 'PENDING_PAYMENT',
      paymentStatus: 'PENDING',
      shippingAddress: input.shippingAddress,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    // Fase de persistencia con compensación (rollback) ante fallo
    await this.inventoryRepo.saveMany(updatedInventoryBatch);

    try {
      return await this.orderRepo.save(order);
    } catch (error) {
      // Revertir inventario al snapshot original para mantener consistencia
      await this.inventoryRepo.saveMany(originalInventorySnapshots).catch(() => undefined);
      throw error;
    }
  }

  async getOrderById(id: string): Promise<Order> {
    const order = await this.orderRepo.findById(id);
    if (!order) {
      throw new NotFoundError('Pedido', id);
    }
    return order;
  }

  async getOrderByNumber(orderNumber: string): Promise<Order> {
    const order = await this.orderRepo.findByOrderNumber(orderNumber);
    if (!order) {
      throw new NotFoundError('Pedido', orderNumber);
    }
    return order;
  }

  async updateOrderStatus(orderId: string, rawNextStatus: unknown): Promise<Order> {
    const nextStatus: OrderStatus = validateOrderStatus(rawNextStatus);
    const order = await this.getOrderById(orderId);

    assertValidOrderTransition(order.status, nextStatus);

    const nowIso = new Date().toISOString();
    const originalSnapshots: InventoryRecord[] = [];
    const nextInventoryBatch: InventoryRecord[] = [];

    // Sincronizar inventario según la transición
    if (order.status === 'PENDING_PAYMENT' && nextStatus === 'CONFIRMED') {
      for (const item of order.items) {
        const inv = await this.inventoryRepo.findByProductId(item.productId);
        if (!inv) throw new NotFoundError('Inventario', item.productId);
        const nextStock = inv.stock - item.quantity;
        if (nextStock < 0) {
          throw new ValidationError(
            `Stock inconsistente al confirmar el pedido ${order.orderNumber}.`
          );
        }
        originalSnapshots.push(inv);
        nextInventoryBatch.push({
          ...inv,
          stock: nextStock,
          reserved: Math.max(0, inv.reserved - item.quantity),
          updatedAt: nowIso,
          movements: [
            ...inv.movements,
            {
              id: `mov-${crypto.randomUUID()}`,
              productId: item.productId,
              type: 'SALE',
              quantityDelta: -item.quantity,
              previousStock: inv.stock,
              newStock: nextStock,
              referenceId: order.id,
              reason: `Confirmación de pedido ${order.orderNumber}`,
              createdAt: nowIso,
            },
          ],
        });
      }
    } else if (nextStatus === 'CANCELLED') {
      const wasPending = order.status === 'PENDING_PAYMENT';
      for (const item of order.items) {
        const inv = await this.inventoryRepo.findByProductId(item.productId);
        if (!inv) continue;
        originalSnapshots.push(inv);

        if (wasPending) {
          nextInventoryBatch.push({
            ...inv,
            reserved: Math.max(0, inv.reserved - item.quantity),
            updatedAt: nowIso,
            movements: [
              ...inv.movements,
              {
                id: `mov-${crypto.randomUUID()}`,
                productId: item.productId,
                type: 'RELEASE',
                quantityDelta: item.quantity,
                previousStock: inv.stock,
                newStock: inv.stock,
                referenceId: order.id,
                reason: `Liberación por cancelación de pedido ${order.orderNumber}`,
                createdAt: nowIso,
              },
            ],
          });
        } else {
          const restoredStock = inv.stock + item.quantity;
          nextInventoryBatch.push({
            ...inv,
            stock: restoredStock,
            updatedAt: nowIso,
            movements: [
              ...inv.movements,
              {
                id: `mov-${crypto.randomUUID()}`,
                productId: item.productId,
                type: 'RESTOCK',
                quantityDelta: item.quantity,
                previousStock: inv.stock,
                newStock: restoredStock,
                referenceId: order.id,
                reason: `Reposición por cancelación de pedido ${order.orderNumber}`,
                createdAt: nowIso,
              },
            ],
          });
        }
      }
    }

    const updatedOrder: Order = {
      ...order,
      status: nextStatus,
      updatedAt: nowIso,
    };

    if (nextInventoryBatch.length > 0) {
      await this.inventoryRepo.saveMany(nextInventoryBatch);
    }

    try {
      return await this.orderRepo.save(updatedOrder);
    } catch (error) {
      if (originalSnapshots.length > 0) {
        await this.inventoryRepo.saveMany(originalSnapshots).catch(() => undefined);
      }
      throw error;
    }
  }
}
