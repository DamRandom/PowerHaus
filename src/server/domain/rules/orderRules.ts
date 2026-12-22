import {
  ALLOWED_ORDER_TRANSITIONS,
  OrderItem,
  OrderStatus,
} from '../entities/order';
import { InvalidStateTransitionError, ValidationError } from '../errors';

export function roundCurrency(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function assertValidOrderTransition(
  currentStatus: OrderStatus,
  nextStatus: OrderStatus
): void {
  const allowed = ALLOWED_ORDER_TRANSITIONS[currentStatus];
  if (!allowed.includes(nextStatus)) {
    throw new InvalidStateTransitionError(currentStatus, nextStatus);
  }
}

export interface ShippingCalculationPolicy {
  freeShippingThresholdPEN: number;
  standardShippingFeePEN: number;
}

export interface TaxCalculationResult {
  /**
   * Separado deliberadamente del subtotal para incorporar posteriormente
   * reglas fiscales SUNAT (IGV 18% desagregado/incluido según régimen).
   */
  taxes: number;
  mode: 'DEFERRED_PENDING_FISCAL_RULES';
}

export interface OrderTotals {
  subtotal: number;
  shipping: number;
  taxes: number;
  total: number;
}

/**
 * Calcula los importes de un pedido exclusivamente en el servidor.
 * Las reglas tributarias definitivas de IGV/SUNAT se mantienen desacopladas
 * para su integración posterior sin alterar el contrato de cálculo.
 */
export function calculateOrderTotals(
  items: OrderItem[],
  shippingPolicy: ShippingCalculationPolicy,
  taxCalculator: (subtotal: number, shipping: number) => TaxCalculationResult = () => ({
    taxes: 0,
    mode: 'DEFERRED_PENDING_FISCAL_RULES',
  })
): OrderTotals {
  if (items.length === 0) {
    throw new ValidationError('Un pedido debe contener al menos un artículo.');
  }

  const subtotal = roundCurrency(
    items.reduce((acc, item) => {
      const expectedLine = roundCurrency(item.unitPrice * item.quantity);
      if (Math.abs(expectedLine - item.lineTotal) > 0.001) {
        throw new ValidationError(
          `Inconsistencia en el total de línea para el producto ${item.productId}.`
        );
      }
      return acc + expectedLine;
    }, 0)
  );

  const shipping =
    subtotal >= shippingPolicy.freeShippingThresholdPEN
      ? 0
      : roundCurrency(shippingPolicy.standardShippingFeePEN);

  const taxResult = taxCalculator(subtotal, shipping);
  const taxes = roundCurrency(taxResult.taxes);
  const total = roundCurrency(subtotal + shipping + taxes);

  if (total <= 0) {
    throw new ValidationError('El total del pedido debe ser mayor a 0.');
  }

  return { subtotal, shipping, taxes, total };
}
