import { Product } from '@/types';
import productsData from '@/data/products.json';

// Simulated delay to mimic a real database/API call (Removed)
// const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Mock database
const db = productsData as Product[];

/**
 * Service Layer for Products
 * All functions return Promises to simulate real backend fetching.
 * This is ideal for Next.js App Router Server Components.
 */
export const ProductService = {
  /**
   * Retrieves all products from the database.
   */
  async getAllProducts(): Promise<Product[]> {
    return db;
  },

  /**
   * Retrieves products marked as featured.
   */
  async getFeaturedProducts(): Promise<Product[]> {
    return db.filter((p) => p.organization.tags.includes('featured'));
  },

  /**
   * Retrieves a specific product by its slug.
   */
  async getProductBySlug(slug: string): Promise<Product | undefined> {
    return db.find((p) => p.slug === slug);
  },

  /**
   * Retrieves products belonging to a specific category.
   */
  async getProductsByCategory(category: string): Promise<Product[]> {
    return db.filter((p) => p.organization.category.toLowerCase() === category.toLowerCase());
  },

  /**
   * Retrieves a unique list of all available categories.
   */
  async getAllCategories(): Promise<string[]> {
    return [...new Set(db.map((p) => p.organization.category))];
  },
};
