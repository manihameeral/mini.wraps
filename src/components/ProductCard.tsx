import { Link } from "react-router-dom";
import type { Product } from "../data/products";
import { formatRs } from "../lib/cn";
import { WishlistButton } from "./WishlistButton";

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      to={`/product/${product.id}`}
      className="group overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_2px_12px_rgba(45,27,74,0.05)] transition hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(123,53,168,0.12)]"
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={product.imageUrl}
          alt={product.name}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <WishlistButton
          productId={product.id}
          productName={product.name}
          className="absolute top-2.5 left-2.5 z-10"
        />
        {product.tags?.includes("bestseller") && (
          <span className="absolute top-2.5 right-2.5 rounded-md bg-gold px-2 py-0.5 text-[9px] font-bold tracking-wide text-ink uppercase">
            Bestseller
          </span>
        )}
      </div>
      <div className="p-3">
        <p className="mb-1 text-[10px] font-medium tracking-[0.08em] text-gold uppercase">
          {product.category}
        </p>
        <h3 className="mb-1.5 line-clamp-2 text-sm font-semibold text-ink">{product.name}</h3>
        <p className="text-[15px] font-bold text-primary">{formatRs(product.price)}</p>
      </div>
    </Link>
  );
}
