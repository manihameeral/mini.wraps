import { useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Clock,
  Heart,
  Minus,
  Package,
  Pencil,
  Plus,
  ShoppingBag,
  Truck,
} from "lucide-react";
import {
  SHIPPING,
  type Category,
  type Product,
} from "../data/products";
import { useCatalog } from "../lib/catalog";
import { hereNow, readReturnTo } from "../lib/returnTo";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { useToast } from "../context/ToastContext";
import { cn, formatRs } from "../lib/cn";
import { AddToCartButton } from "../components/AddToCartButton";
import { ProductContents } from "../components/ProductContents";
import { ProductCard } from "../components/ProductCard";
import { ProductFeedback } from "../components/ProductFeedback";

const MAX_QTY = 10;
const PRODUCT_TYPES: Category[] = ["Gift Boxes", "Baskets", "Bouquets", "Custom Hampers"];
const OCCASIONS: Category[] = ["Eid", "Birthday"];

function productKinds(item: Product) {
  return [item.category, ...(item.alsoIn ?? [])];
}

function productType(item: Product) {
  return productKinds(item).find((kind) => PRODUCT_TYPES.includes(kind)) ?? item.category;
}

function sharesOccasion(item: Product, occasions: Category[]) {
  if (occasions.length === 0) return true;
  const itemOccasions = productKinds(item).filter((kind) => OCCASIONS.includes(kind));
  return occasions.some((occasion) => itemOccasions.includes(occasion));
}

