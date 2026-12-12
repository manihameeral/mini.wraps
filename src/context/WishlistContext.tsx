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
import { type Product } from "../data/products";
import { useCatalog } from "../lib/catalog";

interface WishlistContextType {
  ids: string[];
  items: Product[];
  has: (productId: string) => boolean;
  toggle: (productId: string) => boolean;
  remove: (productId: string) => void;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

const GUEST_WISHLIST_KEY = "@gift_shop_wishlist_guest";

function wishlistKey(email: string) {
  return `@gift_shop_wishlist_${email}`;
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const catalog = useCatalog();
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      setIds(readJson<string[]>(GUEST_WISHLIST_KEY, []));
      return;
    }
    const guest = readJson<string[]>(GUEST_WISHLIST_KEY, []);
    const saved = readJson<string[]>(wishlistKey(user.email), []);
    const merged = [...new Set([...saved, ...guest])];
    if (guest.length > 0) {
      writeJson(wishlistKey(user.email), merged);
      writeJson(GUEST_WISHLIST_KEY, []);
    }
    setIds(merged);
  }, [user, loading]);

  const persist = (updated: string[]) => {
    setIds(updated);
    writeJson(user ? wishlistKey(user.email) : GUEST_WISHLIST_KEY, updated);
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
      .map((id) => catalog.find((product) => product.id === id))
      .filter((product): product is Product => Boolean(product));

    return { ids, items, has, toggle, remove };
  }, [ids, user, catalog]);

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used within WishlistProvider");
  return ctx;
}
