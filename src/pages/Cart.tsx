import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Gift, Minus, Plus } from "lucide-react";
import { PrintPhotos } from "../components/PrintPhotos";
import { useAuth } from "../context/AuthContext";
import { useCart, type CartItem, type CartItemCustomDetails } from "../context/CartContext";
import { FREE_SHIPPING_FROM, shippingFor } from "../data/products";
import { formatRs } from "../lib/cn";

function customSummary(details: CartItemCustomDetails) {
  return [details.wrapping, details.flowers, details.chocolates, details.ribbon, details.addons, details.printNote]
    .filter((value) => value && value !== "Not specified" && value !== "None")
    .join(" • ");
}

function CartThumb({ item }: { item: CartItem }) {
  const [broken, setBroken] = useState(false);
  const custom = Boolean(item.customDetails);

  // show the real photo when there is one; otherwise a gift icon
  if (item.imageUrl && !broken) {
    return (
      <div className="relative h-[72px] w-[72px] shrink-0">
        <img
          src={item.imageUrl}
          alt=""
          onError={() => setBroken(true)}
          className="h-[72px] w-[72px] rounded-2xl object-cover"
        />
        {custom && (
          <span className="absolute bottom-1 left-1 rounded-md bg-primary px-1.5 py-0.5 text-[8px] font-bold tracking-[0.12em] text-white uppercase">
            Custom
          </span>
        )}
      </div>
    );
  }

  if (custom) {
    return (
      <div className="flex h-[72px] w-[72px] shrink-0 flex-col items-center justify-center rounded-2xl bg-primary">
        <Gift size={22} className="text-gold" />
        <span className="mt-1 text-[8px] font-bold tracking-[0.12em] text-white uppercase">
          Custom
        </span>
      </div>
    );
  }

  return (
    <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-2xl bg-secondary text-primary">
      <Gift size={24} />
    </div>
  );
}

export default function CartPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { items, removeItem, updateQuantity, subtotal, ready } = useCart();
  const shipping = shippingFor(subtotal);
  const total = subtotal + shipping;

  const goBack = () => {
    const saved = sessionStorage.getItem("mini.wraps.lastPage");
    let target = { path: "/shop", idx: undefined as number | undefined };
    try {
      if (saved?.startsWith("/") && !saved.startsWith("//")) target = { path: saved, idx: undefined };
      else if (saved) {
        const parsed = JSON.parse(saved) as { path?: string; idx?: number };
        if (parsed.path?.startsWith("/") && !parsed.path.startsWith("//") && !parsed.path.startsWith("/cart")) {
          target = { path: parsed.path, idx: parsed.idx };
        }
      }
    } catch {
      target = { path: "/shop", idx: undefined };
    }
    const current = window.history.state?.idx;
    if (typeof target.idx === "number" && typeof current === "number" && target.idx < current) {
      navigate(target.idx - current);
      return;
    }
    navigate(target.path, { replace: true });
  };

  const back = (
    <button
      type="button"
      onClick={goBack}
      className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted"
    >
      <ArrowLeft size={16} />
      Back
    </button>
  );

  if (!ready) {
    return <div className="mx-auto max-w-5xl">{back}</div>;
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-5xl">
        {back}
        <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
        <h1 className="text-[26px] font-bold tracking-tight text-ink">Your cart</h1>
        <p className="mt-2 text-sm leading-6 text-muted">Nothing here yet. The shop is full of gifts ready to wrap.</p>
        <button
          type="button"
          onClick={() => navigate("/shop")}
          className="mt-6 rounded-xl bg-accent px-7 py-3.5 text-sm font-bold text-white"
        >
          Shop now
        </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-5xl items-start gap-12 lg:grid-cols-2 lg:gap-16">
      <div>
        {back}
        <h1 className="text-[26px] font-bold tracking-tight text-ink">Your cart</h1>
        <p className="mt-1 text-sm text-muted">
          {items.length} {items.length === 1 ? "gift" : "gifts"}
        </p>
        <ul className="mt-2">
          {items.map((item) => (
            <li key={item.id} className="flex gap-4 border-t border-border py-5">
              <CartThumb item={item} />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-semibold text-ink">{item.name}</p>
                {item.customDetails && (
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted">
                    {customSummary(item.customDetails) || "Custom gift"}
                  </p>
                )}
                {item.customDetails?.photos && item.customDetails.photos.length > 0 && (
                  <div className="mt-2">
                    <p className="mb-1.5 text-xs text-muted">
                      {item.customDetails.photos.length}{" "}
                      {item.customDetails.photos.length === 1 ? "photo" : "photos"} to print
                    </p>
                    <PrintPhotos photos={item.customDetails.photos} size="sm" />
                  </div>
                )}
                <div className="mt-3 flex items-center gap-3 text-ink">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    className="text-muted"
                    aria-label="Decrease quantity"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="min-w-4 text-center text-sm">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    className="text-muted"
                    aria-label="Increase quantity"
                  >
                    <Plus size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="ml-2 text-xs text-muted"
                  >
                    Remove
                  </button>
                </div>
              </div>
              <p className="shrink-0 text-sm text-ink">{formatRs(item.price * item.quantity)}</p>
            </li>
          ))}
        </ul>
      </div>

      <aside className="lg:sticky lg:top-24">
        <h2 className="mb-5 text-lg font-bold text-ink">Summary</h2>
        <div className="space-y-4 border-t border-border pt-5 text-sm">
          <div className="flex justify-between">
            <span className="text-muted">Subtotal</span>
            <span className="text-ink">{formatRs(subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Shipping</span>
            <span className={shipping === 0 ? "text-primary" : "text-ink"}>
              {shipping === 0 ? "Free" : formatRs(shipping)}
            </span>
          </div>
        </div>
        {shipping > 0 && (
          <p className="mt-3 text-xs leading-5 text-muted">
            Add {formatRs(FREE_SHIPPING_FROM - subtotal)} more for free shipping.
          </p>
        )}
        <div className="mt-5 flex items-baseline justify-between border-t border-border pt-5">
          <span className="text-lg font-bold text-ink">Total</span>
          <span className="text-lg font-bold text-ink">{formatRs(total)}</span>
        </div>
        <button
          type="button"
          onClick={() =>
            user ? navigate("/checkout") : navigate("/login", { state: { from: "/checkout" } })
          }
          className="mt-6 w-full rounded-xl bg-accent py-3.5 text-[15px] font-bold text-white"
        >
          Checkout
        </button>
      </aside>
    </div>
  );
}
