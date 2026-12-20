"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, Star } from "lucide-react";
import {
  fetchProductReviews,
  submitProductReview,
  type ProductReview,
} from "@/services/reviews";

interface ProductReviewsProps {
  productId: number;
  productName: string;
}

function formatReviewDate(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="pdp-stars" aria-label={`Rating ${value} dari 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          fill={n <= Math.round(value) ? "#f59e0b" : "none"}
          stroke={n <= Math.round(value) ? "#f59e0b" : "#cbd5c9"}
        />
      ))}
    </span>
  );
}

/** Product reviews section with rating summary, interactive form, and InsForge persistence. */
export function ProductReviews({ productId, productName }: ProductReviewsProps) {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [authorName, setAuthorName] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetchProductReviews(productId)
      .then((list) => {
        if (!cancelled) setReviews(list);
      })
      .catch(() => {
        if (!cancelled) setReviews([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [productId]);

  const total = reviews.length;
  const average =
    total > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / total).toFixed(1)
      : "—";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    const name = authorName.trim();
    const text = comment.trim();
    if (name.length < 2) {
      setError("Masukkan nama minimal 2 karakter.");
      return;
    }
    if (text.length < 5) {
      setError("Tulis ulasan minimal 5 karakter.");
      return;
    }
    setSubmitting(true);
    try {
      const { review } = await submitProductReview({
        productId,
        authorName: name,
        rating,
        comment: text,
      });
      setReviews((prev) => [review, ...prev]);
      setAuthorName("");
      setRating(5);
      setComment("");
      setFormOpen(false);
      setSuccessMsg("Terima kasih! Ulasan kamu sudah ditambahkan.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ulasan belum dapat dikirim.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="pdp-reviews" aria-labelledby="pdp-reviews-heading">
      <div className="pdp-reviews-head">
        <div className="pdp-reviews-title-wrap">
          <h2 id="pdp-reviews-heading">Ulasan produk</h2>
          <div className="pdp-reviews-score-inline">
            <strong>{average}</strong>
            <Stars value={total > 0 ? Number(average) : 0} size={16} />
            <span>
              {total > 0
                ? `${total} ulasan pembelian`
                : `Belum ada ulasan untuk ${productName}`}
            </span>
          </div>
        </div>
        <button
          type="button"
          className="btn-secondary pdp-write-review-btn"
          onClick={() => {
            setFormOpen((v) => !v);
            setError("");
            setSuccessMsg("");
          }}
        >
          <span>{formOpen ? "Tutup" : "Beri ulasan"}</span>
        </button>
      </div>

      {successMsg && (
        <div className="pdp-review-alert is-success" role="status">
          <CheckCircle2 size={16} />
          <span>{successMsg}</span>
        </div>
      )}

      {formOpen && (
        <form className="pdp-review-form" onSubmit={handleSubmit} noValidate>
          <div className="pdp-review-form-row">
            <label>
              Nama kamu <b>*</b>
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Contoh: Rina Kartika"
                maxLength={60}
                required
              />
            </label>
            <div className="pdp-rating-picker">
              <span>Rating produk</span>
              <div className="pdp-rating-stars" role="radiogroup" aria-label="Pilih rating">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={rating === n}
                    aria-label={`${n} bintang`}
                    onClick={() => setRating(n)}
                  >
                    <Star
                      size={22}
                      fill={n <= rating ? "#f59e0b" : "none"}
                      stroke={n <= rating ? "#f59e0b" : "#9aa69a"}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label>
            Ceritakan pengalaman belanjamu <b>*</b>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Bagaimana kesegaran, kemasan, atau pengirimannya?"
              maxLength={600}
              required
            />
          </label>

          {error && (
            <p className="pdp-review-error" role="alert">
              {error}
            </p>
          )}

          <div className="pdp-review-form-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setFormOpen(false)}
            >
              Batal
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Mengirim..." : "Kirim ulasan"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="pdp-reviews-empty">Memuat ulasan…</div>
      ) : total === 0 ? (
        <div className="pdp-reviews-empty">
          Jadilah yang pertama mengulas produk ini setelah mencoba kesegarannya.
        </div>
      ) : (
        <div className="pdp-reviews-list">
          {reviews.map((r) => (
            <article key={r.id} className="pdp-review-row">
              <div className="pdp-review-row-head">
                <b className="pdp-review-name">{r.authorName}</b>
                <time className="pdp-review-date">{formatReviewDate(r.createdAt)}</time>
              </div>
              <div className="pdp-review-meta">
                <Stars value={r.rating} size={14} />
                <span>{r.verified ? "Pembelian terverifikasi" : "Ulasan pelanggan"}</span>
              </div>
              <p className="pdp-review-comment">{r.comment}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
