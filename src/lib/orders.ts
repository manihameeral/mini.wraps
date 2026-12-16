import { shopFetch } from "./shopApi";
import { readJson, removeKey } from "./storage";

export interface OrderItem {
  id: string;
  productId?: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
  customDetails?: {
    flowers?: string;
    chocolates?: string;
    wrapping?: string;
    ribbon?: string;
    message?: string;
    addons?: string;
    printNote?: string;
    photos?: string[];
  };
}

export interface Order {
  id: string;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  discount?: number;
  couponCode?: string;
  total: number;
  paymentMethod: string;
  paymentProof?: string;
  deliveryName: string;
  deliveryEmail?: string;
  deliveryPhone: string;
  deliveryAddress: string;
  deliveryCity?: string;
  deliveryPostalCode?: string;
  placedAt: string;
  status: "confirmed" | "processing" | "delivered" | "cancelled" | "refunded";
  history?: Array<{ status: "confirmed" | "processing" | "delivered" | "cancelled" | "refunded"; createdAt: string }>;
}

export function makeOrderId(): string {
  return `ORD-${Date.now()}`;
}

function orderKey(email: string) {
  return `@gift_shop_orders_${email}`;
}

export async function fetchOrders(): Promise<Order[]> {
  const result = await shopFetch("orders");
  if (!result?.ok || !Array.isArray(result.data.orders)) return [];
  return result.data.orders as Order[];
}

export async function cancelOrder(id: string): Promise<{ order?: Order; error?: string }> {
  const result = await shopFetch("cancel-order", { id });
  if (!result?.ok) return { error: String(result?.data.error || "Could not cancel this order.") };
  return { order: result.data.order as Order };
}

export async function placeOrder(order: Order): Promise<string | null> {
  const result = await shopFetch("place-order", { order });
  if (!result) return "The shop could not be reached.";
  if (!result.ok) return String(result.data.error || "Could not place the order.");
  return null;
}

export async function migrateLocalOrders(email: string) {
  const key = orderKey(email);
  const local = readJson<Order[]>(key, []);
  if (local.length === 0) return;
  for (const order of [...local].reverse()) {
    const error = await placeOrder(order);
    if (error && error !== "Could not place that order.") return;
  }
  removeKey(key);
}
