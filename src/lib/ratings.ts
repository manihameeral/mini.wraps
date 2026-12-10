import { readJson, writeJson } from "./storage";
import { BASE_RATINGS } from "../data/ratings";

const KEY = "@gift_shop_ratings";
// { [productId]: { [customerEmail]: 1 to 5 } }
type Store = Record<string, Record<string, number>>;

export function getMyRating(productId: string, email?: string): number {
  if (!email) return 0;
  return readJson<Store>(KEY, {})[productId]?.[email] ?? 0;
}

export function setMyRating(productId: string, email: string, rating: number) {
  const store = readJson<Store>(KEY, {});
  writeJson(KEY, { ...store, [productId]: { ...(store[productId] ?? {}), [email]: rating } });
}

export function clearMyRating(productId: string, email: string) {
  const store = readJson<Store>(KEY, {});
  const mine = { ...(store[productId] ?? {}) };
  delete mine[email];
  writeJson(KEY, { ...store, [productId]: mine });
}

// Your real ratings (ratings.ts) plus any rating given on this browser
export function getRatingSummary(productId: string) {
  const base = BASE_RATINGS[productId];
  const baseCount = base?.count ?? 0;
  const local = Object.values(readJson<Store>(KEY, {})[productId] ?? {});
  const count = baseCount + local.length;
  const total = (base?.average ?? 0) * baseCount + local.reduce((a, b) => a + b, 0);
  return { count, average: count ? total / count : 0 };
}