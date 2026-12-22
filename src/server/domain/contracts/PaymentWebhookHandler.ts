/**
 * Contrato arquitectónico para recepción y reconciliación idempotente
 * de webhooks de pasarelas de pago (ej. Culqi en Fase 4).
 */

export interface IncomingWebhookRequest {
  provider: string;
  rawBody: string;
  headers: Record<string, string | undefined>;
}

export interface WebhookHandlingResult {
  eventId: string;
  eventType: string;
  processed: boolean;
  duplicate: boolean;
}

export interface PaymentWebhookHandler {
  readonly providerName: string;
  verifySignature(request: IncomingWebhookRequest): Promise<boolean>;
  handleEvent(request: IncomingWebhookRequest): Promise<WebhookHandlingResult>;
}
