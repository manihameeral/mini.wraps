import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import type { Category, Product } from "../data/products";
import { formatRs } from "../lib/cn";
import { useWishlist } from "../context/WishlistContext";
import { useToast } from "../context/ToastContext";
import { ProductRating } from "./Stars";

function HeartButton({ product }: { product: Product }) {
  const { has, toggle } = useWishlist();
  const { toast } = useToast();
  const saved = has(product.id);

  const handleClick = (e: React.MouseEvent) => {
    // the button sits inside a link, so stop the card from opening
    e.preventDefault();
    e.stopPropagation();
    const nowSaved = toggle(product.id);
    toast(
      nowSaved
        ? `${product.name} has been added to your wishlist.`
        : `${product.name} has been removed from your wishlist.`,
    );
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
      aria-pressed={saved}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-accent transition hover:scale-110 hover:bg-accent/10"
    >
      <Heart size={20} className={saved ? "fill-current" : ""} />
    </button>
  );
}

export function ProductCard({
  product,
  editorial = false,
  fromCategory,
}: {
  product: Product;
  editorial?: boolean;
  fromCategory?: Category;
}) {
  if (editorial) {
    return (
      <Link
        to={`/product/${product.id}`}
        state={{ fromCategory }}
        className="group relative flex h-full flex-col rounded-[22px] border border-border bg-surface p-3 transition duration-300 hover:-translate-y-1 hover:shadow-lg"
      >
        <div className="relative mb-3 aspect-square shrink-0 overflow-hidden rounded-2xl bg-secondary">
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col px-1 pr-11 pb-1">
          <h3 className="line-clamp-2 font-display text-base font-semibold text-ink">
            {product.name}
          </h3>
          <ProductRating productId={product.id} size={13} className="mt-1" />
          <p className="mt-auto pt-1 text-sm font-bold text-ink">{formatRs(product.price)}</p>
        </div>
        <div className="absolute right-2.5 bottom-2">
          <HeartButton product={product} />
        </div>
      </Link>
    );
  }

  return (
    <Link
      to={`/product/${product.id}`}
      state={{ fromCategory }}
      className="group relative flex h-full flex-col overflow-hidden rounded-[22px] border border-border bg-surface transition duration-300 hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="relative aspect-[4/3] shrink-0 overflow-hidden">
        <img
          src={product.imageUrl}
          alt={product.name}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-3 pr-12">
        <p className="mb-1 truncate text-[10px] font-medium tracking-[0.08em] text-muted uppercase">
          {[product.category, ...(product.alsoIn ?? [])].join(" · ")}
        </p>
        <h3 className="mb-1 line-clamp-2 font-display text-base font-semibold text-ink">
          {product.name}
        </h3>
        <ProductRating productId={product.id} size={13} className="mb-1" />
        <p className="mt-auto pt-1 text-sm font-bold text-ink">{formatRs(product.price)}</p>
      </div>
      <div className="absolute right-2 bottom-1.5">
        <HeartButton product={product} />
      </div>
    </Link>
  );
}