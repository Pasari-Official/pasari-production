import { NextResponse } from "next/server";
import { allowsDemoMode, isInsforgeAdminConfigured, isInsforgeConfigured } from "@/lib/insforge/config";
import { getAdminClient, getPublicClient } from "@/lib/insforge/server";
import { rateLimited } from "@/lib/orders";
import mockReviews from "@/src/mocks/reviews.json";

export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

type ReviewRow = {
  id: number;
  product_id: number;
  author_name: string;
  rating: number;
  comment: string;
  verified: boolean;
  created_at: string;
};

const mapRow = (r: ReviewRow) => ({
  id: r.id,
  productId: r.product_id,
  authorName: r.author_name,
  rating: r.rating,
  comment: r.comment,
  verified: r.verified,
  createdAt: r.created_at,
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const productId = Number(searchParams.get("productId"));
  if (!Number.isInteger(productId) || productId <= 0) {
    return json({ error: "productId tidak valid." }, 400);
  }

  if (!isInsforgeConfigured()) {
    if (!allowsDemoMode()) return json({ error: "Layanan ulasan belum tersedia." }, 503);
    const filtered = mockReviews.filter((r) => r.productId === productId);
    return json({ demo: true, reviews: filtered });
  }

  const { data, error } = await getPublicClient()
    .database.from("product_reviews")
    .select("id, product_id, author_name, rating, comment, verified, created_at")
    .eq("product_id", productId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error("[reviews] GET failed", { code: error.code, message: error.message });
    return json({ error: "Gagal memuat ulasan produk." }, 500);
  }

  return json({ demo: false, reviews: (data as ReviewRow[]).map(mapRow) });
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(`review:${ip}`, 10, 10 * 60_000)) {
    return json({ error: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi." }, 429);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Format permintaan tidak valid." }, 400);
  }

  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const productId = Number(b.productId);
  const authorName = typeof b.authorName === "string" ? b.authorName.trim() : "";
  const rating = Number(b.rating);
  const comment = typeof b.comment === "string" ? b.comment.trim() : "";

  if (!Number.isInteger(productId) || productId <= 0) {
    return json({ error: "Produk tidak valid." }, 422);
  }
  if (authorName.length < 2 || authorName.length > 60) {
    return json({ error: "Nama harus 2–60 karakter." }, 422);
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return json({ error: "Pilih rating 1 sampai 5 bintang." }, 422);
  }
  if (comment.length < 5 || comment.length > 600) {
    return json({ error: "Ulasan minimal 5 karakter (maks 600)." }, 422);
  }

  if (!isInsforgeAdminConfigured()) {
    if (!allowsDemoMode()) return json({ error: "Layanan ulasan belum tersedia." }, 503);
    return json(
      {
        demo: true,
        review: {
          id: Date.now(),
          productId,
          authorName,
          rating,
          comment,
          verified: false,
          createdAt: new Date().toISOString(),
        },
      },
      201,
    );
  }

  const { data, error } = await getAdminClient().database.rpc("create_product_review", {
    p_product_id: productId,
    p_author_name: authorName,
    p_rating: rating,
    p_comment: comment,
  });

  if (error) {
    if (error.code === "P0002" || error.code === "22023") {
      return json({ error: error.message }, 422);
    }
    console.error("[reviews] create_product_review failed", { code: error.code, message: error.message });
    return json({ error: "Ulasan belum dapat disimpan. Silakan coba lagi." }, 500);
  }

  return json({ demo: false, review: mapRow(data as ReviewRow) }, 201);
}
