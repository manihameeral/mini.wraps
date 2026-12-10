import { useNavigate } from "react-router-dom";
import { Gift, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { PrintPhotos } from "../components/PrintPhotos";
import { useAuth } from "../context/AuthContext";
import { useCart, type CartItem, type CartItemCustomDetails } from "../context/CartContext";
import { SHIPPING } from "../data/products";
import { hasReward, rewardDiscount } from "../lib/rewards";
import { formatRs } from "../lib/cn";

function customSummary(details: CartItemCustomDetails) {
  return [details.wrapping, details.flowers, details.chocolates, details.ribbon, details.addons]
    .filter((value) => value && value !== "Not specified" && value !== "None")
    .join(" • ");
}

function CartThumb({ item }: { item: CartItem }) {
  if (item.customDetails) {
    return (
      <div className="relative flex h-20 w-20 shrink-0 flex-col items-center justify-center overflow-hidden rounded-[10px] bg-primary">
        <Gift size={22} className="text-gold" />
        <span className="mt-1 text-[8px] font-bold tracking-[0.12em] text-white uppercase">
          Custom
        </span>
      </div>
    );
  }

  return (
    <img src={item.imageUrl} alt="" className="h-20 w-20 shrink-0 rounded-[10px] object-cover" />
  );
}

export default function CartPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { items, removeItem, updateQuantity, subtotal } = useCart();
  const unlocked = Boolean(user?.email && hasReward(user.email));
  const discount = rewardDiscount(subtotal, unlocked);
  const total = subtotal - discount + SHIPPING;

  if (items.length === 0) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <ShoppingCart size={52} className="text-muted" />
        <h1 className="mt-4 text-lg font-semibold text-ink">Your cart is empty</h1>
        <p className="mt-1.5 text-sm text-muted">Explore our collection to find the perfect gift</p>
        <button
          type="button"
          onClick={() => navigate("/shop")}
          className="mt-6 rounded-xl bg-primary px-7 py-3.5 text-sm font-bold text-white"
        >
          Shop Now
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div>
        <h1 className="mb-1 text-[26px] font-bold text-ink">Your Cart</h1>
        <p className="mb-5 text-sm text-muted">
          {items.length} {items.length === 1 ? "item" : "items"}
        </p>
        {items.map((item) => (
          <div
            key={item.id}
            className="mb-3 flex gap-3 rounded-2xl border border-border bg-surface p-3"
          >
            <CartThumb item={item} />
            <div className="min-w-0 flex-1">
              <p className="mb-0.5 line-clamp-2 text-sm font-semibold text-ink">{item.name}</p>
              {item.customDetails && (
                <>
                  <p className="mb-1 line-clamp-2 text-[11px] text-muted">
                    {customSummary(item.customDetails) || "Custom hamper"}
                  </p>
                  {item.customDetails.photos && item.customDetails.photos.length > 0 && (
                    <div className="mb-2">
                      <p className="mb-1.5 text-[11px] font-medium text-ink">
                        {item.customDetails.photos.length}{" "}
                        {item.customDetails.photos.length === 1 ? "photo" : "photos"} to print
                      </p>
                      <PrintPhotos photos={item.customDetails.photos} size="sm" />
                    </div>
                  )}
                </>
              )}
              <p className="mb-2 text-[15px] font-bold text-primary">
                {formatRs(item.price * item.quantity)}
              </p>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => updateQuantity(item.id, item.quantity - 1)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-border"
                >
                  <Minus size={14} />
                </button>
                <span className="min-w-5 text-center text-sm font-semibold">{item.quantity}</span>
                <button
                  type="button"
                  onClick={() => updateQuantity(item.id, item.quantity + 1)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-border"
                >
                  <Plus size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  className="ml-auto text-danger"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <aside className="h-fit rounded-2xl border border-border bg-surface p-4">
        <div className="mb-2.5 flex justify-between text-sm">
          <span className="text-muted">Subtotal</span>
          <span className="font-medium">{formatRs(subtotal)}</span>
        </div>
        <div className="mb-2.5 flex justify-between text-sm">
          <span className="text-muted">Shipping</span>
          <span className="font-medium">{formatRs(SHIPPING)}</span>
        </div>
        {discount > 0 && (
          <div className="mb-2.5 flex justify-between text-sm">
            <span className="text-muted">Reward discount</span>
            <span className="font-medium text-primary">-{formatRs(discount)}</span>
          </div>
        )}
        <div className="my-2.5 border-t border-border" />
        <div className="mb-4 flex items-center justify-between">
          <span className="text-base font-bold text-ink">Total</span>
          <span className="text-xl font-bold text-primary">{formatRs(total)}</span>
        </div>
        <button
          type="button"
          onClick={() =>
            user
              ? navigate("/checkout")
              : navigate("/login", { state: { from: "/checkout" } })
          }
          className="w-full rounded-xl bg-primary py-4 text-[15px] font-bold text-white"
        >
          Proceed to Checkout
        </button>
      </aside>
    </div>
  );
}
