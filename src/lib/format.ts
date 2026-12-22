import { ProductDimensions } from '@/types';
import { STORE_CONFIG } from '@/config/store';

const penFormatter = new Intl.NumberFormat(STORE_CONFIG.locale, {
  style: 'currency',
  currency: STORE_CONFIG.currency,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formatea un monto numérico en Soles Peruanos (PEN) usando Intl.NumberFormat('es-PE').
 */
export function formatCurrency(amount: number): string {
  return penFormatter.format(amount);
}

/**
 * Formatea las dimensiones estructuradas de un electrodoméstico con sus unidades (cm).
 */
export function formatDimensions(dimensions: ProductDimensions): string {
  const unit = dimensions.unit || 'cm';
  const parts: string[] = [];

  if (typeof dimensions.width === 'number') {
    parts.push(`${dimensions.width} ancho`);
  }
  if (typeof dimensions.depth === 'number') {
    parts.push(`${dimensions.depth} prof.`);
  }
  if (typeof dimensions.height === 'number') {
    parts.push(`${dimensions.height} alto`);
  }

  if (parts.length === 0) return '';
  return `${parts.join(' × ')} ${unit}`;
}

/**
 * Formatea el peso de un electrodoméstico en kilogramos.
 */
export function formatWeight(weightKg: number): string {
  return `${weightKg} kg`;
}

/**
 * Etiquetas estandarizadas en español para especificaciones de electrodomésticos.
 */
export const SPECIFICATION_LABELS: Record<string, string> = {
  material: 'Material',
  dimensions: 'Dimensiones',
  weightKg: 'Peso aproximado',
  finish: 'Acabado',
  origin: 'Origen',
};
