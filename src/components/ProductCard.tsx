import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Heart, ShoppingBag } from "lucide-react";
import type { Category, Product } from "../data/products";
import { cn, formatRs } from "../lib/cn";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { useToast } from "../context/ToastContext";

function HeartButton({ product }: { product: Product }) {
  const { has, toggle } = useWishlist();
  const { toast } = useToast();
  const saved = has(product.id);
  const [pulse, setPulse] = useState(0);
  const [added, setAdded] = useState(false);

  const handleClick = (e: React.MouseEvent) => {
    // the button sits inside a link, so stop the card from opening
    e.preventDefault();
    e.stopPropagation();
    const nowSaved = toggle(product.id);
    setAdded(nowSaved);
    setPulse((n) => n + 1);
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
      <Heart
        key={pulse}
        size={20}
        className={cn(saved && "fill-current", pulse > 0 && (added ? "wish-burst" : "wish-out"))}
      />
    </button>
  );
}

function CartButton({ product }: { product: Product }) {
  const { addProduct } = useCart();
  const { toast } = useToast();
  const [added, setAdded] = useState(false);
  const [squash, setSquash] = useState(false);

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSquash(true);
    await addProduct({
      productId: product.id,
      name: product.name,
      price: product.price,
      imageUrl: product.imageUrl,
    });
    toast("Added to cart");
    setAdded(true);
    window.setTimeout(() => setSquash(false), 560);
    window.setTimeout(() => setAdded(false), 1400);
  };

  return (
    <button
      type="button"
      onClick={(e) => void handleClick(e)}
      aria-label={added ? "Added to cart" : "Add to cart"}
      className={cn(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-accent shadow-sm",
        squash && "cart-squash",
      )}
    >
      {added ? <Check size={16} /> : <ShoppingBag size={16} />}
    </button>
  );
}

function ProductPhoto({ product, square }: { product: Product; square?: boolean }) {
  const category = [product.category, ...(product.alsoIn ?? [])].join(" · ");

  return (
    <div className={square ? "relative aspect-square shrink-0 overflow-hidden bg-secondary" : "relative aspect-[4/3] shrink-0 overflow-hidden bg-secondary"}>
      <img
        src={product.imageUrl}
        alt={product.name}
        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
      />
      <div className="card-reveal absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-[#241433]/80 to-transparent px-3 pt-8 pb-2.5">
        <div className="min-w-0">
          <p className="truncate text-[10px] font-medium tracking-[0.08em] text-white/80 uppercase">
            {category}
          </p>
          <p className="text-sm font-bold text-white">{formatRs(product.price)}</p>
        </div>
        <CartButton product={product} />
      </div>
    </div>
  );
}

const HOLD_MS = 1500;

function holdOnThisScreen() {
  return window.matchMedia("(max-width: 1023px), (pointer: coarse)").matches;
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
  const cardRef = useRef<HTMLAnchorElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const suppressClick = useRef(false);
  const holding = useRef(false);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      if (!holding.current) return;
      if (cardRef.current?.contains(event.target as Node)) return;
      releaseHold();
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  function releaseHold() {
    const card = cardRef.current;
    card?.classList.remove("is-held");
    card?.parentElement?.classList.remove("is-held");
    card?.closest(".stage-focus")?.classList.remove("is-staging");
    holding.current = false;
  }

  function stageHold() {
    const card = cardRef.current;
    if (!card) return;
    document.querySelectorAll(".is-held").forEach((el) => el.classList.remove("is-held"));
    document.querySelectorAll(".stage-focus.is-staging").forEach((el) => el.classList.remove("is-staging"));
    card.classList.add("is-held");
    if (card.parentElement?.classList.contains("stage-card")) card.parentElement.classList.add("is-held");
    card.closest(".stage-focus")?.classList.add("is-staging");
    holding.current = true;
    suppressClick.current = true;
  }

  function onPointerDown(event: React.PointerEvent) {
    if (!holdOnThisScreen()) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const startX = event.clientX;
    const startY = event.clientY;
    const stop = () => {
      window.clearTimeout(timer.current);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
    const move = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 12) stop();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    timer.current = window.setTimeout(() => {
      stop();
      stageHold();
    }, HOLD_MS);
  }

  return (
    <Link
      ref={cardRef}
      to={`/product/${product.id}`}
      state={{ fromCategory }}
      onPointerDown={onPointerDown}
      onClick={(event) => {
        if (!suppressClick.current) return;
        event.preventDefault();
        suppressClick.current = false;
      }}
      onContextMenu={(event) => {
        if (holdOnThisScreen()) event.preventDefault();
      }}
      className={
        editorial
          ? "stage-card group flex h-full flex-col rounded-[22px] border border-border bg-surface p-3"
          : "stage-card group flex h-full flex-col overflow-hidden rounded-[22px] border border-border bg-surface"
      }
    >
      <div className={editorial ? "mb-3 overflow-hidden rounded-2xl" : ""}>
        <ProductPhoto product={product} square={editorial} />
      </div>
      <div className={editorial ? "flex min-w-0 flex-1 flex-col px-1 pr-11 pb-1" : "flex min-w-0 flex-1 flex-col p-3 pr-12"}>
        <h3 className={editorial ? "line-clamp-2 font-display text-base font-semibold text-ink" : "line-clamp-2 font-display text-sm font-semibold text-ink sm:text-base"}>
          {product.name}
        </h3>
      </div>
      <div className={editorial ? "absolute right-2.5 bottom-2" : "absolute right-2 bottom-1.5"}>
        <HeartButton product={product} />
      </div>
    </Link>
  );
}
