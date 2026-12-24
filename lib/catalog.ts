import { categories as staticCategories, products as staticProducts, type Category, type Product } from "@/lib/data";
import { allowsDemoMode, isInsforgeConfigured } from "@/lib/insforge/config";
import { getPublicClient } from "@/lib/insforge/server";
import { PRODUCT_COLUMNS, applyStock, mapCategory, mapProduct, type CategoryRow, type ProductRow, type StockRow } from "@/lib/catalog-mappers";

export type Catalog = { categories: Category[]; products: Product[]; source: "insforge" | "static" };

const CATALOG_TIMEOUT_MS = 6000;
let lastGoodCatalog: Catalog | null = null;

function summarizeError(message: string): string {
  return message.includes("<html") ? "Gateway Time-out (504)" : message;
}

async function fetchFromInsforge(): Promise<Catalog> {
  const db = getPublicClient().database;
  const queryPromise = Promise.all([
    db.from("categories").select("id, slug, name, icon, description").eq("storefront_visible", true).order("sort_order").order("id"),
    db.from("products").select(PRODUCT_COLUMNS).eq("active", true).eq("storefront_visible", true).order("id"),
    db.rpc("storefront_stock"),
  ]);
  const timeoutPromise = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error("Koneksi ke InsForge timeout")), CATALOG_TIMEOUT_MS),
  );
  const [cats, prods, stock] = await Promise.race([queryPromise, timeoutPromise]);
  if (cats.error) throw new Error(`Gagal memuat kategori: ${summarizeError(cats.error.message)}`);
  if (prods.error) throw new Error(`Gagal memuat produk: ${summarizeError(prods.error.message)}`);
  if (stock.error) throw new Error(`Gagal memuat stok: ${summarizeError(stock.error.message)}`);
  const catalog: Catalog = {
    categories: (cats.data as unknown as CategoryRow[]).map(mapCategory),
    products: applyStock((prods.data as unknown as ProductRow[]).map(mapProduct), (stock.data ?? []) as unknown as StockRow[]),
    source: "insforge",
  };
  lastGoodCatalog = catalog;
  return catalog;
}

/**
 * Storefront catalog. Source of truth is InsForge (RLS exposes only active + storefront_visible rows to anon).
 * - Backend configured  -> read from the database; on transient gateway failure/timeout, serve the last
 *   good catalog or fall back to static catalog in development/demo mode instead of crashing with 500.
 * - Not configured      -> static data from lib/data.ts, in development/test only.
 */
export async function getCatalog(): Promise<Catalog> {
  if (!isInsforgeConfigured()) {
    if (!allowsDemoMode()) throw new Error("InsForge belum dikonfigurasi di production");
    return { categories: staticCategories, products: staticProducts, source: "static" };
  }
  try {
    return await fetchFromInsforge();
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    if (lastGoodCatalog) {
      console.warn("[catalog] InsForge unavailable, serving cached catalog:", reason);
      return lastGoodCatalog;
    }
    if (allowsDemoMode()) {
      console.warn("[catalog] InsForge unavailable in dev/demo mode, falling back to static catalog:", reason);
      return { categories: staticCategories, products: staticProducts, source: "static" };
    }
    throw err;
  }
}
