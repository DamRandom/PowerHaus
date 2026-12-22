/**
 * Contrato arquitectónico para facturación electrónica SUNAT vía PSE/OSE (Fase 5).
 * Permite emitir Boletas (03), Facturas (01) y Notas de Crédito (07) sin acoplar
 * reglas tributarias al dominio central de pedidos.
 */

export type FiscalDocumentType = 'BOLETA' | 'FACTURA' | 'CREDIT_NOTE';

export interface EmitFiscalDocumentInput {
  orderId: string;
  orderNumber: string;
  documentType: FiscalDocumentType;
  customerDocumentType: 'DNI' | 'RUC' | 'CE' | 'PASSPORT';
  customerDocumentNumber: string;
  customerLegalName: string;
  customerFiscalAddress?: string;
  currency: 'PEN';
  totalAmount: number;
  referenceDocumentSeries?: string;
  referenceDocumentNumber?: string;
}

export interface FiscalDocumentResult {
  provider: string;
  series: string;
  correlative: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  hashCpe?: string;
  pdfUrl?: string;
  xmlUrl?: string;
  cdrUrl?: string;
  rejectionReason?: string;
}

export interface ElectronicInvoicingProvider {
  readonly providerName: string;
  emitDocument(input: EmitFiscalDocumentInput): Promise<FiscalDocumentResult>;
  getDocumentStatus(
    series: string,
    correlative: string
  ): Promise<FiscalDocumentResult>;
}