function relatedProducts(product: Product, products: Product[]) {
  const type = productType(product);
  const occasions = productKinds(product).filter((kind) => OCCASIONS.includes(kind));
  const buckets = new Map<Category, Product[]>();

  for (const item of products) {
    if (item.id === product.id || !sharesOccasion(item, occasions)) continue;
    const nextType = productType(item);
    const list = buckets.get(nextType) ?? [];
    list.push(item);
    buckets.set(nextType, list);
  }

  const order = [...PRODUCT_TYPES.filter((nextType) => nextType !== type), type];
  const picked: Product[] = [];
  let added = true;
  while (picked.length < 8 && added) {
    added = false;
    for (const nextType of order) {
      const list = buckets.get(nextType);
      const next = list?.shift();
      if (!next) continue;
      picked.push(next);
      added = true;
      if (picked.length === 8) break;
    }
  }

  return picked;
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { addProduct } = useCart();
  const { has, toggle } = useWishlist();
  const { toast } = useToast();

  // quantity goes back to 1 when you open a different product
  const [qty, setQty] = useState(1);
  const [wishPulse, setWishPulse] = useState(0);
  const [wishAdded, setWishAdded] = useState(false);
  const [qtyFor, setQtyFor] = useState(id);
  if (qtyFor !== id) {
    setQtyFor(id);
    setQty(1);
  }

  const products = useCatalog();
  const product = products.find((p) => p.id === id);
  const saved = product ? has(product.id) : false;

  if (!product) {
    return <p className="py-20 text-center font-semibold text-muted">Product not found</p>;
  }

  // the category the customer opened this product from (falls back to its main category)
  const fromCategory = (location.state as { fromCategory?: string } | null)?.fromCategory;
  const shownCategory = fromCategory ?? product.category;
  const returnTo = readReturnTo(location.state);

  const goBack = () => {
    const current = window.history.state?.idx;
    if (returnTo && typeof returnTo.idx === "number" && typeof current === "number" && returnTo.idx < current) {
      navigate(returnTo.idx - current);
      return;
    }
    if (returnTo) {
      navigate(returnTo.path, { replace: true });
      return;
    }
    if (location.key !== "default") {
      navigate(-1);
      return;
    }
    navigate(`/shop?category=${encodeURIComponent(shownCategory)}`);
  };
  const related = relatedProducts(product, products);

  const handleAdd = async () => {
    await addProduct(
      {
        productId: product.id,
        name: product.name,
        price: product.price,
        imageUrl: product.imageUrl,
      },
      qty,
    );
    toast("Added to cart");
  };

  const handleWishlist = () => {
    const nowSaved = toggle(product.id);
    setWishAdded(nowSaved);
    setWishPulse((n) => n + 1);
    toast(
      nowSaved
        ? `${product.name} has been added to your wishlist.`
        : `${product.name} has been removed from your wishlist.`,
    );
  };

  const perks = [
    { icon: Truck, cls: "perk-truck", label: "Shipping", value: formatRs(SHIPPING) },
    { icon: Clock, cls: "perk-clock", label: "Delivery", value: "4-5 business days" },
    { icon: Package, cls: "perk-pack", label: "Packaging", value: "Signature gift wrapping" },
  ];
  const extras = [product.size && `Size: ${product.size}`, product.prepTime].filter(Boolean);

  const wishlistButton = (
    <button
      type="button"
      onClick={handleWishlist}
      aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
      aria-pressed={saved}
      className="group inline-flex items-center gap-2 text-sm font-medium text-ink/70 transition hover:text-accent"
    >
      <Heart
        key={wishPulse}
        size={18}
        className={cn(
          saved ? "fill-current text-accent" : "group-hover:scale-110",
          wishPulse > 0 && (wishAdded ? "wish-burst" : "wish-out"),
        )}
      />
      {saved ? "Saved to wishlist" : "Add to wishlist"}
    </button>
  );

  const roundBtn =
    "flex h-8 w-8 items-center justify-center rounded-full border border-border text-ink transition hover:border-primary hover:text-primary disabled:opacity-30 disabled:hover:border-border disabled:hover:text-ink";

  return (
    <div>
      <button
        type="button"
        onClick={goBack}
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
      >
        <ArrowLeft size={15} /> Back
      </button>

      <div className="grid gap-8 md:grid-cols-2">
        <img
          src={product.imageUrl}
          alt={product.name}
          className="aspect-[3/3.5] w-full self-start rounded-3xl object-cover"
        />
        <div>
          {product.customizable && (
            <span className="mb-3 inline-block rounded-md bg-primary/15 px-2.5 py-1 text-[11px] font-semibold text-primary">
              Customizable
            </span>
          )}

          <h1 className="mb-4 text-[26px] font-bold text-ink">{product.name}</h1>

          <p className="mb-4 text-[26px] font-bold text-primary">{formatRs(product.price)}</p>
          <p className="mb-6 text-[15px] leading-6 text-muted">{product.description}</p>

          <ProductContents product={product} />

          {/* shipping, delivery, packaging */}
          <div className="relative mb-5 grid grid-cols-3 gap-2 pt-2 text-center">
            <i className="pointer-events-none absolute top-[36px] right-[17%] left-[17%] border-t-2 border-dashed border-primary/25" />
            {perks.map((p) => (
              <div key={p.label} className="perk px-1">
                <span className="perk-circle">
                  <i className="perk-ring" />
                  <span className={p.cls}>
                    <p.icon size={22} />
                  </span>
                </span>
                <p className="perk-label mt-3 text-[11px] font-semibold tracking-wider text-muted uppercase">
                  {p.label}
                </p>
                <p className="mt-0.5 text-[13px] leading-snug font-semibold text-ink">{p.value}</p>
                <i className="perk-bar" />
              </div>
            ))}
          </div>

          {extras.length > 0 && (
            <p className="mb-2 text-center text-xs text-muted">{extras.join(" · ")}</p>
          )}

          {product.note ? (
            <p className="mb-8 text-xs leading-5 text-muted">{product.note}</p>
          ) : (
            <div className="mb-5" />
          )}

          {/* buy area */}
          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
            <AddToCartButton
              onAdd={handleAdd}
              className="flex h-12 items-center justify-center gap-2 rounded-full bg-accent px-3 text-sm font-medium tracking-wide text-white shadow-[0_8px_20px_rgba(225,90,58,0.28)] hover:brightness-110"
            >
              <ShoppingBag size={16} className="shrink-0" /> Add to cart
            </AddToCartButton>
            <Link
              to="/customize"
              state={{ returnTo: hereNow() }}
              className="flex h-12 items-center justify-center gap-2 rounded-full border border-primary/40 px-3 text-sm font-medium tracking-wide text-primary transition hover:-translate-y-0.5 hover:border-primary hover:bg-primary/5 active:translate-y-0"
            >
              <Pencil size={16} className="shrink-0" /> Customize yourself
            </Link>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-5">
            <div className="flex items-center gap-3">
              <span className="text-xs font-medium tracking-wide text-muted">Quantity</span>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={qty <= 1}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className={roundBtn}
                >
                  <Minus size={14} />
                </button>
                <span className="w-7 text-center text-sm font-semibold text-ink" aria-live="polite">
                  {qty}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={qty >= MAX_QTY}
                  onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))}
                  className={roundBtn}
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
            {wishlistButton}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-14 border-t border-border pt-10">
          <h2 className="mb-5 font-display text-2xl font-bold text-ink">You may also like</h2>
          <div className="stage-focus grid grid-cols-2 gap-3 sm:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} fromCategory={item.category} />
            ))}
          </div>
        </section>
      )}

      <ProductFeedback key={product.id} product={product} />
    </div>
  );
}