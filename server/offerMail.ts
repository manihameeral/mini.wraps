import fs from "node:fs";
import path from "node:path";
import { listCoupons, listVisibleDeals } from "./offers.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FILE = path.join(process.cwd(), "data", "offer-mail.json");

type Store = {
  seeded: boolean;
  subscribers: string[];
  announced: string[];
  couponsSeeded: boolean;
  announcedCoupons: string[];
};

export type MailResult = {
  sent: number;
  mailReady: boolean;
  note: string;
};

type DealNote = {
  id: string;
  title: string;
  badge: string;
  summary: string;
  price?: string;
};

function emptyStore(): Store {
  return { seeded: false, subscribers: [], announced: [], couponsSeeded: false, announcedCoupons: [] };
}

function readStore(): Store {
  try {
    const parsed = JSON.parse(fs.readFileSync(FILE, "utf8")) as Partial<Store>;
    return {
      seeded: Boolean(parsed.seeded),
      subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers.filter((item) => typeof item === "string") : [],
      announced: Array.isArray(parsed.announced) ? parsed.announced.filter((item) => typeof item === "string") : [],
      couponsSeeded: Boolean(parsed.couponsSeeded),
      announcedCoupons: Array.isArray(parsed.announcedCoupons) ? parsed.announcedCoupons.filter((item) => typeof item === "string") : [],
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

function offerFooter() {
  return `<p>You are receiving this because you subscribed for exclusive offers.</p>`;
}

function dealBlocks(deals: DealNote[]) {
  return deals
    .map((deal) => {
      const href = `${siteUrl()}/deal/${encodeURIComponent(deal.id)}`;
      return `<p><strong>${escapeHtml(deal.title)}</strong> · ${escapeHtml(deal.badge)}${
        deal.price ? ` · ${escapeHtml(deal.price)}` : ""
      }<br/>${escapeHtml(deal.summary)}<br/><a href="${href}">View this offer</a></p>`;
    })
    .join("");
}

async function sendHtml(to: string, subject: string, html: string) {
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
      html,
    }),
  });
  if (!response.ok) {
    throw new Error(await response.text());
  }
}

async function sendToSubscribers(store: Store, subject: string, html: string): Promise<MailResult> {
  if (store.subscribers.length === 0) {
    return { sent: 0, mailReady: mailReady(), note: "Saved. There are no subscribers to email yet." };
  }
  if (!mailReady()) {
    return { sent: 0, mailReady: false, note: "Saved. Offer email is not set up, so subscribers were not emailed." };
  }
  let sent = 0;
  let failed = 0;
  for (const email of store.subscribers) {
    try {
      await sendHtml(email, subject, html);
      sent += 1;
    } catch {
      failed += 1;
    }
  }
  if (sent === 0) return { sent: 0, mailReady: true, note: "Saved. The subscriber email did not send." };
  if (failed > 0) return { sent, mailReady: true, note: `Emailed ${sent} of ${store.subscribers.length} subscribers.` };
  return { sent, mailReady: true, note: "Subscribers were emailed." };
}

function couponKey(code: string, off: number) {
  return `${code}:${Math.round(off * 100)}`;
}

function rememberCoupon(code: string, off: number) {
  const store = readStore();
  const key = couponKey(code, off);
  store.announcedCoupons = [...store.announcedCoupons.filter((item) => !item.startsWith(`${code}:`)), key];
  writeStore(store);
}

function rememberDeal(id: string) {
  const store = readStore();
  if (!store.announced.includes(id)) {
    store.announced.push(id);
    writeStore(store);
  }
}

