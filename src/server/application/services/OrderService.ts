import crypto from 'node:crypto';
import { Order, OrderItem, OrderStatus } from '../../domain/entities/order';
import { NotFoundError, ValidationError } from '../../domain/errors';
import { CustomerRepository } from '../../domain/repositories/CustomerRepository';
import {
  InventoryQuantityItem,
  InventoryRepository,
} from '../../domain/repositories/InventoryRepository';
import { OrderRepository } from '../../domain/repositories/OrderRepository';
import { ProductRepository } from '../../domain/repositories/ProductRepository';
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
   * 1. Valida payload, cliente, productos activos y precios vigentes.
   * 2. Reserva inventario de forma ATÓMICA dentro del lock del repositorio (`reserveBatch`).
   * 3. Persiste el pedido (`orderRepo.save`).
   * 4. Si falla la persistencia del pedido, ejecuta compensación por DELTA (`releaseBatch`)
   *    sin sobrescribir modificaciones concurrentes de otros pedidos.
   */
  async createOrder(rawInput: unknown): Promise<Order> {
    const input = validateCreateOrderInput(rawInput);

    const customer = await this.customerRepo.findById(input.customerId);
    if (!customer) {
      throw new NotFoundError('Cliente', input.customerId);
    }

    // Consolidar cantidades por productId para evitar bypass con líneas duplicadas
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
    const inventoryBatch: InventoryQuantityItem[] = [];

    const nowDate = new Date();
    const nowIso = nowDate.toISOString();
    const orderId = `ord-${crypto.randomUUID()}`;
    const orderNumber = generateOrderNumber(nowDate);

    // Fase 1: Validar productos activos y precios de catálogo (sin mutar estado)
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

      if (
        req.expectedUnitPrice !== undefined &&
        Math.abs(req.expectedUnitPrice - product.price) > 0.001
      ) {
        throw new ValidationError(
          `El precio enviado para "${product.name}" no coincide con el precio vigente del catálogo.`,
          { price: 'Precio manipulado o desactualizado.' }
        );
      }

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
      inventoryBatch.push({
        productId: product.id,
        quantity: req.quantity,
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

    // Fase 2: Reserva atómica en inventario (valida stock y reserva dentro del mismo lock)
    await this.inventoryRepo.reserveBatch(
      inventoryBatch,
      orderId,
      `Reserva para pedido ${orderNumber}`
    );

    // Fase 3: Persistir pedido; ante fallo, liberar únicamente el delta reservado
    try {
      return await this.orderRepo.save(order);
    } catch (error) {
      await this.inventoryRepo
        .releaseBatch(
          inventoryBatch,
          orderId,
          `Rollback por fallo al persistir pedido ${orderNumber}`
        )
        .catch(() => undefined);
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

  /**
   * Actualiza el estado de un pedido de forma atómica:
   * 1. Aplica `transitionStatus()` dentro del lock de `orders.json` (evita dobles
   *    transiciones concurrentes y dobles descuentos/liberaciones).
   * 2. Ejecuta el delta atómico de inventario correspondiente (`commitSaleBatch`,
   *    `releaseBatch` o `restockBatch`).
   * 3. Si falla el inventario, revierte únicamente el estado del pedido a `previousStatus`.
   */
  async updateOrderStatus(orderId: string, rawNextStatus: unknown): Promise<Order> {
    const nextStatus: OrderStatus = validateOrderStatus(rawNextStatus);

    const { previousStatus, order } = await this.orderRepo.transitionStatus(
      orderId,
      nextStatus,
      assertValidOrderTransition
    );

    const inventoryBatch: InventoryQuantityItem[] = order.items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
    }));

    try {
      if (previousStatus === 'PENDING_PAYMENT' && nextStatus === 'CONFIRMED') {
        await this.inventoryRepo.commitSaleBatch(
          inventoryBatch,
          order.id,
          `Confirmación de pedido ${order.orderNumber}`
        );
      } else if (nextStatus === 'CANCELLED') {
        if (previousStatus === 'PENDING_PAYMENT') {
          await this.inventoryRepo.releaseBatch(
            inventoryBatch,
            order.id,
            `Liberación por cancelación de pedido ${order.orderNumber}`
          );
        } else if (
          previousStatus === 'CONFIRMED' ||
          previousStatus === 'PREPARING'
        ) {
          await this.inventoryRepo.restockBatch(
            inventoryBatch,
            order.id,
            `Reposición por cancelación de pedido ${order.orderNumber}`
          );
        }
      }
    } catch (error) {
      await this.orderRepo
        .transitionStatus(orderId, previousStatus, () => undefined)
        .catch(() => undefined);
      throw error;
    }

    return order;
  }
}
