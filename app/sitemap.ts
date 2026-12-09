import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { categories, products } = await getCatalog();
  const base = process.env.NEXT_PUBLIC_SITE_URL;
  if (!base) return [];
  const origin = base.replace(/\/$/, "");
  const now = new Date();
  return [
    { url: origin, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${origin}/belanja`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    ...categories.filter((category) => products.some((product) => product.category === category.name)).map((category) => ({ url: `${origin}/kategori/${category.slug}`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...products.map((product) => ({ url: `${origin}/produk/${product.slug}`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 })),
    { url: `${origin}/bantuan`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
  ];
}
