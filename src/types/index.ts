// ============================================================
// TIPOS DE PRESENTACIÓN DEL STOREFRONT POWERHAUS (ELECTRODOMÉSTICOS)
// ============================================================

import type {
  EnergyEfficiencyRating,
  ProductDimensions,
  ProductStatus,
  ProductWarranty,
  ProductWeight,
} from '@/server/domain/entities/product';

export type {
  EnergyEfficiencyRating,
  ProductDimensions,
  ProductStatus,
  ProductWarranty,
  ProductWeight,
};

/** Representa un electrodoméstico enriquecido para el storefront. */
export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  brandId: string;
  brandName: string;
  categoryId: string;
  categoryName: string;
  model: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  currency: 'PEN';
  images: string[];
  specifications: Record<string, string | number | boolean>;
  dimensions: ProductDimensions;
  weight: ProductWeight;
  warranty: ProductWarranty;
  energyEfficiency: EnergyEfficiencyRating;
  stock: number;
  availableStock: number;
  inStock: boolean;
  featured: boolean;
  status: ProductStatus;
  createdAt: string;
  updatedAt: string;
}

/** Representa un ítem dentro del carrito de compras. */
export interface CartItem {
  product: Product;
  quantity: number;
}

/** Estado y acciones del contexto del carrito. */
export interface CartContextType {
  items: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (isOpen: boolean) => void;
  cartTotal: number;
  itemCount: number;
}
