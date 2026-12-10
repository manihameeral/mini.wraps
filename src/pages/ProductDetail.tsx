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
import { PRODUCTS, SHIPPING } from "../data/products";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { useToast } from "../context/ToastContext";
import { formatRs } from "../lib/cn";
import { ProductRating } from "../components/Stars";
import { RateProduct } from "../components/RateProduct";
import { ProductContents } from "../components/ProductContents";

const MAX_QTY = 10;

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { addProduct } = useCart();
  const { has, toggle } = useWishlist();
  const { toast } = useToast();
  const [, setTick] = useState(0); // refreshes the stars under the title after a rating

  // quantity goes back to 1 when you open a different product
  const [qty, setQty] = useState(1);
  const [qtyFor, setQtyFor] = useState(id);
  if (qtyFor !== id) {
    setQtyFor(id);
    setQty(1);
  }

  const product = PRODUCTS.find((p) => p.id === id);
  const saved = product ? has(product.id) : false;

  if (!product) {
    return <p className="py-20 text-center font-semibold text-muted">Product not found</p>;
  }

  // the category the customer opened this product from (falls back to its main category)
  const fromCategory = (location.state as { fromCategory?: string } | null)?.fromCategory;
  const shownCategory = fromCategory ?? product.category;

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
    toast(
      qty > 1
        ? `${qty} × ${product.name} added to your cart.`
        : `${product.name} has been added to your cart.`,
    );
  };

  const handleWishlist = () => {
    const nowSaved = toggle(product.id);
    toast(
      nowSaved
        ? `${product.name} has been added to your wishlist.`
        : `${product.name} has been removed from your wishlist.`,
    );
  };

  const perks = [
    { icon: Truck, cls: "perk-truck", label: "Shipping", value: `${formatRs(SHIPPING)} flat rate` },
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
        size={18}
        className={`transition ${saved ? "fill-current text-accent" : "group-hover:scale-110"}`}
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
        onClick={() =>
          location.key !== "default"
            ? navigate(-1)
            : navigate(`/shop?category=${encodeURIComponent(shownCategory)}`)
        }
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
          <div className="mb-3 flex flex-wrap gap-2">
            {[product.category, ...(product.alsoIn ?? [])].map((c) => (
              <span
                key={c}
                className="rounded-md bg-gold/20 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-gold"
              >
                {c}
              </span>
            ))}
            {product.customizable && (
              <span className="rounded-md bg-primary/15 px-2.5 py-1 text-[11px] font-semibold text-primary">
                Customizable
              </span>
            )}
          </div>

          <h1 className="mb-2 text-[26px] font-bold text-ink">{product.name}</h1>
          <ProductRating
            productId={product.id}
            size={18}
            emptyText="No ratings yet"
            className="mb-1.5"
          />
          <div className="mb-4">
            <RateProduct
              key={product.id}
              productId={product.id}
              onChange={() => setTick((t) => t + 1)}
            />
          </div>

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
          {product.customizable ? (
            <>
              <Link
                to="/customize"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-medium tracking-wide text-white shadow-[0_10px_24px_rgba(126,63,168,0.25)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_28px_rgba(126,63,168,0.32)]"
              >
                <Pencil size={16} /> Customize this gift
              </Link>
              <div className="mt-5 flex justify-center">{wishlistButton}</div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleAdd}
                  className="flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-3 text-sm font-medium tracking-wide text-white shadow-[0_10px_24px_rgba(126,63,168,0.25)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_28px_rgba(126,63,168,0.32)] active:translate-y-0"
                >
                  <ShoppingBag size={16} className="shrink-0" /> Add to Cart
                </button>
                <Link
                  to="/customize"
                  className="flex h-12 items-center justify-center gap-2 rounded-full border border-primary/40 px-3 text-sm font-medium tracking-wide text-primary transition hover:-translate-y-0.5 hover:border-primary hover:bg-primary/5 active:translate-y-0"
                >
                  <Pencil size={16} className="shrink-0" /> Customize yourself
                </Link>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-border/70 pt-5">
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
            </>
          )}
        </div>
      </div>
    </div>
  );
}