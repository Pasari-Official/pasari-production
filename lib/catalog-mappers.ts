import type { Category, Product } from "@/lib/data";

export type CategoryRow = { id: number; slug: string; name: string; icon: string; description: string };
export type ProductRow = {
  id: number; slug: string; name: string; unit: string; price: number; old_price: number | null; badge: string | null;
  emoji: string; tone: string; image_url: string; description: string; rating: number | string; sold_label: string;
  categories: { name: string; slug: string } | { name: string; slug: string }[] | null;
};

export const PRODUCT_COLUMNS =
  "id, slug, name, unit, price, old_price, badge, emoji, tone, image_url, description, rating, sold_label, categories!inner(name, slug)";

export type StockRow = { product_id: number; available: number };
/** Adds public availability (capped at 99 by the database). Products missing from the feed count as sold out. */
export function applyStock(products: Product[], rows: StockRow[]): Product[] {
  const byId = new Map(rows.map((r) => [Number(r.product_id), Number(r.available)]));
  return products.map((p) => ({ ...p, stock: byId.get(p.id) ?? 0 }));
}

export function mapCategory(row: CategoryRow): Category {
  return { name: row.name, slug: row.slug, icon: row.icon, count: "Jelajahi produk", description: row.description };
}

export function mapProduct(row: ProductRow): Product {
  const cat = Array.isArray(row.categories) ? row.categories[0] : row.categories;
  if (!cat) throw new Error(`Produk ${row.slug} tidak memiliki kategori`);
  const product: Product = {
    id: Number(row.id), slug: row.slug, name: row.name, category: cat.name, unit: row.unit, price: Number(row.price),
    emoji: row.emoji, tone: row.tone, image: row.image_url, description: row.description, rating: Number(row.rating), sold: row.sold_label,
  };
  if (row.old_price != null) product.oldPrice = Number(row.old_price);
  if (row.badge) product.badge = row.badge;
  return product;
}
