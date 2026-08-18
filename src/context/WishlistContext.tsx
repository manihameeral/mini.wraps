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
import { PRODUCTS, type Product } from "../data/products";

interface WishlistContextType {
  ids: string[];
  items: Product[];
  has: (productId: string) => boolean;
  toggle: (productId: string) => boolean;
  remove: (productId: string) => void;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

function wishlistKey(email: string) {
  return `@gift_shop_wishlist_${email}`;
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    if (!user) {
      setIds([]);
      return;
    }
    setIds(readJson<string[]>(wishlistKey(user.email), []));
  }, [user]);

  const persist = (updated: string[]) => {
    setIds(updated);
    if (user) writeJson(wishlistKey(user.email), updated);
  };

  const value = useMemo<WishlistContextType>(() => {
    const has = (productId: string) => ids.includes(productId);

    const toggle = (productId: string) => {
      if (has(productId)) {
        persist(ids.filter((id) => id !== productId));
        return false;
      }
      persist([...ids, productId]);
      return true;
    };

    const remove = (productId: string) => {
      persist(ids.filter((id) => id !== productId));
    };

    const items = ids
      .map((id) => PRODUCTS.find((product) => product.id === id))
      .filter((product): product is Product => Boolean(product));

    return { ids, items, has, toggle, remove };
  }, [ids, user]);

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used within WishlistProvider");
  return ctx;
}
