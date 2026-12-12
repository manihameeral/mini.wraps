import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Gift, Minus, Plus, Trash2, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart, type CartItem } from "../context/CartContext";
import { formatRs } from "../lib/cn";

function Thumb({ item }: { item: CartItem }) {
  const [broken, setBroken] = useState(false);
  if (item.imageUrl && !broken) {
    return (
      <img
        src={item.imageUrl}
        alt=""
        onError={() => setBroken(true)}
        className="h-16 w-16 rounded-xl object-cover"
      />
    );
  }
  return (
    <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-secondary text-primary">
      <Gift size={18} />
    </span>
  );
}

export function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { items, updateQuantity, removeItem, subtotal } = useCart();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  const go = (path: string) => {
    onClose();
    if (path === "/checkout" && !user) {
      navigate("/login", { state: { from: "/checkout" } });
      return;
    }
    navigate(path);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button type="button" className="absolute inset-0 bg-ink/40" aria-label="Close cart" onClick={onClose} />
      <aside className="relative flex h-full w-full max-w-md flex-col bg-surface shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4">
          <button type="button" onClick={onClose} className="text-ink" aria-label="Close">
            <X size={20} />
          </button>
          <p className="text-sm font-semibold tracking-[0.18em] text-ink">CART</p>
          <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-secondary px-2 text-sm font-semibold text-primary">
            {items.reduce((sum, item) => sum + item.quantity, 0)}
          </span>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 pb-4">
          {items.length === 0 && (
            <p className="pt-10 text-center text-sm text-muted">Your cart is empty.</p>
          )}
          {items.map((item) => (
            <div key={item.id} className="flex gap-3 rounded-2xl bg-secondary/70 p-3">
              <Thumb item={item} />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-semibold text-ink">{item.name}</p>
                <p className="mt-1 text-sm text-ink">{formatRs(item.price)}</p>
                <div className="mt-2 flex items-center gap-3">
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
                    className="ml-auto text-muted"
                    aria-label="Remove"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-border px-5 pt-4 pb-5">
          <div className="mb-1 flex items-baseline justify-between">
            <span className="text-sm font-semibold tracking-[0.14em] text-ink">SUBTOTAL</span>
            <span className="text-lg font-bold text-ink">{formatRs(subtotal)}</span>
          </div>
          <p className="mb-4 text-xs text-muted">Shipping is added at checkout.</p>
          <button
            type="button"
            onClick={() => go("/cart")}
            className="mb-2 w-full rounded-full border border-ink py-3 text-sm font-semibold tracking-[0.12em] text-ink"
          >
            VIEW CART
          </button>
          <button
            type="button"
            onClick={() => go("/checkout")}
            disabled={items.length === 0}
            className="w-full rounded-full bg-accent py-3.5 text-sm font-semibold tracking-[0.12em] text-white disabled:opacity-40"
          >
            CHECKOUT
          </button>
        </div>
      </aside>
    </div>
  );
}
