// ============================================================
// TIPOS GLOBALES DE LA TIENDA
// Modifica estos tipos para adaptarlos a cualquier tipo de tienda.
// ============================================================

/** Representa un producto en la tienda, escalable para bases de datos documentales/SQL. */
export interface Product {
  id: string;
  slug: string;
  status: 'ACTIVE' | 'DRAFT' | 'ARCHIVED';
  createdAt: string;
  updatedAt: string;
  core: {
    name: string;
    description: string;
    shortDescription: string;
  };
  pricing: {
    price: number;
    compareAtPrice: number | null;
    currency: string;
  };
  inventory: {
    sku: string;
    stock: number;
    trackInventory: boolean;
  };
  media: {
    mainImage: string;
    gallery: string[];
  };
  organization: {
    category: string;
    tags: string[];
  };
  specifications: {
    weight?: number;
    dimensions?: { width: number; height: number; depth: number };
    [key: string]: string | number | boolean | object | undefined;
  };
  seo: {
    title: string;
    description: string;
  };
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
