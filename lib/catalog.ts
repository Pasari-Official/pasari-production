import { categories as staticCategories, products as staticProducts, type Category, type Product } from "@/lib/data";
import { allowsDemoMode, isDbConfigured } from "@/lib/db/config";
import { query } from "@/lib/db/pool";
import { applyStock, mapCategory, mapProduct, type CategoryRow, type ProductRow, type StockRow } from "@/lib/catalog-mappers";

export type Catalog = { categories: Category[]; products: Product[]; source: "postgres" | "static" };

/**
 * Storefront catalog. Source of truth is Postgres.
 * - Database configured -> read from Postgres; any error THROWS so ISR keeps serving the last good page
 *   and a build fails loudly instead of silently shipping stale/mock data.
 * - Not configured      -> static data from lib/data.ts, in development/test only.
 */
export async function getCatalog(): Promise<Catalog> {
  if (!isDbConfigured()) {
    if (!allowsDemoMode()) throw new Error("DATABASE_URL belum dikonfigurasi di production");
    return { categories: staticCategories, products: staticProducts, source: "static" };
  }
  const [cats, prods, stock] = await Promise.all([
    query<CategoryRow>(
      "SELECT id, slug, name, icon, description FROM public.categories WHERE storefront_visible = true ORDER BY sort_order, id"
    ),
    query<ProductRow>(
      `SELECT p.id, p.slug, p.name, p.unit, p.price, p.old_price, p.badge, p.emoji, p.tone,
              p.image_url, p.description, p.rating, p.sold_label,
              json_build_object('name', c.name, 'slug', c.slug) AS categories
       FROM public.products p
       INNER JOIN public.categories c ON c.id = p.category_id
       WHERE p.active = true AND p.storefront_visible = true
       ORDER BY p.id`
    ),
    query<StockRow>("SELECT * FROM public.storefront_stock()"),
  ]);
  return {
    categories: cats.rows.map(mapCategory),
    products: applyStock(prods.rows.map(mapProduct), stock.rows),
    source: "postgres",
  };
}
