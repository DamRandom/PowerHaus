import {
  CreateCustomerInput,
  CustomerDocumentType,
} from '../../domain/entities/customer';
import {
  CreateOrderInput,
  CreateOrderItemInput,
  OrderStatus,
  ShippingAddress,
} from '../../domain/entities/order';
import { ValidationError } from '../../domain/errors';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_DOC_TYPES: readonly CustomerDocumentType[] = [
  'DNI',
  'CE',
  'RUC',
  'PASSPORT',
];
const VALID_ORDER_STATUSES: readonly OrderStatus[] = [
  'PENDING_PAYMENT',
  'CONFIRMED',
  'PREPARING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
];

const FORBIDDEN_PAYMENT_KEYS = [
  'cardNumber',
  'card_number',
  'cvv',
  'cvc',
  'expiry',
  'expiration',
  'password',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertNoForbiddenSensitiveFields(obj: Record<string, unknown>): void {
  for (const key of Object.keys(obj)) {
    if (FORBIDDEN_PAYMENT_KEYS.includes(key)) {
      throw new ValidationError(
        `El campo "${key}" no está permitido en esta solicitud.`,
        { [key]: 'No se aceptan credenciales ni datos de tarjeta en este endpoint.' }
      );
    }
  }
}

function requireNonEmptyString(
  obj: Record<string, unknown>,
  field: string,
  label: string,
  errors: Record<string, string>,
  maxLength = 200
): string {
  const raw = obj[field];
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    errors[field] = `${label} es obligatorio.`;
    return '';
  }
  const trimmed = raw.trim();
  if (trimmed.length > maxLength) {
    errors[field] = `${label} excede el máximo de ${maxLength} caracteres.`;
    return '';
  }
  return trimmed;
}

export function validateCreateCustomerInput(payload: unknown): CreateCustomerInput {
  if (!isRecord(payload)) {
    throw new ValidationError('El cuerpo de la solicitud debe ser un objeto JSON válido.');
  }
  assertNoForbiddenSensitiveFields(payload);

  const errors: Record<string, string> = {};
  const firstName = requireNonEmptyString(payload, 'firstName', 'El nombre', errors, 100);
  const lastName = requireNonEmptyString(payload, 'lastName', 'Los apellidos', errors, 100);
  const emailRaw = requireNonEmptyString(payload, 'email', 'El correo electrónico', errors, 160);
  const phone = requireNonEmptyString(payload, 'phone', 'El teléfono', errors, 30);

  const email = emailRaw.toLowerCase();
  if (email && !EMAIL_REGEX.test(email)) {
    errors.email = 'El correo electrónico no tiene un formato válido.';
  }

  let documentType: CustomerDocumentType | undefined;
  let documentNumber: string | undefined;

  if (payload.documentType !== undefined && payload.documentType !== '') {
    if (
      typeof payload.documentType !== 'string' ||
      !VALID_DOC_TYPES.includes(payload.documentType as CustomerDocumentType)
    ) {
      errors.documentType = 'Tipo de documento inválido (DNI, CE, RUC o PASSPORT).';
    } else {
      documentType = payload.documentType as CustomerDocumentType;
    }
  }

  if (payload.documentNumber !== undefined && payload.documentNumber !== '') {
    if (typeof payload.documentNumber !== 'string' || payload.documentNumber.trim().length < 6) {
      errors.documentNumber = 'El número de documento debe tener al menos 6 caracteres.';
    } else {
      documentNumber = payload.documentNumber.trim();
    }
  }

  if (Object.keys(errors).length > 0) {
    throw new ValidationError('Datos de cliente inválidos.', errors);
  }

  return {
    firstName,
    lastName,
    email,
    phone,
    ...(documentType ? { documentType } : {}),
    ...(documentNumber ? { documentNumber } : {}),
  };
}

