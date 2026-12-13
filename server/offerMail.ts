import fs from "node:fs";
import path from "node:path";
import { listVisibleDeals } from "./offers.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FILE = path.join(process.cwd(), "data", "offer-mail.json");

type Store = {
  seeded: boolean;
  subscribers: string[];
  announced: string[];
};

type DealNote = {
  id: string;
  title: string;
  badge: string;
  summary: string;
  price?: string;
};

function emptyStore(): Store {
  return { seeded: false, subscribers: [], announced: [] };
}

function readStore(): Store {
  try {
    const parsed = JSON.parse(fs.readFileSync(FILE, "utf8")) as Partial<Store>;
    return {
      seeded: Boolean(parsed.seeded),
      subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers.filter((item) => typeof item === "string") : [],
      announced: Array.isArray(parsed.announced) ? parsed.announced.filter((item) => typeof item === "string") : [],
    };
  } catch {
    return emptyStore();
  }
}

function writeStore(store: Store) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(store, null, 2));
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function addSubscriber(email: string) {
  const normalized = normalizeEmail(email);
  if (!EMAIL.test(normalized)) return { ok: false as const, error: "Enter a valid email address." };
  const store = readStore();
  if (!store.subscribers.includes(normalized)) {
    store.subscribers.push(normalized);
    writeStore(store);
  }
  return { ok: true as const };
}

function siteUrl() {
  return (process.env.SITE_URL || "https://miniwraps.vercel.app").replace(/\/$/, "");
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function mailReady() {
  return Boolean(process.env.RESEND_API_KEY && process.env.OFFERS_FROM_EMAIL);
}

async function sendOffer(to: string, deals: DealNote[]) {
  const subject =
    deals.length === 1 ? `New mini.wraps offer: ${deals[0].title}` : `${deals.length} new mini.wraps offers`;
  const blocks = deals
    .map((deal) => {
      const href = `${siteUrl()}/deal/${encodeURIComponent(deal.id)}`;
      return `<p><strong>${escapeHtml(deal.title)}</strong> · ${escapeHtml(deal.badge)}${
        deal.price ? ` · ${escapeHtml(deal.price)}` : ""
      }<br/>${escapeHtml(deal.summary)}<br/><a href="${href}">View this offer</a></p>`;
    })
    .join("");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.OFFERS_FROM_EMAIL,
      to: [to],
      subject,
      html: `<p>A new offer is ready at mini.wraps.</p>${blocks}<p>You are receiving this because you subscribed for exclusive offers.</p>`,
    }),
  });
  if (!response.ok) {
    throw new Error(await response.text());
  }
}

export async function announceNewOffers() {
  const store = readStore();
  const current = listVisibleDeals();
  const currentIds = current.map((deal) => deal.id);

  if (!store.seeded) {
    store.seeded = true;
    store.announced = currentIds;
    writeStore(store);
    return { sent: 0, deals: 0, mailReady: mailReady() };
  }

  const fresh = current.filter((deal) => !store.announced.includes(deal.id));
  if (fresh.length === 0 || store.subscribers.length === 0) {
    return { sent: 0, deals: fresh.length, mailReady: mailReady() };
  }
  if (!mailReady()) {
    return { sent: 0, deals: fresh.length, mailReady: false };
  }

  const notes: DealNote[] = fresh.map((deal) => ({
    id: deal.id,
    title: deal.title,
    badge: deal.badge,
    summary: deal.summary,
    price: deal.price,
  }));

  for (const email of store.subscribers) {
    await sendOffer(email, notes);
  }

  store.announced = [...new Set([...store.announced, ...fresh.map((deal) => deal.id)])];
  writeStore(store);
  return { sent: store.subscribers.length, deals: fresh.length, mailReady: true };
}
