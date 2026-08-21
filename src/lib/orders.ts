import { readJson, writeJson } from "./storage";

export interface OrderItem {
  id: string;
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
    photos?: string[];
  };
}

export interface Order {
  id: string;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  discount?: number;
  total: number;
  paymentMethod: string;
  deliveryName: string;
  deliveryPhone: string;
  deliveryAddress: string;
  deliveryCity?: string;
  placedAt: string;
  status: "confirmed" | "processing" | "delivered";
}

export function makeOrderId(): string {
  return `ORD-${Date.now()}`;
}

function orderKey(email: string): string {
  return `@gift_shop_orders_${email}`;
}

export function getOrders(email: string): Order[] {
  return readJson<Order[]>(orderKey(email), []);
}

export function saveOrder(email: string, order: Order): void {
  const existing = getOrders(email);
  writeJson(orderKey(email), [order, ...existing]);
}
