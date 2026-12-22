/**
 * Contrato arquitectónico para proveedores de pago (ej. Culqi en Fase 4).
 * En Fase 2 solo se define el contrato; no existe ninguna implementación activa.
 */

export type PaymentMethodKind = 'CARD' | 'YAPE' | 'PAGOEFECTIVO';

export interface CreatePaymentIntentInput {
  orderId: string;
  orderNumber: string;
  amountCents: number;
  currency: 'PEN';
  customerEmail: string;
  method: PaymentMethodKind;
  tokenId?: string;
  idempotencyKey: string;
  metadata?: Record<string, string>;
}

export interface PaymentIntentResult {
  provider: string;
  providerTransactionId: string;
  status: 'PENDING' | 'AUTHORIZED' | 'PAID' | 'FAILED';
  cipCode?: string;
  expiresAt?: string;
  rawStatus?: string;
}

export interface RefundPaymentInput {
  providerTransactionId: string;
  amountCents: number;
  reason: string;
  idempotencyKey: string;
}

export interface RefundPaymentResult {
  providerRefundId: string;
  status: 'PENDING' | 'SUCCEEDED' | 'FAILED';
}

export interface PaymentProvider {
  readonly providerName: string;
  createPayment(input: CreatePaymentIntentInput): Promise<PaymentIntentResult>;
  refundPayment(input: RefundPaymentInput): Promise<RefundPaymentResult>;
}
