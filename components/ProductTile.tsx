"use client";

import Link from "next/link";
import Image from "next/image";
import { Leaf, Minus, Plus, Truck } from "lucide-react";
import { Product, formatRupiah } from "@/lib/data";
import { useShop } from "@/components/ShopProvider";
import { isSoldOut, maxQty as getMaxQty, stockNote } from "@/lib/stock";

/** Product card modeled after zeromrkt.com: floating quick-add/stepper, program strip, price-first copy, and fulfillment info. */
export function ProductTile({ product }: { product: Product }) {
  const { items, add, change } = useShop();
  const inCart = items.find((i) => i.product.id === product.id);
  const soldOut = isSoldOut(product);
  const maxQty = getMaxQty(product);
  const note = stockNote(product);
  const discountPct =
    product.oldPrice && product.oldPrice > product.price
      ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
      : 0;

  return (
    <article className="product-tile product-card-zero">
      <div className="product-card-visual">
        <Link href={`/produk/${product.slug}`} className={`product-art ${product.tone}`}>
          {(product.badge || discountPct > 0) && (
            <span className={`product-badge ${discountPct > 0 ? "is-promo" : ""}`}>
              {discountPct > 0 ? `Hemat ${discountPct}%` : product.badge}
            </span>
          )}
          <Image
            src={product.image}
            alt={product.name}
            width={800}
            height={800}
            quality={78}
            sizes="(max-width: 640px) 48vw, (max-width: 900px) 31vw, 22vw"
          />
        </Link>

        <div className="product-card-quick-action">
          {soldOut ? (
            <span className="product-quick-soldout">Habis</span>
          ) : inCart ? (
            <div className="product-quick-stepper" aria-label={`Jumlah ${product.name} di keranjang`}>
              <button
                type="button"
                aria-label={`Kurangi ${product.name}`}
                onClick={() => change(product.id, inCart.qty - 1)}
              >
                <Minus size={14} />
              </button>
              <span>{inCart.qty}</span>
              <button
                type="button"
                aria-label={`Tambah ${product.name}`}
                disabled={inCart.qty >= maxQty}
                onClick={() => change(product.id, inCart.qty + 1)}
              >
                <Plus size={14} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="product-quick-add"
              onClick={() => add(product)}
              aria-label={`Tambah ${product.name} ke keranjang`}
            >
              <Plus size={18} />
            </button>
          )}
        </div>

        <div className="product-program-strip">
          <span className="product-program-label">
            <Leaf size={12} />
            <span>{product.category}</span>
          </span>
          <span className="product-program-tag">Segar</span>
        </div>
      </div>

      <div className="product-info">
        <div className="product-price-block">
          <b className="product-price-main">{formatRupiah(product.price)}</b>
          {product.oldPrice && (
            <div className="product-price-compare">
              <del>{formatRupiah(product.oldPrice)}</del>
              {discountPct > 0 && <span>-{discountPct}%</span>}
            </div>
          )}
        </div>

        <Link href={`/produk/${product.slug}`} className="product-name">
          {product.name}
        </Link>

        <div className="product-card-meta">
          <span>{product.unit}</span>
          {note && <span className={`stock-note ${soldOut ? "stock-out" : ""}`}>{note}</span>}
        </div>

        <div className="product-card-fulfillment">
          <Truck size={13} />
          <span>Same-day &amp; terjadwal</span>
          <Link href={`/produk/${product.slug}`} className="product-card-detail-link">
            Pilih
          </Link>
        </div>
      </div>
    </article>
  );
}
