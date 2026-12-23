import { Order, OrderStatus } from '../../domain/entities/order';
import { NotFoundError } from '../../domain/errors';
import {
  OrderRepository,
  OrderTransitionResult,
} from '../../domain/repositories/OrderRepository';
import { JsonFileStore } from '../storage/JsonFileStore';

function isOrderArray(data: unknown): data is Order[] {
  return (
    Array.isArray(data) &&
    data.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as Order).id === 'string' &&
        typeof (item as Order).orderNumber === 'string' &&
        typeof (item as Order).customerId === 'string' &&
        Array.isArray((item as Order).items) &&
        typeof (item as Order).total === 'number'
    )
  );
}

export class JsonOrderRepository implements OrderRepository {
  private readonly store: JsonFileStore<Order[]>;

  constructor(runtimeFilePath: string) {
    this.store = new JsonFileStore<Order[]>({
      filePath: runtimeFilePath,
      defaultValue: () => [],
      validate: isOrderArray,
    });
  }

  async findAll(): Promise<Order[]> {
    return this.store.read();
  }

  async findById(id: string): Promise<Order | null> {
    const orders = await this.store.read();
    return orders.find((o) => o.id === id) ?? null;
  }

  async findByOrderNumber(orderNumber: string): Promise<Order | null> {
    const orders = await this.store.read();
    return (
      orders.find((o) => o.orderNumber.toLowerCase() === orderNumber.toLowerCase()) ??
      null
    );
  }

  async findByCustomerId(customerId: string): Promise<Order[]> {
    const orders = await this.store.read();
    return orders.filter((o) => o.customerId === customerId);
  }

  async save(order: Order): Promise<Order> {
    return this.store.update((orders) => {
      const idx = orders.findIndex((o) => o.id === order.id);
      const next =
        idx >= 0
          ? orders.map((o, i) => (i === idx ? order : o))
          : [...orders, order];
      return { nextData: next, result: order };
    });
  }

  async transitionStatus(
    orderId: string,
    nextStatus: OrderStatus,
    validateTransition: (currentStatus: OrderStatus, nextStatus: OrderStatus) => void
  ): Promise<OrderTransitionResult> {
    return this.store.update((orders) => {
      const idx = orders.findIndex((o) => o.id === orderId);
      if (idx < 0) {
        throw new NotFoundError('Pedido', orderId);
      }

      const current = orders[idx];
      validateTransition(current.status, nextStatus);

      const updated: Order = {
        ...current,
        status: nextStatus,
        updatedAt: new Date().toISOString(),
      };

      const nextOrders = orders.map((o, i) => (i === idx ? updated : o));
      return {
        nextData: nextOrders,
        result: {
          previousStatus: current.status,
          order: updated,
        },
      };
    });
  }
}
