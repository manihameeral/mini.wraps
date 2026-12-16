import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ChevronDown, Package } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { fetchOrders, cancelOrder, type Order } from "../lib/orders";
import { formatRs } from "../lib/cn";
import { PrintPhotos } from "../components/PrintPhotos";

function paymentLabel(method: string) {
  if (method === "jazzcash") return "JazzCash";
  if (method === "sadapay") return "Sadapay";
  if (method === "cod") return "Cash on Delivery";
  return method;
}

function when(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function stepLabel(order: Order, status: Order["status"], latest: boolean) {
  if (latest && order.paymentProof && status === "processing") return "Awaiting confirmation";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function Track({ order }: { order: Order }) {
  const history = order.history?.length
    ? order.history
    : [{ status: order.status, createdAt: order.placedAt }];
  return (
    <ol className="mt-4 space-y-3 border-t border-border pt-3">
      {history.map((event, index) => {
        const latest = index === history.length - 1;
        return (
          <li key={`${event.createdAt}-${event.status}-${index}`} className="flex gap-3">
            <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${latest ? "bg-primary" : "bg-gold"}`} />
            <span>
              <span className="block text-[13px] font-semibold text-ink">{stepLabel(order, event.status, latest)}</span>
              <span className="block text-[12px] text-muted">{when(event.createdAt)}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function canCancel(order: Order) {
  if (order.status === "cancelled" || order.status === "refunded" || order.status === "delivered") return false;
  const placed = new Date(order.placedAt).getTime();
  return Number.isFinite(placed) && Date.now() - placed <= 24 * 60 * 60 * 1000;
}

function badge(order: Order) {
  if (order.status === "cancelled") return "Cancelled";
  if (order.status === "refunded") return "Refunded";
  if (order.paymentProof && order.status === "processing") return "Awaiting confirmation";
  return order.status.charAt(0).toUpperCase() + order.status.slice(1);
}

function giftLine(order: Order) {
  const first = order.items[0];
  if (!first) return "Gift order";
  const label = `${first.name}${first.quantity > 1 ? ` × ${first.quantity}` : ""}`;
  if (order.items.length === 1) return label;
  const extra = order.items.length - 1;
  return `${label} · +${extra} more`;
}

function customLine(details: NonNullable<Order["items"][number]["customDetails"]>) {
  return [details.wrapping, details.flowers, details.chocolates, details.ribbon, details.addons, details.message, details.printNote]
    .filter((value) => value && value !== "Not specified" && value !== "None")
    .join(" · ");
}

function OrderCard({
  order,
  expanded,
  onToggle,
  onChange,
}: {
  order: Order;
  expanded: boolean;
  onToggle: () => void;
  onChange: (order: Order) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const city = [order.deliveryCity, order.deliveryPostalCode].filter(Boolean).join(" · ");
  const allowed = canCancel(order);

  const cancel = async () => {
    setBusy(true);
    setError("");
    const result = await cancelOrder(order.id);
    setBusy(false);
    if (!result.order) {
      setError(result.error || "Could not cancel this order.");
      return;
    }
    setConfirming(false);
    onChange(result.order);
  };

  return (
    <article className="mb-3 rounded-2xl border border-border bg-surface">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full items-start gap-3 p-4 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-semibold text-ink">{order.id}</span>
          <span className="mt-0.5 block truncate text-[13px] text-ink">{giftLine(order)}</span>
          <span className="mt-0.5 block text-xs text-muted">
            {new Date(order.placedAt).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}
          </span>
        </span>
        <span className="flex shrink-0 items-start gap-2">
          <span className="text-right">
            <span className="mb-1 block text-[15px] font-bold text-primary">{formatRs(order.total)}</span>
            <span className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-medium ${order.status === "cancelled" || order.status === "refunded" ? "bg-accent/15 text-accent" : "bg-primary/15 text-primary"}`}>
              {badge(order)}
            </span>
          </span>
          <ChevronDown size={18} className={`mt-0.5 text-muted transition-transform ${expanded ? "rotate-180" : ""}`} />
        </span>
      </button>

      {expanded && (
        <div className="border-t border-border px-4 pb-4">
          <ul className="mt-3 space-y-2">
            {order.items.map((item) => {
              const made = item.customDetails ? customLine(item.customDetails) : "";
              return (
                <li key={item.id} className="text-[13px]">
                  <span className="flex justify-between gap-3">
                    <span className="min-w-0 text-ink">
                      {item.name}
                      {item.quantity > 1 ? ` × ${item.quantity}` : ""}
                    </span>
                    <span className="shrink-0 font-medium text-primary">{formatRs(item.price * item.quantity)}</span>
                  </span>
                  {made && <span className="mt-0.5 block text-[12px] text-muted">{made}</span>}
                  {item.customDetails?.photos && item.customDetails.photos.length > 0 && (
                    <span className="mt-2 block">
                      <span className="mb-1.5 block text-[11px] font-medium text-ink">Photos to print, in this order</span>
                      <PrintPhotos photos={item.customDetails.photos} size="sm" />
                    </span>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="mt-3 space-y-1 text-[12px] text-muted">
            <p className="flex justify-between"><span>Subtotal</span><span>{formatRs(order.subtotal)}</span></p>
            <p className="flex justify-between"><span>Shipping</span><span>{order.shipping === 0 ? "Free" : formatRs(order.shipping)}</span></p>
            {(order.discount ?? 0) > 0 && (
              <p className="flex justify-between">
                <span>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</span>
                <span>−{formatRs(order.discount ?? 0)}</span>
              </p>
            )}
          </div>

          <Track order={order} />

          <div className="mt-4 rounded-xl bg-cream px-3 py-3 text-[12px] leading-5 text-muted">
            <p className="font-semibold text-ink">Delivery</p>
            <p className="mt-1">{order.deliveryName}</p>
            <p>{order.deliveryAddress}</p>
            {city && <p>{city}</p>}
            <p>{[order.deliveryPhone, order.deliveryEmail].filter(Boolean).join(" · ")}</p>
            <p className="mt-2 font-semibold text-ink">Payment</p>
            <p>{paymentLabel(order.paymentMethod)}</p>
          </div>

          {order.paymentProof && (
            <img src={order.paymentProof} alt="Payment screenshot" className="mt-3 max-h-40 rounded-xl object-contain" />
          )}

          {allowed && (
            <div className="mt-4 border-t border-border pt-3">
              {confirming ? (
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span className="text-muted">Cancel this order?</span>
                  <button type="button" disabled={busy} onClick={() => void cancel()} className="font-semibold text-accent disabled:opacity-60">
                    {busy ? "Cancelling…" : "Cancel order"}
                  </button>
                  <button type="button" onClick={() => { setConfirming(false); setError(""); }} className="text-muted">
                    Keep
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirming(true)} className="text-sm font-semibold text-accent">
                  Cancel order
                </button>
              )}
              {error && <p className="mt-2 text-[12px] text-accent">{error}</p>}
            </div>
          )}
        </div>
      )}
    </article>
  );
}

export default function OrdersPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.email) return;
    let cancelled = false;
    fetchOrders().then((list) => {
      if (cancelled) return;
      setOrders(list);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [user?.email]);

  const header = (
    <div className="mb-1 flex items-center gap-2">
      <button type="button" onClick={() => navigate(-1)} className="p-1 text-ink" aria-label="Back">
        <ArrowLeft size={22} />
      </button>
      <h1 className="text-lg font-bold text-ink">Orders</h1>
    </div>
  );

  if (!loaded) {
    return <div className="mx-auto max-w-xl">{header}</div>;
  }

  if (orders.length === 0) {
    return (
      <div className="mx-auto max-w-xl">
        {header}
        <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
          <Package size={52} className="text-muted" />
          <p className="mt-4 text-lg font-semibold text-ink">No orders yet</p>
          <p className="mt-1.5 text-sm text-muted">Confirmed orders will show up here</p>
          <button
            type="button"
            onClick={() => navigate("/shop")}
            className="mt-6 rounded-xl bg-accent px-7 py-3.5 text-sm font-bold text-white"
          >
            Shop Now
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl">
      {header}
      <p className="mb-5 text-sm text-muted">
        {orders.length} {orders.length === 1 ? "order" : "orders"}
      </p>
      {orders.map((order) => (
        <OrderCard
          key={order.id}
          order={order}
          expanded={openId === order.id}
          onToggle={() => setOpenId((current) => (current === order.id ? null : order.id))}
          onChange={(next) => setOrders((current) => current.map((item) => (item.id === next.id ? next : item)))}
        />
      ))}
    </div>
  );
}