export function validateCreateOrderInput(payload: unknown): CreateOrderInput {
  if (!isRecord(payload)) {
    throw new ValidationError('El cuerpo de la solicitud debe ser un objeto JSON válido.');
  }
  assertNoForbiddenSensitiveFields(payload);

  // Rechazar explícitamente intentos de enviar totales precalculados por el cliente
  for (const serverCalculatedKey of ['subtotal', 'shipping', 'taxes', 'total', 'status', 'paymentStatus']) {
    if (payload[serverCalculatedKey] !== undefined) {
      throw new ValidationError(
        `El campo "${serverCalculatedKey}" es calculado exclusivamente por el servidor y no debe enviarse.`,
        { [serverCalculatedKey]: 'Campo controlado por el servidor.' }
      );
    }
  }

  const errors: Record<string, string> = {};
  const customerId = requireNonEmptyString(payload, 'customerId', 'El identificador de cliente', errors, 120);

  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    errors.items = 'El pedido debe incluir al menos un producto.';
  }

  const items: CreateOrderItemInput[] = [];
  if (Array.isArray(payload.items)) {
    payload.items.forEach((rawItem, index) => {
      if (!isRecord(rawItem)) {
        errors[`items.${index}`] = 'Cada artículo debe ser un objeto válido.';
        return;
      }
      const productId =
        typeof rawItem.productId === 'string' ? rawItem.productId.trim() : '';
      const quantity = rawItem.quantity;

      if (!productId) {
        errors[`items.${index}.productId`] = 'El productId es obligatorio.';
      }
      if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity <= 0) {
        errors[`items.${index}.quantity`] = 'La cantidad debe ser un número entero mayor a 0.';
      }

      let expectedUnitPrice: number | undefined;
      if (rawItem.unitPrice !== undefined || rawItem.price !== undefined || rawItem.expectedUnitPrice !== undefined) {
        const candidate = rawItem.expectedUnitPrice ?? rawItem.unitPrice ?? rawItem.price;
        if (typeof candidate !== 'number' || !Number.isFinite(candidate) || candidate <= 0) {
          errors[`items.${index}.expectedUnitPrice`] = 'Precio de referencia inválido.';
        } else {
          expectedUnitPrice = candidate;
        }
      }

      if (productId && typeof quantity === 'number' && Number.isInteger(quantity) && quantity > 0) {
        items.push({
          productId,
          quantity,
          ...(expectedUnitPrice !== undefined ? { expectedUnitPrice } : {}),
        });
      }
    });
  }

  let shippingAddress: ShippingAddress | null = null;
  if (!isRecord(payload.shippingAddress)) {
    errors.shippingAddress = 'La dirección de envío es obligatoria.';
  } else {
    const addr = payload.shippingAddress;
    const recipientName = requireNonEmptyString(addr, 'recipientName', 'El destinatario', errors, 120);
    const phone = requireNonEmptyString(addr, 'phone', 'El teléfono de entrega', errors, 30);
    const addressLine = requireNonEmptyString(addr, 'addressLine', 'La dirección', errors, 240);
    const district = requireNonEmptyString(addr, 'district', 'El distrito', errors, 100);
    const city = requireNonEmptyString(addr, 'city', 'La ciudad', errors, 100);

    const region =
      typeof addr.region === 'string' && addr.region.trim()
        ? addr.region.trim()
        : undefined;
    const reference =
      typeof addr.reference === 'string' && addr.reference.trim()
        ? addr.reference.trim()
        : undefined;

    shippingAddress = {
      recipientName,
      phone,
      addressLine,
      district,
      city,
      ...(region ? { region } : {}),
      ...(reference ? { reference } : {}),
    };
  }

  if (Object.keys(errors).length > 0 || !shippingAddress) {
    throw new ValidationError('Datos de pedido inválidos.', errors);
  }

  return {
    customerId,
    items,
    shippingAddress,
  };
}

export function validateOrderStatus(status: unknown): OrderStatus {
  if (typeof status !== 'string' || !VALID_ORDER_STATUSES.includes(status as OrderStatus)) {
    throw new ValidationError('Estado de pedido inválido.', {
      status: `Valores permitidos: ${VALID_ORDER_STATUSES.join(', ')}.`,
    });
  }
  return status as OrderStatus;
}

export type CatalogSortOption =
  | 'relevance'
  | 'best-sellers'
  | 'price-asc'
  | 'price-desc'
  | 'name-asc';

export const VALID_CATALOG_SORTS: readonly CatalogSortOption[] = [
  'relevance',
  'best-sellers',
  'price-asc',
  'price-desc',
  'name-asc',
];

export function validateSalesCount(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new ValidationError(
      'El campo "salesCount" debe ser un número entero mayor o igual a 0.',
      { salesCount: 'Debe ser un entero no negativo.' }
    );
  }
  return value;
}

export function parseCatalogSort(value: string | null | undefined): CatalogSortOption {
  if (!value) return 'relevance';
  if (VALID_CATALOG_SORTS.includes(value as CatalogSortOption)) {
    return value as CatalogSortOption;
  }
  return 'relevance';
}

export function parseOptionalPrice(value: string | null | undefined): number | undefined {
  if (!value || !value.trim()) return undefined;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return undefined;
  return num;
}
