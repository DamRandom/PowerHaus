import { Order, OrderStatus } from '../entities/order';

export interface OrderTransitionResult {
  previousStatus: OrderStatus;
  order: Order;
}

export interface OrderRepository {
  findAll(): Promise<Order[]>;
  findById(id: string): Promise<Order | null>;
  findByOrderNumber(orderNumber: string): Promise<Order | null>;
  findByCustomerId(customerId: string): Promise<Order[]>;
  save(order: Order): Promise<Order>;

  /**
   * Ejecuta una transición de estado de forma atómica dentro de la sección
   * crítica del repositorio para impedir transiciones concurrentes duplicadas.
   */
  transitionStatus(
    orderId: string,
    nextStatus: OrderStatus,
    validateTransition: (currentStatus: OrderStatus, nextStatus: OrderStatus) => void
  ): Promise<OrderTransitionResult>;
}
