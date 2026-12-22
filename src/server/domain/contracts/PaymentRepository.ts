/**
 * Contrato arquitectónico para persistencia de transacciones de pago (Fase 4).
 * No almacena números de tarjeta ni CVV; solo referencias de proveedor y estados.
 */

import { PaymentStatus } from '../entities/order';

export interface PaymentRecord {
  id: string;
  orderId: string;
  provider: string;
  providerTransactionId: string;
  amountCents: number;
  currency: 'PEN';
  status: PaymentStatus;
  idempotencyKey: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRepository {
  findById(id: string): Promise<PaymentRecord | null>;
  findByOrderId(orderId: string): Promise<PaymentRecord[]>;
  findByProviderTransactionId(
    provider: string,
    providerTransactionId: string
  ): Promise<PaymentRecord | null>;
  save(record: PaymentRecord): Promise<PaymentRecord>;
}
