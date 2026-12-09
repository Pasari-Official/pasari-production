import type { Product } from "./data.ts";

export const LOW_STOCK_THRESHOLD = 5;
/** Largest quantity a shopper may hold in the cart for this product (undefined stock = not tracked, e.g. demo mode). */
export const maxQty = (p: Pick<Product, "stock">): number => Math.max(0, Math.min(99, p.stock ?? 99));
export const isSoldOut = (p: Pick<Product, "stock">): boolean => p.stock !== undefined && p.stock <= 0;
export function stockNote(p: Pick<Product, "stock">): string {
  if (p.stock === undefined) return "";
  if (p.stock <= 0) return "Stok habis";
  return p.stock <= LOW_STOCK_THRESHOLD ? `Sisa ${p.stock}` : "";
}
export function stockStatus(p: Pick<Product, "stock">): string {
  if (p.stock === undefined) return "Tersedia";
  if (p.stock <= 0) return "Stok habis";
  return p.stock <= LOW_STOCK_THRESHOLD ? `Tersisa ${p.stock}` : "Tersedia";
}
