import { DatabaseSync } from "node:sqlite";
import { COUPONS, type Coupon } from "../src/data/coupons.js";
import { DEALS, type Deal, type DealStep } from "../src/data/deals.js";
import { getDb } from "./db.js";

export type StoredCoupon = Coupon & { active: boolean };

export type DealDraft = {
  id?: string;
  title?: string;
  badge?: string;
  summary?: string;
  description?: string;
  price?: number;
  oldPrice?: number;
  validUntil?: string;
  notice?: string;
  category?: string;
  imageUrl?: string;
  includes?: string[];
  terms?: string[];
  visible?: boolean;
  copyFrom?: string;
};

function lines(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item).trim()).filter(Boolean).slice(0, 20);
}

function rupees(amount: number) {
  return `Rs. ${amount.toLocaleString("en-US")}`;
}

function slug(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

function readDeal(payload: string): Deal | null {
  try {
    const deal = JSON.parse(payload) as Deal;
    if (!deal || typeof deal.id !== "string" || typeof deal.title !== "string") return null;
    if (!Array.isArray(deal.steps)) deal.steps = [];
    if (!Array.isArray(deal.images)) deal.images = [];
    if (!Array.isArray(deal.includes)) deal.includes = [];
    return deal;
  } catch {
    return null;
  }
}

type DealRow = { id: string; visible: number; sort: number; payload: string };

function dealRows(where = "") {
  return getDb().prepare(`SELECT id, visible, sort, payload FROM deals ${where} ORDER BY sort ASC, title ASC`).all() as DealRow[];
}

export function seedOffers(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS coupons (
      code TEXT PRIMARY KEY,
      off REAL NOT NULL,
      active INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS deals (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      visible INTEGER NOT NULL,
      sort INTEGER NOT NULL,
      payload TEXT NOT NULL
    );
  `);
  const coupons = db.prepare("SELECT COUNT(*) AS n FROM coupons").get() as { n: number };
  if (coupons.n === 0) {
    const insert = db.prepare("INSERT INTO coupons (code, off, active) VALUES (?, ?, 1)");
    for (const coupon of COUPONS) insert.run(coupon.code.toUpperCase(), coupon.off);
  }
  const deals = db.prepare("SELECT COUNT(*) AS n FROM deals").get() as { n: number };
  if (deals.n === 0) {
    const insert = db.prepare("INSERT INTO deals (id, title, visible, sort, payload) VALUES (?, ?, 1, ?, ?)");
    DEALS.forEach((deal, index) => insert.run(deal.id, deal.title, index, JSON.stringify(deal)));
  }
}

export function lookupCoupon(code: string): Coupon | null {
  const typed = code.trim().toUpperCase();
  if (!typed) return null;
  const row = getDb().prepare("SELECT code, off, active FROM coupons WHERE code = ?").get(typed) as
    | { code: string; off: number; active: number }
    | undefined;
  if (!row || row.active !== 1) return null;
  return { code: row.code, off: row.off };
}

export function listCoupons(): StoredCoupon[] {
  const rows = getDb().prepare("SELECT code, off, active FROM coupons ORDER BY code ASC").all() as Array<{
    code: string;
    off: number;
    active: number;
  }>;
  return rows.map((row) => ({ code: row.code, off: row.off, active: row.active === 1 }));
}

export function saveCoupon(input: { code?: string; percent?: number; active?: boolean }): { coupon: StoredCoupon; announce: "new" | "updated" | null } | { error: string } {
  const code = input.code?.trim().toUpperCase() ?? "";
  if (!/^[A-Z0-9]{3,16}$/.test(code)) return { error: "Use 3 to 16 letters or numbers for the code." };
  const percent = Math.round(Number(input.percent));
  if (!Number.isFinite(percent) || percent < 1 || percent > 100) return { error: "Enter a discount from 1 to 100 percent." };
  const active = input.active === false ? 0 : 1;
  const previous = getDb().prepare("SELECT off, active FROM coupons WHERE code = ?").get(code) as { off: number; active: number } | undefined;
  getDb()
    .prepare(
      `INSERT INTO coupons (code, off, active) VALUES (?, ?, ?)
       ON CONFLICT(code) DO UPDATE SET off = excluded.off, active = excluded.active`,
    )
    .run(code, percent / 100, active);
  const coupon = { code, off: percent / 100, active: active === 1 };
  let announce: "new" | "updated" | null = null;
  if (coupon.active) {
    if (!previous) announce = "new";
    else if (previous.active !== 1 || previous.off !== coupon.off) announce = "updated";
  }
  return { coupon, announce };
}

export function deleteCoupon(code: string): { ok: true } | { error: string } {
  const typed = code.trim().toUpperCase();
  const result = getDb().prepare("DELETE FROM coupons WHERE code = ?").run(typed);
  if (result.changes !== 1) return { error: "That coupon code is not on the desk." };
  return { ok: true };
}

export function listVisibleDeals(): Deal[] {
  return dealRows("WHERE visible = 1")
    .map((row) => readDeal(row.payload))
    .filter((deal): deal is Deal => Boolean(deal));
}

export function listAdminDeals(): Array<Deal & { visible: boolean }> {
  return dealRows()
    .map((row) => {
      const deal = readDeal(row.payload);
      if (!deal) return null;
      return { ...deal, visible: row.visible === 1 };
    })
    .filter((deal): deal is Deal & { visible: boolean } => Boolean(deal));
}

function stepsFrom(copyFrom: string | undefined, current: DealStep[] | undefined): DealStep[] | { error: string } {
  if (!copyFrom) return current ?? [];
  const row = getDb().prepare("SELECT payload FROM deals WHERE id = ?").get(copyFrom) as { payload: string } | undefined;
  const source = row ? readDeal(row.payload) : null;
  if (!source) return { error: "Choose an existing offer to copy the customer questions from." };
  return source.steps;
}

function offerKey(deal: Deal) {
  return JSON.stringify({
    title: deal.title,
    badge: deal.badge,
    summary: deal.summary,
    description: deal.description,
    price: deal.price,
    oldPrice: deal.oldPrice ?? "",
    notice: deal.notice ?? "",
    category: deal.category ?? "",
    image: deal.images[0] ?? "",
    includes: deal.includes,
    terms: deal.terms ?? [],
    validUntil: deal.validUntil ?? "",
  });
}

export function saveDeal(input: DealDraft): { deal: Deal & { visible: boolean }; announce: "new" | "updated" | null } | { error: string } {
  const title = input.title?.trim() ?? "";
  const badge = input.badge?.trim() ?? "";
  const summary = input.summary?.trim() ?? "";
  const description = input.description?.trim() ?? "";
  const price = Math.round(Number(input.price));
  const oldPrice = input.oldPrice == null || input.oldPrice === 0 ? undefined : Math.round(Number(input.oldPrice));
  const imageUrl = input.imageUrl?.trim() ?? "";
  if (!title) return { error: "Give the offer a name." };
  if (!badge) return { error: "Add a short badge, such as 10% OFF." };
  if (!summary) return { error: "Add a short summary." };
  if (!description) return { error: "Add a description." };
  if (!Number.isFinite(price) || price < 1) return { error: "Enter the offer price in rupees." };
  if (oldPrice != null && (!Number.isFinite(oldPrice) || oldPrice <= price)) return { error: "The old price should be higher than the offer price." };
  if (!imageUrl.startsWith("/") && !imageUrl.startsWith("http://") && !imageUrl.startsWith("https://")) {
    return { error: "Add an image path from the shop, or a full image link." };
  }

  const existingId = input.id?.trim() ?? "";
  const existing = existingId
    ? (getDb().prepare("SELECT id, sort, visible, payload FROM deals WHERE id = ?").get(existingId) as
        | { id: string; sort: number; visible: number; payload: string }
        | undefined)
    : undefined;
  if (existingId && !existing) return { error: "That offer is no longer on the desk." };

  const current = existing ? readDeal(existing.payload) : null;
  const copied = stepsFrom(existing ? undefined : input.copyFrom?.trim() || undefined, current?.steps);
  if ("error" in copied) return copied;

  const id = existing?.id ?? slug(title);
  if (!id) return { error: "Give the offer a name." };
  if (!existing && getDb().prepare("SELECT id FROM deals WHERE id = ?").get(id)) {
    return { error: "An offer with this name already exists. Change the name slightly." };
  }

  const images = current && current.images[0] === imageUrl ? current.images : [imageUrl];
  const deal: Deal = {
    id,
    title,
    badge,
    summary,
    description,
    images,
    includes: lines(input.includes),
    price: rupees(price),
    oldPrice: oldPrice ? rupees(oldPrice) : undefined,
    validUntil: input.validUntil?.trim() || undefined,
    terms: lines(input.terms),
    notice: input.notice?.trim() || undefined,
    category: input.category?.trim() || undefined,
    steps: copied,
  };
  const visible = input.visible === false ? 0 : 1;
  if (existing) {
    getDb()
      .prepare("UPDATE deals SET title = ?, visible = ?, payload = ? WHERE id = ?")
      .run(title, visible, JSON.stringify(deal), id);
  } else {
    const lowest = getDb().prepare("SELECT MIN(sort) AS n FROM deals").get() as { n: number | null };
    const sort = lowest.n == null ? 0 : lowest.n - 1;
    getDb()
      .prepare("INSERT INTO deals (id, title, visible, sort, payload) VALUES (?, ?, ?, ?, ?)")
      .run(id, title, visible, sort, JSON.stringify(deal));
  }
  const shown = visible === 1;
  const wasShown = existing?.visible === 1;
  const changed = !current || offerKey(current) !== offerKey(deal);
  const announce: "new" | "updated" | null = shown && (!wasShown || changed) ? (wasShown ? "updated" : "new") : null;
  return { deal: { ...deal, visible: shown }, announce };
}

export function setDealArchived(id: string, archived: boolean): { id: string; visible: boolean } | { error: string } {
  const typed = id.trim();
  const result = getDb().prepare("UPDATE deals SET visible = ? WHERE id = ?").run(archived ? 0 : 1, typed);
  if (result.changes !== 1) return { error: "That offer is not on the desk." };
  return { id: typed, visible: !archived };
}

export function deleteDeal(id: string): { ok: true } | { error: string } {
  const result = getDb().prepare("DELETE FROM deals WHERE id = ?").run(id.trim());
  if (result.changes !== 1) return { error: "That offer is not on the desk." };
  return { ok: true };
}
