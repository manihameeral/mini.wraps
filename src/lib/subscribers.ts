import { readJson, writeJson } from "./storage";

const KEY = "@gift_shop_subscribers";

export function getSubscribers() {
  return readJson<string[]>(KEY, []);
}

export function saveSubscriber(email: string) {
  const normalized = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(normalized)) return false;
  const saved = getSubscribers();
  if (!saved.includes(normalized)) writeJson(KEY, [...saved, normalized]);
  return true;
}
