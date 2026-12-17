import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "./AuthContext";
import { readJson, writeJson } from "../lib/storage";

export interface CartItemCustomDetails {
  flowers?: string;
  chocolates?: string;
  wrapping?: string;
  ribbon?: string;
  message?: string;
  addons?: string;
  printNote?: string;
  photos?: string[];
}

export interface CartItem {
  id: string;
  productId?: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
  customDetails?: CartItemCustomDetails;
}

interface CartContextType {
  items: CartItem[];
  addProduct: (item: Omit<CartItem, "id" | "quantity">, quantity?: number) => Promise<void>;
  addCustomGift: (item: Omit<CartItem, "id" | "quantity">) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  updateQuantity: (id: string, quantity: number) => Promise<void>;
  clear: () => Promise<void>;
  itemCount: number;
  subtotal: number;
  ready: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);
const GUEST_CART_KEY = "@gift_shop_cart_guest";

function cartKey(email: string) {
  return `@gift_shop_cart_${email}`;
}

function mergeCarts(saved: CartItem[], guest: CartItem[]): CartItem[] {
  const merged = [...saved];
  for (const item of guest) {
    const existing = merged.find((i) => i.productId && i.productId === item.productId && !i.customDetails);
    if (existing && !item.customDetails) {
      existing.quantity += item.quantity;
    } else {
      merged.push(item);
    }
  }
  return merged;
}

function newId() {
  return `cart-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      setItems(readJson<CartItem[]>(GUEST_CART_KEY, []));
      setReady(true);
      return;
    }
    const guest = readJson<CartItem[]>(GUEST_CART_KEY, []);
    const saved = readJson<CartItem[]>(cartKey(user.email), []);
    const merged = guest.length > 0 ? mergeCarts(saved, guest) : saved;
    if (guest.length > 0) {
      writeJson(cartKey(user.email), merged);
      writeJson(GUEST_CART_KEY, []);
    }
    setItems(merged);
    setReady(true);
  }, [user, loading]);

  const persist = async (updated: CartItem[]) => {
    writeJson(user ? cartKey(user.email) : GUEST_CART_KEY, updated);
    setItems(updated);
  };

  const value = useMemo<CartContextType>(() => {
    const addProduct = async (item: Omit<CartItem, "id" | "quantity">, quantity = 1) => {
      const qty = Math.max(1, Math.floor(quantity));
      const existing = items.find((i) => i.productId === item.productId && !i.customDetails);
      if (existing) {
        await persist(
          items.map((i) => (i.id === existing.id ? { ...i, quantity: i.quantity + qty } : i)),
        );
      } else {
        await persist([...items, { ...item, id: newId(), quantity: qty }]);
      }
    };

    const addCustomGift = async (item: Omit<CartItem, "id" | "quantity">) => {
      await persist([...items, { ...item, id: newId(), quantity: 1 }]);
    };

    const removeItem = async (id: string) => {
      await persist(items.filter((i) => i.id !== id));
    };

    const updateQuantity = async (id: string, quantity: number) => {
      if (quantity <= 0) await removeItem(id);
      else await persist(items.map((i) => (i.id === id ? { ...i, quantity } : i)));
    };

    const clear = async () => {
      await persist([]);
    };

    return {
      items,
      addProduct,
      addCustomGift,
      removeItem,
      updateQuantity,
      clear,
      itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
      subtotal: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
      ready,
    };
  }, [items, user, ready]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextType {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}