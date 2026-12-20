import mockReviews from "@/src/mocks/reviews.json";

export const USE_MOCK = false;

export interface ProductReview {
  id: number;
  productId: number;
  authorName: string;
  rating: number;
  comment: string;
  verified: boolean;
  createdAt: string;
}

export interface CreateReviewInput {
  productId: number;
  authorName: string;
  rating: number;
  comment: string;
}

/** Fetch product reviews from InsForge API or mock fallback. */
export async function fetchProductReviews(productId: number): Promise<ProductReview[]> {
  if (USE_MOCK) {
    return (mockReviews as ProductReview[]).filter((r) => r.productId === productId);
  }
  const res = await fetch(`/api/reviews?productId=${encodeURIComponent(productId)}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Gagal memuat ulasan.");
  const data = (await res.json()) as { reviews?: ProductReview[] };
  return data.reviews ?? [];
}

/** Submit a new product review to InsForge API or mock fallback. */
export async function submitProductReview(
  input: CreateReviewInput,
): Promise<{ review: ProductReview; demo: boolean }> {
  if (USE_MOCK) {
    return {
      demo: true,
      review: {
        id: Date.now(),
        productId: input.productId,
        authorName: input.authorName.trim(),
        rating: input.rating,
        comment: input.comment.trim(),
        verified: false,
        createdAt: new Date().toISOString(),
      },
    };
  }
  const res = await fetch("/api/reviews", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = (await res.json().catch(() => null)) as
    | { review?: ProductReview; demo?: boolean; error?: string }
    | null;
  if (!res.ok || !data?.review) {
    throw new Error(data?.error || "Ulasan belum dapat disimpan.");
  }
  return { review: data.review, demo: Boolean(data.demo) };
}
