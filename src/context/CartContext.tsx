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
  addProduct: (item: Omit<CartItem, "id" | "quantity">) => Promise<void>;
  addCustomGift: (item: Omit<CartItem, "id" | "quantity">) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  updateQuantity: (id: string, quantity: number) => Promise<void>;
  clear: () => Promise<void>;
  itemCount: number;
  subtotal: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

function cartKey(email: string) {
  return `@gift_shop_cart_${email}`;
}

function newId() {
  return `cart-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    if (!user) {
      setItems([]);
      return;
    }
    setItems(readJson<CartItem[]>(cartKey(user.email), []));
  }, [user]);

  const persist = async (updated: CartItem[]) => {
    if (user) writeJson(cartKey(user.email), updated);
    setItems(updated);
  };

  const value = useMemo<CartContextType>(() => {
    const addProduct = async (item: Omit<CartItem, "id" | "quantity">) => {
      const existing = items.find((i) => i.productId === item.productId && !i.customDetails);
      if (existing) {
        await persist(
          items.map((i) => (i.id === existing.id ? { ...i, quantity: i.quantity + 1 } : i)),
        );
      } else {
        await persist([...items, { ...item, id: newId(), quantity: 1 }]);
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
    };
  }, [items, user]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextType {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
