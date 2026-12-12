import { readJson, writeJson } from "./storage";
import { BASE_RATINGS } from "../data/ratings";

const KEY = "@gift_shop_ratings";
// { [productId]: { [customerEmail]: 1 to 5 } }
type Store = Record<string, Record<string, number>>;

export function getLocalRatings(productId: string) {
  return readJson<Store>(KEY, {})[productId] ?? {};
}

export function getMyRating(productId: string, email?: string): number {
  if (!email) return 0;
  return readJson<Store>(KEY, {})[productId]?.[email] ?? 0;
}

export function setMyRating(productId: string, email: string, rating: number) {
  const store = readJson<Store>(KEY, {});
  writeJson(KEY, { ...store, [productId]: { ...(store[productId] ?? {}), [email]: rating } });
}

export type StoredReview = {
  productId: string;
  email: string;
  name: string;
  rating: number;
  title: string;
  text: string;
  createdAt: number;
};

const REVIEW_KEY = "@gift_shop_reviews";

export function getProductReviews(productId: string) {
  return readJson<StoredReview[]>(REVIEW_KEY, [])
    .filter((review) => review.productId === productId)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function saveProductReview(review: StoredReview) {
  const all = readJson<StoredReview[]>(REVIEW_KEY, []);
  const rest = all.filter(
    (item) => !(item.productId === review.productId && item.email === review.email),
  );
  writeJson(REVIEW_KEY, [review, ...rest]);
  setMyRating(review.productId, review.email, review.rating);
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