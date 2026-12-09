import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/catalog";
import ProductClientPage from "./ProductClientPage";

export const dynamicParams = true; // products added in InsForge become available without a redeploy
export const revalidate = 300;

export async function generateStaticParams() {
  const { products } = await getCatalog();
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { products } = await getCatalog();
  const product = products.find((item) => item.slug === slug);
  if (!product) return { title: "Produk tidak ditemukan", robots: { index: false, follow: false } };
  return {
    title: product.name,
    description: product.description,
    alternates: { canonical: `/produk/${product.slug}` },
    openGraph: { title: `${product.name} | PASARI`, description: product.description, images: [{ url: product.image, alt: product.name }] },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { products } = await getCatalog();
  if (!products.some((product) => product.slug === slug)) notFound();
  return <ProductClientPage slug={slug} />;
}
