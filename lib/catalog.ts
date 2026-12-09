import { categories as staticCategories, products as staticProducts, type Category, type Product } from "@/lib/data";
import { allowsDemoMode, isInsforgeConfigured } from "@/lib/insforge/config";
import { getPublicClient } from "@/lib/insforge/server";
import { PRODUCT_COLUMNS, applyStock, mapCategory, mapProduct, type CategoryRow, type ProductRow, type StockRow } from "@/lib/catalog-mappers";

export type Catalog = { categories: Category[]; products: Product[]; source: "insforge" | "static" };

/**
 * Storefront catalog. Source of truth is InsForge (RLS exposes only active + storefront_visible rows to anon).
 * - Backend configured  -> read from the database; any error THROWS so ISR keeps serving the last good page
 *   and a build fails loudly instead of silently shipping stale/mock data.
 * - Not configured      -> static data from lib/data.ts, in development/test only.
 */
export async function getCatalog(): Promise<Catalog> {
  if (!isInsforgeConfigured()) {
    if (!allowsDemoMode()) throw new Error("InsForge belum dikonfigurasi di production");
    return { categories: staticCategories, products: staticProducts, source: "static" };
  }
  const db = getPublicClient().database;
  const [cats, prods, stock] = await Promise.all([
    db.from("categories").select("id, slug, name, icon, description").eq("storefront_visible", true).order("sort_order").order("id"),
    db.from("products").select(PRODUCT_COLUMNS).eq("active", true).eq("storefront_visible", true).order("id"),
    db.rpc("storefront_stock"),
  ]);
  if (cats.error) throw new Error(`Gagal memuat kategori: ${cats.error.message}`);
  if (prods.error) throw new Error(`Gagal memuat produk: ${prods.error.message}`);
  if (stock.error) throw new Error(`Gagal memuat stok: ${stock.error.message}`);
  return {
    categories: (cats.data as unknown as CategoryRow[]).map(mapCategory),
    products: applyStock((prods.data as unknown as ProductRow[]).map(mapProduct), (stock.data ?? []) as unknown as StockRow[]),
    source: "insforge",
  };
}