export async function emailCoupon(coupon: { code: string; off: number }, updated: boolean): Promise<MailResult> {
  const store = readStore();
  if (!store.couponsSeeded) {
    store.couponsSeeded = true;
    store.announcedCoupons = listCoupons()
      .filter((item) => item.active)
      .map((item) => couponKey(item.code, item.off))
      .filter((key) => key !== couponKey(coupon.code, coupon.off));
    writeStore(store);
  }
  const percent = Math.round(coupon.off * 100);
  const subject = updated ? `Updated mini.wraps coupon: ${coupon.code}` : `mini.wraps coupon: ${coupon.code}`;
  const lead = updated
    ? `The coupon code ${coupon.code} is now ${percent}% off.`
    : `A coupon code is ready: ${coupon.code} is ${percent}% off.`;
  const href = `${siteUrl()}/checkout`;
  const result = await sendToSubscribers(
    readStore(),
    subject,
    `<p>${escapeHtml(lead)} Enter it at checkout.</p><p><a href="${href}">Go to checkout</a></p>${offerFooter()}`,
  );
  if (result.sent > 0 && result.note === "Subscribers were emailed.") rememberCoupon(coupon.code, coupon.off);
  return result;
}

export async function emailDeal(deal: DealNote, updated: boolean): Promise<MailResult> {
  const subject = updated ? `Updated mini.wraps offer: ${deal.title}` : `New mini.wraps offer: ${deal.title}`;
  const lead = updated ? "An offer was updated at mini.wraps." : "A new offer is ready at mini.wraps.";
  const result = await sendToSubscribers(readStore(), subject, `<p>${lead}</p>${dealBlocks([deal])}${offerFooter()}`);
  if (result.sent > 0 && result.note === "Subscribers were emailed.") rememberDeal(deal.id);
  return result;
}

export async function announceNewOffers() {
  const store = readStore();
  const current = listVisibleDeals();
  const currentIds = current.map((deal) => deal.id);

  if (!store.seeded || !store.couponsSeeded) {
    if (!store.seeded) {
      store.seeded = true;
      store.announced = currentIds;
    }
    if (!store.couponsSeeded) {
      store.couponsSeeded = true;
      store.announcedCoupons = listCoupons()
        .filter((coupon) => coupon.active)
        .map((coupon) => couponKey(coupon.code, coupon.off));
    }
    writeStore(store);
    return { sent: 0, deals: 0, mailReady: mailReady() };
  }

  const pendingCoupons = listCoupons().filter(
    (coupon) => coupon.active && !store.announcedCoupons.includes(couponKey(coupon.code, coupon.off)),
  );
  const fresh = current.filter((deal) => !store.announced.includes(deal.id));
  if ((fresh.length === 0 && pendingCoupons.length === 0) || store.subscribers.length === 0) {
    return { sent: 0, deals: fresh.length, mailReady: mailReady() };
  }
  if (!mailReady()) {
    return { sent: 0, deals: fresh.length, mailReady: false };
  }

  let sent = 0;
  if (pendingCoupons.length > 0) {
    const listed = pendingCoupons.map((coupon) => `${coupon.code} is ${Math.round(coupon.off * 100)}% off`).join(", ");
    const result = await sendToSubscribers(
      store,
      pendingCoupons.length === 1 ? `mini.wraps coupon: ${pendingCoupons[0].code}` : `${pendingCoupons.length} mini.wraps coupon codes`,
      `<p>${escapeHtml(listed)}. Enter the code at checkout.</p><p><a href="${siteUrl()}/checkout">Go to checkout</a></p>${offerFooter()}`,
    );
    if (result.note === "Subscribers were emailed.") {
      for (const coupon of pendingCoupons) rememberCoupon(coupon.code, coupon.off);
      sent = result.sent;
    }
  }

  if (fresh.length > 0) {
    const notes: DealNote[] = fresh.map((deal) => ({
      id: deal.id,
      title: deal.title,
      badge: deal.badge,
      summary: deal.summary,
      price: deal.price,
    }));
    const subject = notes.length === 1 ? `New mini.wraps offer: ${notes[0].title}` : `${notes.length} new mini.wraps offers`;
    const result = await sendToSubscribers(
      readStore(),
      subject,
      `<p>A new offer is ready at mini.wraps.</p>${dealBlocks(notes)}${offerFooter()}`,
    );
    if (result.note === "Subscribers were emailed.") {
      for (const deal of notes) rememberDeal(deal.id);
      sent = result.sent;
    }
  }

  return { sent, deals: fresh.length, mailReady: true };
}
