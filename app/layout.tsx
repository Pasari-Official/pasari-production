import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ShopProvider } from "@/components/ShopProvider";
import { getCatalog } from "@/lib/catalog";

// Catalog changes in InsForge appear within 5 minutes without a redeploy.
export const revalidate = 300;

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  title: {
    default: "PASARI — Segar. Dekat. Untuk Semua.",
    template: "%s | PASARI",
  },
  description:
    "Belanja sayur, buah, protein, dan kebutuhan dapur harian dengan lebih mudah bersama PASARI.",
  applicationName: "PASARI",
  keywords: ["grocery", "belanja kebutuhan harian", "sayur segar", "buah", "sembako", "PASARI"],
  category: "shopping",
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "PASARI",
    title: "PASARI — Segar. Dekat. Untuk Semua.",
    description: "Belanja kebutuhan pangan dan harian dengan lebih mudah bersama PASARI.",
    images: [{ url: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=1200&q=80", width: 1200, height: 800, alt: "Pilihan sayur dan buah segar PASARI" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "PASARI — Segar. Dekat. Untuk Semua.",
    description: "Belanja kebutuhan pangan dan harian dengan lebih mudah bersama PASARI.",
    images: ["https://images.unsplash.com/photo-1542838132-92c53300491e?w=1200&q=80"],
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true } },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#14532D",
  colorScheme: "light",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const catalog = await getCatalog();
  return (
    <html lang="id">
      <body>
        <a className="skip-link" href="#main-content">Lewati ke konten utama</a>
        <ShopProvider catalog={catalog}>{children}</ShopProvider>
      </body>
    </html>
  );
}
