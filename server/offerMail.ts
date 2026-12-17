import fs from "node:fs";
import path from "node:path";
import { listCoupons, listVisibleDeals } from "./offers.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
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
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(store, null, 2));
  } catch {
    return false;
  }
  return true;
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function addSubscriber(email: string) {
  const normalized = isMailbox(email);
  if (!normalized) return { ok: false as const, error: "Enter a real email address you can open." };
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

export function canSendMail() {
  return mailReady();
}

export function isMailbox(email: string) {
  const normalized = normalizeEmail(email);
  if (!EMAIL.test(normalized) || normalized.includes("..")) return "";
  const domain = normalized.split("@")[1] ?? "";
  if (domain === "example.com" || domain === "example.org" || domain === "test.com" || domain.endsWith(".local")) return "";
  return normalized;
}

function offerFooter() {
  return `<p>You are receiving this because you signed in to mini.wraps with this email.</p>`;
}

function audience(store: Store, extra: string[] = []) {
  const seen = new Set<string>();
  const people: string[] = [];
  for (const raw of [...store.subscribers, ...extra]) {
    const mailbox = isMailbox(raw);
    if (!mailbox || seen.has(mailbox)) continue;
    seen.add(mailbox);
    people.push(mailbox);
  }
  return people;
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

export async function sendShopMail(to: string, subject: string, html: string) {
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

const STATUS_LINES: Record<string, { subject: string; line: string }> = {
  processing: {
    subject: "is being checked",
    line: "We have your order and are checking the payment. It will be confirmed once the payment is accepted.",
  },
  confirmed: {
    subject: "is confirmed",
    line: "Your order is confirmed and is being prepared.",
  },
  delivered: {
    subject: "was delivered",
    line: "Your order has been delivered.",
  },
  refunded: {
    subject: "was refunded",
    line: "Your order has been refunded.",
  },
  cancelled: {
    subject: "was cancelled",
    line: "Your order has been cancelled.",
  },
};

export function orderStatusLetter(status: string, orderId: string) {
  const copy = STATUS_LINES[status];
  if (!copy) return null;
  const href = `${siteUrl()}/orders`;
  return {
    subject: `Your mini.wraps order ${orderId} ${copy.subject}`,
    html: `<p>${escapeHtml(copy.line)}</p><p>Order <strong>${escapeHtml(orderId)}</strong>.</p><p><a href="${href}">See your orders</a></p><p>You are receiving this because this order was placed with this email.</p>`,
  };
}

export async function emailOrderStatus(to: string, order: { id: string; status: string }): Promise<string> {
  const letter = orderStatusLetter(order.status, order.id);
  const mailbox = isMailbox(to);
  if (!letter || !mailbox) return "";
  if (!mailReady()) return "Status saved. Order email is not set up, so the customer was not emailed.";
  try {
    await sendShopMail(mailbox, letter.subject, letter.html);
    return "The customer was emailed.";
  } catch {
    return "Status saved. The customer email did not send.";
  }
}

export async function emailOrderReceipt(
  to: string,
  order: { id: string; total: string; lines: string[] },
) {
  const mailbox = isMailbox(to);
  if (!mailbox || !mailReady()) return false;
  const items = order.lines.map((line) => `<li>${escapeHtml(line)}</li>`).join("");
  try {
    await sendShopMail(
      mailbox,
      `Your mini.wraps order ${order.id}`,
      `<p>Your order <strong>${escapeHtml(order.id)}</strong> is in. Updates go to this email.</p><ul>${items}</ul><p>Total ${escapeHtml(order.total)}.</p>`,
    );
    return true;
  } catch {
    return false;
  }
}

async function sendToSubscribers(store: Store, subject: string, html: string, extra: string[] = []): Promise<MailResult> {
  const people = audience(store, extra);
  if (people.length === 0) {
    return { sent: 0, mailReady: mailReady(), note: "Saved. No signed-in customer has an email yet." };
  }
  if (!mailReady()) {
    return { sent: 0, mailReady: false, note: "Saved. Offer email is not set up, so customers were not emailed." };
  }
  let sent = 0;
  let failed = 0;
  for (const email of people) {
    try {
      await sendShopMail(email, subject, html);
      sent += 1;
    } catch {
      failed += 1;
    }
  }
  if (sent === 0) return { sent: 0, mailReady: true, note: "Saved. The customer email did not send." };
  if (failed > 0) return { sent, mailReady: true, note: `Emailed ${sent} of ${people.length} customers.` };
  return { sent, mailReady: true, note: "Customers were emailed." };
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

export async function emailCoupon(coupon: { code: string; off: number }, updated: boolean, customers: string[] = []): Promise<MailResult> {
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
    customers,
  );
  if (result.sent > 0 && result.note === "Customers were emailed.") rememberCoupon(coupon.code, coupon.off);
  return result;
}

export async function emailDeal(deal: DealNote, updated: boolean, customers: string[] = []): Promise<MailResult> {
  const subject = updated ? `Updated mini.wraps offer: ${deal.title}` : `New mini.wraps offer: ${deal.title}`;
  const lead = updated ? "An offer was updated at mini.wraps." : "A new offer is ready at mini.wraps.";
  const result = await sendToSubscribers(readStore(), subject, `<p>${lead}</p>${dealBlocks([deal])}${offerFooter()}`, customers);
  if (result.sent > 0 && result.note === "Customers were emailed.") rememberDeal(deal.id);
  return result;
}

export async function announceNewOffers(customers: string[] = []) {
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
  if ((fresh.length === 0 && pendingCoupons.length === 0) || audience(store, customers).length === 0) {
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
      customers,
    );
    if (result.note === "Customers were emailed.") {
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
      customers,
    );
    if (result.note === "Customers were emailed.") {
      for (const deal of notes) rememberDeal(deal.id);
      sent = result.sent;
    }
  }

  return { sent, deals: fresh.length, mailReady: true };
}
