import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Package } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getOrders, type Order } from "../lib/orders";
import { formatRs } from "../lib/cn";
import { PrintPhotos } from "../components/PrintPhotos";

function paymentLabel(method: string) {
  if (method === "jazzcash") return "JazzCash";
  if (method === "sadapay") return "Sadapay";
  if (method === "cod") return "Cash on Delivery";
  return method;
}

function OrderCard({ order }: { order: Order }) {
  const printPhotos = order.items.flatMap((item) => item.customDetails?.photos ?? []);
  const city = order.deliveryCity?.trim();

  return (
    <div className="mb-3 rounded-2xl border border-border bg-surface p-4">
      <div className="mb-3 flex items-start gap-3">
        <div className="flex-1">
          <p className="text-[13px] font-semibold text-ink">{order.id}</p>
          <p className="text-xs text-muted">
            {new Date(order.placedAt).toLocaleDateString("en-PK", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
            {city ? ` · ${city}` : ""}
          </p>
        </div>
        <div className="text-right">
          <p className="mb-1 text-[15px] font-bold text-primary">{formatRs(order.total)}</p>
          <span className="rounded-md bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-primary">
            {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
          </span>
        </div>
      </div>

      <div className="space-y-1.5">
        {order.items.map((item) => (
          <div key={item.id} className="flex justify-between gap-3 text-[13px]">
            <span className="min-w-0 text-ink">
              {item.name}
              {item.quantity > 1 ? ` × ${item.quantity}` : ""}
            </span>
            <span className="shrink-0 font-medium text-primary">
              {formatRs(item.price * item.quantity)}
            </span>
          </div>
        ))}
      </div>

      {city && (
        <p className="mt-3 text-[12px] text-muted">
          City: <span className="font-medium text-ink">{city}</span>
        </p>
      )}
      <p className="mt-1 text-[12px] text-muted">
        {order.deliveryAddress}
        {order.deliveryPhone ? ` · ${order.deliveryPhone}` : ""}
      </p>
      <p className="mt-1 text-[12px] text-muted">{paymentLabel(order.paymentMethod)}</p>

      {printPhotos.length > 0 && (
        <div className="mt-3 border-t border-border pt-3">
          <p className="mb-1.5 text-[11px] font-medium text-ink">Photos to print, in this order</p>
          <PrintPhotos photos={printPhotos} size="sm" />
        </div>
      )}
    </div>
  );
}

export default function OrdersPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    if (user?.email) setOrders(getOrders(user.email));
  }, [user?.email]);

  if (orders.length === 0) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <Package size={52} className="text-muted" />
        <h1 className="mt-4 text-lg font-semibold text-ink">No orders yet</h1>
        <p className="mt-1.5 text-sm text-muted">Confirmed orders will show up here</p>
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
    <div className="mx-auto max-w-xl">
      <h1 className="mb-1 text-[26px] font-bold text-ink">Orders</h1>
      <p className="mb-5 text-sm text-muted">
        {orders.length} {orders.length === 1 ? "order" : "orders"}
      </p>
      {orders.map((order) => (
        <OrderCard key={order.id} order={order} />
      ))}
    </div>
  );
}
