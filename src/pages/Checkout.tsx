import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle, CreditCard, LoaderCircle, Package, Smartphone } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { SHIPPING } from "../data/products";
import { makeOrderId, saveOrder } from "../lib/orders";
import { hasReward, rewardDiscount } from "../lib/rewards";
import { cn, formatRs } from "../lib/cn";
import type { LucideIcon } from "lucide-react";

type PaymentMethod = "jazzcash" | "sadapay" | "cod";

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { items, subtotal, clear } = useCart();
  const { toast } = useToast();
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [payment, setPayment] = useState<PaymentMethod | null>(null);
  const [placing, setPlacing] = useState(false);

  const unlocked = Boolean(user?.email && hasReward(user.email));
  const discount = rewardDiscount(subtotal, unlocked);
  const total = subtotal - discount + SHIPPING;
  const advance = Math.round(total * 0.5);

  const handlePlaceOrder = async () => {
    if (!name || !phone || !city || !address) {
      toast("Please fill in all delivery details.", "error");
      return;
    }
    if (!payment) {
      toast("Please choose a payment method.", "error");
      return;
    }
    if (items.length === 0) {
      toast("Your cart is empty.", "error");
      return;
    }
    setPlacing(true);
    await new Promise((r) => setTimeout(r, 1200));

    const order = {
      id: makeOrderId(),
      items: items.map((i) => ({
        id: i.id,
        name: i.name,
        price: i.price,
        quantity: i.quantity,
        imageUrl: i.imageUrl,
        customDetails: i.customDetails,
      })),
      subtotal,
      shipping: SHIPPING,
      discount,
      total,
      paymentMethod: payment,
      deliveryName: name,
      deliveryPhone: phone,
      deliveryCity: city.trim(),
      deliveryAddress: address,
      placedAt: new Date().toISOString(),
      status: "confirmed" as const,
    };

    if (user?.email) saveOrder(user.email, order);
    await clear();
    setPlacing(false);
    toast(
      payment === "cod"
        ? `Order ${order.id} confirmed. Pay ${formatRs(advance)} in advance and the balance on delivery.`
        : `Your order ${order.id} has been confirmed.`,
    );
    navigate("/orders");
  };

  const options: Array<{
    id: PaymentMethod;
    label: string;
    subtitle: string;
    icon: LucideIcon;
  }> = [
    { id: "jazzcash", label: "JazzCash", subtitle: "Pay instantly via JazzCash", icon: Smartphone },
    { id: "sadapay", label: "Sadapay", subtitle: "Pay instantly via Sadapay", icon: CreditCard },
    {
      id: "cod",
      label: "Cash on Delivery",
      subtitle: `Pay ${formatRs(advance)} now, balance on delivery`,
      icon: Package,
    },
  ];

  return (
    <div className="mx-auto grid max-w-4xl gap-6 lg:grid-cols-[1fr_320px]">
      <div>
        <h1 className="mb-4 text-lg font-bold text-ink">Delivery Details</h1>
        <label className="mb-2 block text-[13px] font-medium">Full Name</label>
        <input
          className="mb-3.5 w-full rounded-xl border-[1.5px] border-border bg-surface px-4 py-3 text-[15px] outline-none focus:border-primary"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
        />
        <label className="mb-2 block text-[13px] font-medium">Phone Number</label>
        <input
          className="mb-3.5 w-full rounded-xl border-[1.5px] border-border bg-surface px-4 py-3 text-[15px] outline-none focus:border-primary"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+92 3XX XXXXXXX"
        />
        <label className="mb-2 block text-[13px] font-medium">City</label>
        <input
          className="mb-3.5 w-full rounded-xl border-[1.5px] border-border bg-surface px-4 py-3 text-[15px] outline-none focus:border-primary"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Type your city, e.g. Karachi"
        />
        <label className="mb-2 block text-[13px] font-medium">Delivery Address</label>
        <textarea
          className="mb-6 min-h-20 w-full rounded-xl border-[1.5px] border-border bg-surface px-4 py-3 text-[15px] outline-none focus:border-primary"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Full delivery address"
        />

        <h2 className="mb-3.5 text-lg font-bold text-ink">Payment Method</h2>
        {options.map((opt) => {
          const active = payment === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPayment(opt.id)}
              className={cn(
                "mb-2.5 flex w-full items-center gap-3 rounded-xl border-[1.5px] p-3.5 text-left",
                active ? "border-primary bg-primary/[0.03]" : "border-border bg-surface",
              )}
            >
              <span
                className={cn(
                  "flex h-[38px] w-[38px] items-center justify-center rounded-[10px]",
                  active ? "bg-primary text-white" : "bg-secondary text-ink",
                )}
              >
                <opt.icon size={16} />
              </span>
              <span className="flex-1">
                <span className="block text-sm font-semibold">{opt.label}</span>
                <span className="text-xs text-muted">{opt.subtitle}</span>
              </span>
              {active && <CheckCircle size={18} className="text-primary" />}
            </button>
          );
        })}
      </div>

      <aside className="h-fit rounded-2xl border border-border bg-surface p-4">
        <h2 className="mb-3 text-lg font-bold text-ink">Order Summary</h2>
        <div className="mb-2.5 flex justify-between text-sm">
          <span className="text-muted">
            {items.length} {items.length === 1 ? "item" : "items"}
          </span>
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
        {items.some((item) => (item.customDetails?.photos?.length ?? 0) > 0) && (
          <div className="mb-2.5 flex justify-between text-sm">
            <span className="text-muted">Photos to print</span>
            <span className="font-medium">
              {items.reduce((sum, item) => sum + (item.customDetails?.photos?.length ?? 0), 0)}
            </span>
          </div>
        )}
        <div className="my-2 border-t border-border" />
        <div className="mb-4 flex items-center justify-between">
          <span className="font-bold text-ink">Total</span>
          <span className="text-xl font-bold text-primary">{formatRs(total)}</span>
        </div>
        <button
          type="button"
          onClick={handlePlaceOrder}
          disabled={placing}
          className="flex w-full items-center justify-center rounded-xl bg-primary py-4 text-base font-bold text-white disabled:opacity-70"
        >
          {placing ? <LoaderCircle className="animate-spin" /> : "Place Order"}
        </button>
      </aside>
    </div>
  );
}
