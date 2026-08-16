/**
 * ============================================================
 * DATOS DE PRODUCTOS (MOCK / PROTOTIPO)
 * ============================================================
 * Sustituye este array con una llamada a tu API o CMS real.
 * La estructura del objeto `Product` está definida en `src/types/index.ts`.
 */

import { Product } from '@/types';
import productsData from './products.json';

// Cast the imported JSON to our Product type array
export const mockProducts = productsData as Product[];

// ============================================================
// HELPERS / FUNCIONES DE CONSULTA
// ============================================================

/** Retorna todos los productos del catálogo. */
export const getAllProducts = (): Product[] => mockProducts;

/** Retorna los productos marcados como "featured" en sus tags. */
export const getFeaturedProducts = (): Product[] =>
  mockProducts.filter((p) => p.organization.tags.includes('featured'));

/** Busca un producto por su slug. Retorna undefined si no existe. */
export const getProductBySlug = (slug: string): Product | undefined =>
  mockProducts.find((p) => p.slug === slug);

/** Retorna los productos de una categoría específica. */
export const getProductsByCategory = (category: string): Product[] =>
  mockProducts.filter((p) => p.organization.category.toLowerCase() === category.toLowerCase());

/** Retorna todas las categorías únicas del catálogo. */
export const getAllCategories = (): string[] =>
  [...new Set(mockProducts.map((p) => p.organization.category))];

