import { createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { couponAmount } from "../src/data/coupons.js";
import { postalCodeError } from "../src/lib/postal.js";
import { CATEGORIES, PRODUCTS, shippingFor, type Product } from "../src/data/products.js";
import { lookupCoupon, seedOffers } from "./offers.js";
import { addSubscriber, canSendMail, isMailbox, sendShopMail } from "./offerMail.js";
import { ownerPasswordSeed } from "./ownerSeed.js";

const DEFAULT_STOCK = 10;

export type Role = "customer" | "admin";

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  hasPassword: boolean;
  provider: "password" | "google";
  avatarUri?: string;
};

export type CatalogProduct = Product & { stock: number };

export type StoredOrderItem = {
  id: string;
  productId?: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
  customDetails?: Record<string, unknown>;
};

export type StoredOrder = {
  id: string;
  items: StoredOrderItem[];
  subtotal: number;
  shipping: number;
  discount: number;
  couponCode?: string;
  total: number;
  paymentMethod: string;
  paymentProof?: string;
  deliveryName: string;
  deliveryEmail?: string;
  deliveryPhone: string;
  deliveryAddress: string;
  deliveryCity?: string;
  deliveryPostalCode?: string;
  placedAt: string;
  status: "confirmed" | "processing" | "delivered" | "cancelled" | "refunded";
};

type UserRow = {
  id: string;
  name: string;
  email: string;
  password_hash: string | null;
  password_salt: string | null;
  role: string;
  provider: string;
  avatar_uri: string | null;
  email_verified?: number | null;
};

let database: DatabaseSync | undefined;

function databaseFile() {
  if (process.env.VERCEL) return path.join("/tmp", "miniwraps.sqlite");
  const dir = path.join(process.cwd(), "data");
  mkdirSync(dir, { recursive: true });
  return path.join(dir, "miniwraps.sqlite");
}

const DESK_EMAIL = "manihameeral@gmail.com";

export function adminEmail() {
  return (process.env.ADMIN_EMAIL || process.env.ORDER_NOTIFY_EMAIL || DESK_EMAIL).trim().toLowerCase();
}

function openDatabase() {
  const db = new DatabaseSync(databaseFile());
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT,
      password_salt TEXT,
      role TEXT NOT NULL,
      provider TEXT NOT NULL,
      google_sub TEXT,
      avatar_uri TEXT,
      email_verified INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS email_codes (
      email TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      price INTEGER NOT NULL,
      stock INTEGER NOT NULL,
      image_url TEXT NOT NULL,
      payload TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_email TEXT NOT NULL,
      subtotal INTEGER NOT NULL,
      shipping INTEGER NOT NULL,
      discount INTEGER NOT NULL,
      coupon_code TEXT,
      total INTEGER NOT NULL,
      payment_method TEXT NOT NULL,
      payment_proof TEXT,
      delivery_name TEXT NOT NULL,
      delivery_email TEXT,
      delivery_phone TEXT NOT NULL,
      delivery_address TEXT NOT NULL,
      delivery_city TEXT,
      delivery_postal_code TEXT,
      placed_at TEXT NOT NULL,
      status TEXT NOT NULL,
      items_json TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS order_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS custom_drafts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      details_json TEXT NOT NULL,
      price INTEGER,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL,
      priced_at TEXT,
      shop_note TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    DROP TABLE IF EXISTS chat_questions;
  `);
  const userColumns = db.prepare("PRAGMA table_info(users)").all() as Array<{ name: string }>;
  if (!userColumns.some((column) => column.name === "email_verified")) {
    db.exec("ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 1");
  }
  const draftColumns = db.prepare("PRAGMA table_info(custom_drafts)").all() as Array<{ name: string }>;
  if (!draftColumns.some((column) => column.name === "shop_note")) {
    db.exec("ALTER TABLE custom_drafts ADD COLUMN shop_note TEXT");
  }
  const count = db.prepare("SELECT COUNT(*) AS n FROM products").get() as { n: number };
  if (count.n === 0) {
    const insert = db.prepare(
      `INSERT INTO products (id, name, category, price, stock, image_url, payload)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    db.exec("BEGIN");
    for (const product of PRODUCTS) {
      insert.run(
        product.id,
        product.name,
        product.category,
        product.price,
        DEFAULT_STOCK,
        product.imageUrl,
        JSON.stringify(product),
      );
    }
    db.exec("COMMIT");
  }
  repairProductNames(db);
  seedOffers(db);
  ensureOwnerAccount(db);
  return db;
}

function sessionSecret() {
  return process.env.AUTH_SECRET || process.env.RESEND_API_KEY || process.env.GEMINI_API_KEY || ownerPasswordSeed.salt || "miniwraps-desk";
}

type SessionClaims = { id: string; email: string; name: string; role: Role; exp: number };

function signSession(user: PublicUser) {
  const secret = sessionSecret();
  if (!secret) return "";
  const body = Buffer.from(
    JSON.stringify({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      exp: Date.now() + 30 * 24 * 60 * 60 * 1000,
    } satisfies SessionClaims),
  ).toString("base64url");
  const sig = createHmac("sha256", secret).update(body).digest("base64url");
  return `mw1.${body}.${sig}`;
}

function readSessionClaims(token: string): SessionClaims | null {
  const secret = sessionSecret();
  if (!secret || !token.startsWith("mw1.")) return null;
  const [, body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = createHmac("sha256", secret).update(body).digest("base64url");
  const actual = Buffer.from(sig);
  const wanted = Buffer.from(expected);
  if (actual.length !== wanted.length || !timingSafeEqual(actual, wanted)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString()) as Partial<SessionClaims>;
    if (!parsed.id || !parsed.email || !parsed.name || typeof parsed.exp !== "number" || parsed.exp < Date.now()) return null;
    const email = parsed.email.trim().toLowerCase();
    const role: Role = email === adminEmail() || email === DESK_EMAIL ? "admin" : "customer";
    return { id: parsed.id, email, name: parsed.name, role, exp: parsed.exp };
  } catch {
    return null;
  }
}

function ensureSignedUser(claims: SessionClaims) {
  if (findUserByEmail(claims.email)) return;
  const taken = getDb().prepare("SELECT id FROM users WHERE id = ?").get(claims.id);
  if (taken) return;
  getDb()
    .prepare(
      `INSERT INTO users (id, name, email, role, provider, email_verified, created_at)
       VALUES (?, ?, ?, ?, 'password', 1, ?)`,
    )
    .run(claims.id, claims.name, claims.email, claims.role, new Date().toISOString());
}

function ensureOwnerAccount(db: DatabaseSync) {
  const emails = [...new Set([adminEmail(), DESK_EMAIL])];
  emails.forEach((email, index) => {
    const existing = db.prepare("SELECT id, password_hash FROM users WHERE email = ?").get(email) as
      | { id: string; password_hash: string | null }
      | undefined;
    if (existing) {
      db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(existing.id);
      if (ownerPasswordSeed.hash && ownerPasswordSeed.salt && existing.password_hash !== ownerPasswordSeed.hash) {
        db.prepare(
          "UPDATE users SET password_hash = ?, password_salt = ?, provider = 'password', email_verified = 1 WHERE id = ?",
        ).run(ownerPasswordSeed.hash, ownerPasswordSeed.salt, existing.id);
      }
      return;
    }
    db.prepare(
      `INSERT OR IGNORE INTO users (
        id, name, email, password_hash, password_salt, role, provider, email_verified, created_at
      ) VALUES (?, 'mini.wraps', ?, ?, ?, 'admin', 'password', 1, ?)`,
    ).run(
      index === 0 ? "user-owner" : `user-owner-${index}`,
      email,
      ownerPasswordSeed.hash || null,
      ownerPasswordSeed.salt || null,
      new Date().toISOString(),
    );
  });
}

const PRODUCT_NAME_FIXES: Record<string, string> = {
  "Personalized Hijab's Bundle": "Personalized Hijab Bundle",
  "FLoral Engagement Duo Baskets": "Floral Engagement Duo Baskets",
  "Premium Chocolate's Bouquet": "Premium Chocolates Bouquet",
  "Classic Chocolate's & Rose Bouquet": "Classic Chocolates & Rose Bouquet",
  "Personalised Chocolate's Bouquet": "Personalised Chocolates Bouquet",
  "Chocolate's Bouquet": "Chocolates Bouquet",
  "Custom Wedding Favour's": "Custom Wedding Favours",
};

function repairProductNames(db: DatabaseSync) {
  const rows = db.prepare("SELECT id, name, payload FROM products").all() as Array<{
    id: string;
    name: string;
    payload: string;
  }>;
  const update = db.prepare("UPDATE products SET name = ?, payload = ? WHERE id = ?");
  for (const row of rows) {
    let payload: Product;
    try {
      payload = JSON.parse(row.payload) as Product;
    } catch {
      continue;
    }
    const trimmed = row.name.trim();
    const name = PRODUCT_NAME_FIXES[trimmed] ?? PRODUCT_NAME_FIXES[row.name] ?? trimmed;
    const archiveStub = row.id === "bk12" && !String(payload.description ?? "").trim();
    if (name === row.name && !archiveStub) continue;
    payload.name = name;
    if (archiveStub) payload.archived = true;
    update.run(name, JSON.stringify(payload), row.id);
  }
}

export function getDb() {
  if (!database) database = openDatabase();
  return database;
}

function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return { salt, hash };
}

function passwordMatches(password: string, salt: string, hash: string) {
  const actual = scryptSync(password, salt, 32);
  const expected = Buffer.from(hash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function asRole(value: string): Role {
  return value === "admin" ? "admin" : "customer";
}

function publicUser(row: UserRow): PublicUser {
  const role = row.email === adminEmail() || row.email === DESK_EMAIL ? "admin" : asRole(row.role);
  if (role !== row.role) {
    getDb().prepare("UPDATE users SET role = ? WHERE id = ?").run(role, row.id);
  }
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role,
    hasPassword: Boolean(row.password_hash),
    provider: row.provider === "google" ? "google" : "password",
    avatarUri: row.avatar_uri || undefined,
  };
}

function findUserByEmail(email: string) {
  return getDb().prepare("SELECT * FROM users WHERE email = ?").get(email) as UserRow | undefined;
}

async function sendLoginCode(email: string): Promise<{ ok: true } | { error: string }> {
  const mailbox = isMailbox(email);
  if (!mailbox) return { error: "Use a real email address you can open." };
  if (!canSendMail()) return { error: "We could not email that address right now. Try again in a moment." };
  const code = String(randomInt(100000, 1000000));
  const expires = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  getDb()
    .prepare(
      `INSERT INTO email_codes (email, code, expires_at) VALUES (?, ?, ?)
       ON CONFLICT(email) DO UPDATE SET code = excluded.code, expires_at = excluded.expires_at`,
    )
    .run(mailbox, code, expires);
  try {
    await sendShopMail(
      mailbox,
      "Your mini.wraps sign-in code",
      `<p>Your mini.wraps code is <strong>${code}</strong>. It expires in 15 minutes.</p><p>The password you chose is only for this shop. It is not your email password.</p>`,
    );
  } catch {
    return { error: "We could not email that address. Use an inbox you can open." };
  }
  return { ok: true };
}

export async function signupAccount(
  name: string,
  email: string,
  password: string,
): Promise<{ user: PublicUser; token: string } | { needsCode: true; email: string } | { error: string }> {
  const trimmed = name.trim();
  const normalized = isMailbox(email);
  if (trimmed.length < 2) return { error: "Enter your name." };
  if (!normalized) return { error: "Use an email address you can open." };
  if (password.length < 6) return { error: "Password must be at least 6 characters." };
  const existing = findUserByEmail(normalized);
  if (existing?.password_hash) return { error: "An account with this email already exists. Sign in." };
  if (existing) return { error: "This email already uses Google. Continue with Google." };
  const hashed = hashPassword(password);
  const id = `user-${randomBytes(8).toString("hex")}`;
  const role = normalized === adminEmail() ? "admin" : "customer";
  getDb()
    .prepare(
      `INSERT INTO users (id, name, email, password_hash, password_salt, role, provider, email_verified, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'password', 1, ?)`,
    )
    .run(id, trimmed, normalized, hashed.hash, hashed.salt, role, new Date().toISOString());
  addSubscriber(normalized);
  const user = findUserByEmail(normalized);
  if (!user) return { error: "Could not create the account." };
  return { user: publicUser(user), token: openSession(user.id) };
}

export async function loginAccount(
  email: string,
  password: string,
): Promise<{ user: PublicUser; token: string } | { needsCode: true; email: string } | { error: string }> {
  const normalized = isMailbox(email);
  if (!normalized) return { error: "Use the real email address on your account." };
  const user = findUserByEmail(normalized);
  if (normalized === adminEmail() && !user?.password_hash) {
    return { error: "Set a shop password for the live server." };
  }
  if (user && !user.password_hash) return { error: "This account uses Google. Continue with Google." };
  if (!user?.password_hash || !user.password_salt || !passwordMatches(password, user.password_salt, user.password_hash)) {
    return { error: "Invalid email or password." };
  }
  if (!user.email_verified) {
    const sent = await sendLoginCode(user.email);
    if ("error" in sent) return sent;
    return { needsCode: true, email: user.email };
  }
  addSubscriber(user.email);
  return { user: publicUser(user), token: openSession(user.id) };
}

export async function beginOwnerPasswordReset(email: string): Promise<{ ok: true } | { error: string }> {
  const normalized = isMailbox(email);
  if (!normalized || normalized !== adminEmail()) return { error: "Only the shop owner can open this desk." };
  if (!findUserByEmail(normalized)) return { error: "That shop account is not on this server yet." };
  return sendLoginCode(normalized);
}

export function saveOwnerPassword(
  email: string,
  code: string,
  password: string,
): { user: PublicUser; token: string } | { error: string } {
  const normalized = isMailbox(email);
  const entered = code.trim();
  if (!normalized || normalized !== adminEmail()) return { error: "Only the shop owner can open this desk." };
  if (!/^\d{6}$/.test(entered)) return { error: "Enter the 6-digit code from your email." };
  if (password.length < 6) return { error: "Password must be at least 6 characters." };
  const row = getDb()
    .prepare("SELECT code, expires_at FROM email_codes WHERE email = ?")
    .get(normalized) as { code: string; expires_at: string } | undefined;
  if (!row || row.code !== entered || new Date(row.expires_at).getTime() < Date.now()) {
    return { error: "That code is not right, or it has expired." };
  }
  const user = findUserByEmail(normalized);
  if (!user) return { error: "That shop account is not on this server yet." };
  const hashed = hashPassword(password);
  getDb()
    .prepare(
      "UPDATE users SET password_hash = ?, password_salt = ?, provider = 'password', email_verified = 1, role = 'admin' WHERE id = ?",
    )
    .run(hashed.hash, hashed.salt, user.id);
  getDb().prepare("DELETE FROM email_codes WHERE email = ?").run(normalized);
  addSubscriber(normalized);
  const saved = findUserByEmail(normalized);
  if (!saved) return { error: "Could not save the password." };
  return { user: publicUser(saved), token: openSession(saved.id) };
}

export function verifyEmailCode(
  email: string,
  code: string,
): { user: PublicUser; token: string } | { error: string } {
  const normalized = isMailbox(email);
  const entered = code.trim();
  if (!normalized || !/^\d{6}$/.test(entered)) return { error: "Enter the 6-digit code from your email." };
  const row = getDb()
    .prepare("SELECT code, expires_at FROM email_codes WHERE email = ?")
    .get(normalized) as { code: string; expires_at: string } | undefined;
  if (!row || row.code !== entered || new Date(row.expires_at).getTime() < Date.now()) {
    return { error: "That code is not right, or it has expired." };
  }
  const user = findUserByEmail(normalized);
  if (!user) return { error: "Create an account with this email first." };
  getDb().prepare("UPDATE users SET email_verified = 1 WHERE id = ?").run(user.id);
  getDb().prepare("DELETE FROM email_codes WHERE email = ?").run(normalized);
  addSubscriber(normalized);
  const saved = findUserByEmail(normalized);
  if (!saved) return { error: "Could not open the account." };
  return { user: publicUser(saved), token: openSession(saved.id) };
}

export async function loginGoogle(accessToken: string): Promise<{ user: PublicUser; token: string } | { error: string }> {
  const token = accessToken.trim();
  if (!token) return { error: "Sign in with Google to continue." };
  let profile: { sub?: string; email?: string; email_verified?: boolean | string; name?: string; picture?: string };
  try {
    const response = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return { error: "Google did not confirm this account. An email Google does not know cannot sign in." };
    profile = (await response.json()) as typeof profile;
  } catch {
    return { error: "Google could not be reached. Try again." };
  }
  const email = profile.email?.trim().toLowerCase() ?? "";
  const verified = profile.email_verified === true || profile.email_verified === "true";
  if (!email || !profile.sub || !verified || !isMailbox(email)) {
    return { error: "Google did not confirm this email. An address that does not exist on Google cannot sign in." };
  }
  const existing = getDb()
    .prepare("SELECT * FROM users WHERE google_sub = ? OR email = ?")
    .get(profile.sub, email) as UserRow | undefined;
  if (!existing) {
    const id = `user-${randomBytes(8).toString("hex")}`;
    const role = email === adminEmail() ? "admin" : "customer";
    getDb()
      .prepare(
        `INSERT INTO users (id, name, email, role, provider, google_sub, avatar_uri, email_verified, created_at)
         VALUES (?, ?, ?, ?, 'google', ?, ?, 1, ?)`,
      )
      .run(
        id,
        profile.name?.trim() || email.split("@")[0],
        email,
        role,
        profile.sub,
        profile.picture ?? null,
        new Date().toISOString(),
      );
  } else {
    getDb()
      .prepare(
        `UPDATE users
         SET email = ?, name = ?, provider = 'google', google_sub = ?, avatar_uri = COALESCE(avatar_uri, ?), email_verified = 1
         WHERE id = ?`,
      )
      .run(email, existing.name || profile.name?.trim() || email, profile.sub, profile.picture ?? null, existing.id);
  }
  const user = findUserByEmail(email);
  if (!user) return { error: "Could not sign in with Google." };
  if (isMailbox(email)) addSubscriber(email);
  return { user: publicUser(user), token: openSession(user.id) };
}

export function signedInEmails() {
  const rows = getDb()
    .prepare("SELECT email FROM users WHERE email_verified = 1 AND (provider = 'google' OR google_sub IS NOT NULL OR password_hash IS NOT NULL)")
    .all() as Array<{ email: string }>;
  return rows.map((row) => row.email);
}

function openSession(userId: string) {
  const row = getDb().prepare("SELECT * FROM users WHERE id = ?").get(userId) as UserRow | undefined;
  const signed = row ? signSession(publicUser(row)) : "";
  const token = signed || randomBytes(32).toString("hex");
  getDb()
    .prepare("INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)")
    .run(token, userId, new Date().toISOString());
  return token;
}

export function userForToken(token: string): PublicUser | null {
  const row = userRowForToken(token);
  return row ? publicUser(row) : null;
}

export function endSession(token: string) {
  if (!token) return;
  getDb().prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

export function changeAccountPassword(token: string, current: string, next: string): { user: PublicUser } | { error: string } {
  const user = userRowForToken(token);
  if (!user) return { error: "Not logged in." };
  if (!user.password_hash || !user.password_salt) return { error: "This account uses Google." };
  if (!passwordMatches(current, user.password_salt, user.password_hash)) return { error: "Current password is incorrect." };
  if (next.length < 6) return { error: "New password must be at least 6 characters." };
  const hashed = hashPassword(next);
  getDb()
    .prepare("UPDATE users SET password_hash = ?, password_salt = ?, provider = 'password' WHERE id = ?")
    .run(hashed.hash, hashed.salt, user.id);
  const updated = findUserByEmail(user.email);
  if (!updated) return { error: "Could not update the password." };
  return { user: publicUser(updated) };
}

export function changeAvatar(token: string, uri: string): { user: PublicUser } | { error: string } {
  const user = userRowForToken(token);
  if (!user) return { error: "Not logged in." };
  if (!uri.startsWith("data:image/") || uri.length > 700_000) return { error: "Could not use that photo." };
  getDb().prepare("UPDATE users SET avatar_uri = ? WHERE id = ?").run(uri, user.id);
  const updated = findUserByEmail(user.email);
  if (!updated) return { error: "Could not use that photo." };
  return { user: publicUser(updated) };
}

function userRowForToken(token: string) {
  if (!token) return undefined;
  const claims = readSessionClaims(token);
  if (claims) {
    ensureSignedUser(claims);
    return findUserByEmail(claims.email);
  }
  return getDb()
    .prepare(
      `SELECT users.* FROM sessions
       JOIN users ON users.id = sessions.user_id
       WHERE sessions.token = ?`,
    )
    .get(token) as UserRow | undefined;
}

export function listProducts(): CatalogProduct[] {
  const rows = getDb()
    .prepare("SELECT id, name, category, price, stock, image_url, payload FROM products ORDER BY name")
    .all() as Array<{
    id: string;
    name: string;
    category: Product["category"];
    price: number;
    stock: number;
    image_url: string;
    payload: string;
  }>;
  return rows.flatMap((row) => {
    const payload = JSON.parse(row.payload) as Product;
    if (payload.archived) return [];
    return [{
      ...payload,
      id: row.id,
      name: row.name,
      category: row.category,
      price: row.price,
      imageUrl: row.image_url,
      stock: row.stock,
    }];
  });
}

function readAdminProduct(row: {
  id: string;
  name: string;
  category: Product["category"];
  price: number;
  stock: number;
  image_url: string;
  payload: string;
}): CatalogProduct {
  const payload = JSON.parse(row.payload) as Product;
  return {
    ...payload,
    id: row.id,
    name: row.name,
    category: row.category,
    price: row.price,
    imageUrl: row.image_url,
    stock: row.stock,
    archived: Boolean(payload.archived),
  };
}

export function listAdminProducts(token: string): { products: CatalogProduct[] } | { error: string; status: 401 | 403 } {
  const gate = requireAdmin(token);
  if ("error" in gate) return gate;
  const rows = getDb()
    .prepare("SELECT id, name, category, price, stock, image_url, payload FROM products ORDER BY name")
    .all() as Array<{
    id: string;
    name: string;
    category: Product["category"];
    price: number;
    stock: number;
    image_url: string;
    payload: string;
  }>;
  return { products: rows.map(readAdminProduct) };
}

function readOrder(row: {
  id: string;
  subtotal: number;
  shipping: number;
  discount: number;
  coupon_code: string | null;
  total: number;
  payment_method: string;
  payment_proof: string | null;
  delivery_name: string;
  delivery_email: string | null;
  delivery_phone: string;
  delivery_address: string;
  delivery_city: string | null;
  delivery_postal_code: string | null;
  placed_at: string;
  status: StoredOrder["status"];
  items_json: string;
}): StoredOrder {
  return {
    id: row.id,
    items: JSON.parse(row.items_json) as StoredOrderItem[],
    subtotal: row.subtotal,
    shipping: row.shipping,
    discount: row.discount,
    couponCode: row.coupon_code || undefined,
    total: row.total,
    paymentMethod: row.payment_method,
    paymentProof: row.payment_proof || undefined,
    deliveryName: row.delivery_name,
    deliveryEmail: row.delivery_email || undefined,
    deliveryPhone: row.delivery_phone,
    deliveryAddress: row.delivery_address,
    deliveryCity: row.delivery_city || undefined,
    deliveryPostalCode: row.delivery_postal_code || undefined,
    placedAt: row.placed_at,
    status: row.status,
  };
}

const ORDER_COLUMNS = `id, subtotal, shipping, discount, coupon_code, total, payment_method, payment_proof,
  delivery_name, delivery_email, delivery_phone, delivery_address, delivery_city, delivery_postal_code,
  placed_at, status, items_json`;

const STATUS_RANK: Record<string, number> = {
  processing: 0,
  confirmed: 1,
  delivered: 2,
  cancelled: 3,
  refunded: 4,
};

function accurateHistory(
  events: Array<{ status: string; createdAt: string }>,
  current: string,
): Array<{ status: StoredOrder["status"]; createdAt: string }> {
  const currentRank = STATUS_RANK[current] ?? 0;
  const kept = new Map<string, string>();
  for (const event of [...events].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    const rank = STATUS_RANK[event.status];
    if (rank === undefined) continue;
    if ((rank < currentRank || event.status === current) && !kept.has(event.status)) {
      kept.set(event.status, event.createdAt);
    }
  }
  if (!kept.has(current)) kept.set(current, new Date().toISOString());
  return [...kept.entries()]
    .map(([status, createdAt]) => ({ status: status as StoredOrder["status"], createdAt }))
    .sort((a, b) => (STATUS_RANK[a.status] ?? 0) - (STATUS_RANK[b.status] ?? 0));
}

function storeHistory(orderId: string, history: Array<{ status: string; createdAt: string }>) {
  const db = getDb();
  const insert = db.prepare("INSERT INTO order_events (order_id, status, created_at) VALUES (?, ?, ?)");
  db.prepare("DELETE FROM order_events WHERE order_id = ?").run(orderId);
  for (const event of history) insert.run(orderId, event.status, event.createdAt);
}

function historyFor(
  orderId: string,
  current: string,
  events: Array<{ status: string; createdAt: string }>,
) {
  const history = accurateHistory(events, current);
  const signature = (rows: Array<{ status: string; createdAt: string }>) =>
    [...rows]
      .sort((a, b) => (STATUS_RANK[a.status] ?? 9) - (STATUS_RANK[b.status] ?? 9) || a.createdAt.localeCompare(b.createdAt))
      .map((event) => `${event.status}|${event.createdAt}`)
      .join("\n");
  if (signature(events) !== signature(history)) storeHistory(orderId, history);
  return history;
}

export function listOrdersForUser(userId: string): Array<StoredOrder & { history: Array<{ status: StoredOrder["status"]; createdAt: string }> }> {
  const rows = getDb()
    .prepare(`SELECT ${ORDER_COLUMNS} FROM orders WHERE user_id = ? ORDER BY placed_at DESC`)
    .all(userId) as Parameters<typeof readOrder>[0][];
  const orders = rows.map(readOrder);
  if (orders.length === 0) return [];
  const events = getDb()
    .prepare(
      `SELECT order_id, status, created_at FROM order_events
       WHERE order_id IN (${orders.map(() => "?").join(",")})
       ORDER BY created_at ASC, id ASC`,
    )
    .all(...orders.map((order) => order.id)) as Array<{ order_id: string; status: StoredOrder["status"]; created_at: string }>;
  const grouped = new Map<string, Array<{ status: string; createdAt: string }>>();
  for (const event of events) {
    const list = grouped.get(event.order_id) ?? [];
    list.push({ status: event.status, createdAt: event.created_at });
    grouped.set(event.order_id, list);
  }
  return orders.map((order) => ({
    ...order,
    history: historyFor(order.id, order.status, grouped.get(order.id) ?? [{ status: order.status, createdAt: order.placedAt }]),
  }));
}

export function placeOrder(
  token: string,
  input: {
    id?: string;
    items?: StoredOrderItem[];
    couponCode?: string;
    paymentMethod?: string;
    paymentProof?: string;
    deliveryName?: string;
    deliveryEmail?: string;
    deliveryPhone?: string;
    deliveryAddress?: string;
    deliveryCity?: string;
    deliveryPostalCode?: string;
    placedAt?: string;
  },
): { order: StoredOrder } | { error: string } {
  const user = userRowForToken(token);
  if (!user) return { error: "Not logged in." };
  const items = Array.isArray(input.items) ? input.items : [];
  if (items.length === 0) return { error: "Your cart is empty." };
  const method = input.paymentMethod;
  if (method !== "jazzcash" && method !== "sadapay" && method !== "cod") return { error: "Choose a payment method." };
  if (!input.deliveryName?.trim() || !input.deliveryPhone?.trim() || !input.deliveryAddress?.trim()) {
    return { error: "Please fill in all delivery details." };
  }
  const postalError = postalCodeError(input.deliveryPostalCode, input.deliveryCity);
  if (postalError) return { error: postalError };

  const id = input.id?.startsWith("ORD-") ? input.id : `ORD-${Date.now()}`;
  const existing = getDb().prepare("SELECT user_id FROM orders WHERE id = ?").get(id) as { user_id: string } | undefined;
  if (existing) {
    if (existing.user_id !== user.id) return { error: "Could not place that order." };
    const saved = getDb().prepare(`SELECT ${ORDER_COLUMNS} FROM orders WHERE id = ?`).get(id) as Parameters<typeof readOrder>[0];
    return { order: readOrder(saved) };
  }

  const db = getDb();
  const productStmt = db.prepare("SELECT id, name, price, stock FROM products WHERE id = ?");
  const lines: StoredOrderItem[] = [];
  let subtotal = 0;
  for (const item of items) {
    const quantity = Math.max(1, Math.floor(Number(item.quantity) || 0));
    const productId = item.productId?.trim();
    if (productId) {
      const product = productStmt.get(productId) as { id: string; name: string; price: number; stock: number } | undefined;
      if (!product) return { error: "One of these gifts is no longer in the shop." };
      if (product.stock < quantity) return { error: `${product.name} has only ${product.stock} left.` };
      lines.push({
        id: String(item.id || product.id),
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity,
        imageUrl: item.imageUrl || "",
        customDetails: item.customDetails,
      });
      subtotal += product.price * quantity;
    } else {
      const price = Math.max(0, Math.round(Number(item.price) || 0));
      const name = item.name?.trim();
      if (!name) return { error: "One of these gifts is missing a name." };
      lines.push({
        id: String(item.id || `custom-${lines.length}`),
        name,
        price,
        quantity,
        imageUrl: item.imageUrl || "",
        customDetails: item.customDetails,
      });
      subtotal += price * quantity;
    }
  }

  const coupon = lookupCoupon(input.couponCode ?? "");
  const discount = Math.min(couponAmount(subtotal, coupon), subtotal);
  const shipping = shippingFor(subtotal);
  const total = subtotal - discount + shipping;
  const proof = input.paymentProof?.startsWith("data:image/") && input.paymentProof.length < 2_000_000
    ? input.paymentProof
    : undefined;
  const status = proof ? "processing" : "confirmed";
  const placedAt = input.placedAt || new Date().toISOString();

  const take = db.prepare("UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?");
  db.exec("BEGIN");
  try {
    for (const line of lines) {
      if (!line.productId) continue;
      const result = take.run(line.quantity, line.productId, line.quantity);
      if (result.changes !== 1) throw new Error(`${line.name} is out of stock.`);
    }
    db.prepare(
      `INSERT INTO orders (
        id, user_id, user_email, subtotal, shipping, discount, coupon_code, total, payment_method, payment_proof,
        delivery_name, delivery_email, delivery_phone, delivery_address, delivery_city, delivery_postal_code,
        placed_at, status, items_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      user.id,
      user.email,
      subtotal,
      shipping,
      discount,
      coupon?.code ?? null,
      total,
      method,
      proof ?? null,
      input.deliveryName.trim(),
      user.email,
      input.deliveryPhone.trim(),
      input.deliveryAddress.trim(),
      input.deliveryCity?.trim() || null,
      input.deliveryPostalCode?.trim() || null,
      placedAt,
      status,
      JSON.stringify(lines),
    );
    db.prepare("INSERT INTO order_events (order_id, status, created_at) VALUES (?, ?, ?)").run(id, status, placedAt);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    return { error: error instanceof Error ? error.message : "Could not place the order." };
  }

  const saved = db.prepare(`SELECT ${ORDER_COLUMNS} FROM orders WHERE id = ?`).get(id) as Parameters<typeof readOrder>[0];
  return { order: readOrder(saved) };
}

function requireAdmin(token: string): PublicUser | { error: string; status: 401 | 403 } {
  const user = userForToken(token);
  if (!user) return { error: "Not logged in.", status: 401 };
  if (user.role !== "admin") return { error: "The shop desk is only for the owner.", status: 403 };
  return user;
}

function asCategory(value: string): Product["category"] | null {
  return (CATEGORIES as string[]).includes(value) ? (value as Product["category"]) : null;
}

export function updateProduct(
  token: string,
  input: { id?: string; name?: string; category?: string; price?: number; stock?: number; description?: string; details?: string[] },
): { product: CatalogProduct } | { error: string; status?: 401 | 403 } {
  const gate = requireAdmin(token);
  if ("error" in gate) return gate;
  const id = input.id?.trim() ?? "";
  const row = getDb().prepare("SELECT payload FROM products WHERE id = ?").get(id) as { payload: string } | undefined;
  if (!row) return { error: "That gift is not in the shop." };
  const name = input.name?.trim() ?? "";
  const category = asCategory(input.category?.trim() ?? "");
  const price = Math.round(Number(input.price));
  const stock = Math.floor(Number(input.stock));
  if (!name) return { error: "Give the gift a name." };
  if (!category) return { error: "Choose a category." };
  const description = input.description?.trim() ?? "";
  if (!Number.isFinite(price) || price < 0) return { error: "Enter a valid price." };
  if (!Number.isFinite(stock) || stock < 0) return { error: "Enter a valid stock count." };
  if (!description) return { error: "Add a description." };
  const payload = JSON.parse(row.payload) as Product;
  payload.name = name;
  payload.category = category;
  payload.price = price;
  payload.description = description;
  if (Array.isArray(input.details)) {
    const details = input.details.map((item) => item.trim()).filter(Boolean).slice(0, 40);
    const current = payload.detailGroups?.length
      ? payload.detailGroups.flatMap((group) => group.items)
      : payload.details ?? [];
    if (details.join("\n") !== current.join("\n")) {
      payload.details = details;
      delete payload.detailGroups;
    }
  }
  getDb()
    .prepare("UPDATE products SET name = ?, category = ?, price = ?, stock = ?, payload = ? WHERE id = ?")
    .run(name, category, price, stock, JSON.stringify(payload), id);
  const saved = getDb().prepare("SELECT id, name, category, price, stock, image_url, payload FROM products WHERE id = ?").get(id) as
    | Parameters<typeof readAdminProduct>[0]
    | undefined;
  if (!saved) return { error: "That gift is not in the shop." };
  return { product: readAdminProduct(saved) };
}

export function createProduct(
  token: string,
  input: { name?: string; category?: string; price?: number; stock?: number; description?: string; details?: string[] },
): { product: CatalogProduct } | { error: string; status?: 401 | 403 } {
  const gate = requireAdmin(token);
  if ("error" in gate) return gate;
  const name = input.name?.trim() ?? "";
  const category = asCategory(input.category?.trim() ?? "");
  const price = Math.round(Number(input.price));
  const stock = Math.floor(Number(input.stock));
  if (!name) return { error: "Give the gift a name." };
  if (!category) return { error: "Choose a category." };
  const description = input.description?.trim() ?? "";
  if (!Number.isFinite(price) || price < 0) return { error: "Enter a valid price." };
  if (!Number.isFinite(stock) || stock < 0) return { error: "Enter a valid stock count." };
  if (!description) return { error: "Add a description." };
  const details = Array.isArray(input.details) ? input.details.map((item) => item.trim()).filter(Boolean).slice(0, 40) : [];
  const id = `gift-${Date.now()}`;
  const product: Product = { id, name, category, price, description, imageUrl: "", details };
  getDb()
    .prepare("INSERT INTO products (id, name, category, price, stock, image_url, payload) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(id, name, category, price, stock, "", JSON.stringify(product));
  const saved = getDb().prepare("SELECT id, name, category, price, stock, image_url, payload FROM products WHERE id = ?").get(id) as
    | Parameters<typeof readAdminProduct>[0]
    | undefined;
  if (!saved) return { error: "The gift could not be added." };
  return { product: readAdminProduct(saved) };
}

export function archiveProduct(
  token: string,
  id: string,
  archived: boolean,
): { product: CatalogProduct } | { error: string; status?: 401 | 403 } {
  const gate = requireAdmin(token);
  if ("error" in gate) return gate;
  const row = getDb().prepare("SELECT id, name, category, price, stock, image_url, payload FROM products WHERE id = ?").get(id.trim()) as
    | Parameters<typeof readAdminProduct>[0]
    | undefined;
  if (!row) return { error: "That gift is not in the shop." };
  const payload = JSON.parse(row.payload) as Product;
  payload.archived = archived;
  getDb().prepare("UPDATE products SET payload = ? WHERE id = ?").run(JSON.stringify(payload), row.id);
  return { product: readAdminProduct({ ...row, payload: JSON.stringify(payload) }) };
}

export function deleteProduct(token: string, id: string): { ok: true } | { error: string; status?: 401 | 403 } {
  const gate = requireAdmin(token);
  if ("error" in gate) return gate;
  const result = getDb().prepare("DELETE FROM products WHERE id = ?").run(id.trim());
  if (result.changes !== 1) return { error: "That gift is not in the shop." };
  return { ok: true };
}

export type AdminOrder = StoredOrder & {
  email: string;
  history: Array<{ status: string; createdAt: string }>;
};

export function listAdminOrders(token: string): { orders: AdminOrder[] } | { error: string; status: 401 | 403 } {
  const gate = requireAdmin(token);
  if ("error" in gate) return gate;
  const rows = getDb()
    .prepare(`SELECT ${ORDER_COLUMNS}, user_email FROM orders ORDER BY placed_at DESC`)
    .all() as Array<Parameters<typeof readOrder>[0] & { user_email: string }>;
  const events = getDb()
    .prepare("SELECT order_id, status, created_at FROM order_events ORDER BY created_at ASC, id ASC")
    .all() as Array<{ order_id: string; status: string; created_at: string }>;
  const grouped = new Map<string, Array<{ status: string; createdAt: string }>>();
  for (const event of events) {
    const list = grouped.get(event.order_id) ?? [];
    list.push({ status: event.status, createdAt: event.created_at });
    grouped.set(event.order_id, list);
  }
  return {
    orders: rows.map((row) => ({
      ...readOrder(row),
      email: row.user_email,
      history: historyFor(row.id, row.status, grouped.get(row.id) ?? [{ status: row.status, createdAt: row.placed_at }]),
    })),
  };
}

export function setOrderStatus(
  token: string,
  id: string,
  status: string,
): { order: AdminOrder; changed: boolean } | { error: string; status?: 401 | 403 } {
  const gate = requireAdmin(token);
  if ("error" in gate) return gate;
  if (status !== "confirmed" && status !== "processing" && status !== "delivered" && status !== "refunded") {
    return { error: "Choose a status." };
  }
  const row = getDb()
    .prepare(`SELECT ${ORDER_COLUMNS}, user_email FROM orders WHERE id = ?`)
    .get(id) as (Parameters<typeof readOrder>[0] & { user_email: string }) | undefined;
  if (!row) return { error: "That order is not in the shop." };
  const changed = row.status !== status;
  if (changed) {
    const released = (value: string) => value === "cancelled" || value === "refunded";
    const order = readOrder(row);
    const db = getDb();
    const restore = db.prepare("UPDATE products SET stock = stock + ? WHERE id = ?");
    const take = db.prepare("UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?");
    db.exec("BEGIN");
    try {
      if (!released(row.status) && released(status)) {
        for (const item of order.items) {
          if (!item.productId) continue;
          restore.run(item.quantity, item.productId);
        }
      }
      if (released(row.status) && !released(status)) {
        for (const item of order.items) {
          if (!item.productId) continue;
          const result = take.run(item.quantity, item.productId, item.quantity);
          if (result.changes !== 1) throw new Error(`${item.name} is out of stock.`);
        }
      }
      db.prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, id);
      db.exec("COMMIT");
      row.status = status;
    } catch (error) {
      db.exec("ROLLBACK");
      return { error: error instanceof Error ? error.message : "Could not update this order." };
    }
  }
  const events = getDb()
    .prepare("SELECT status, created_at FROM order_events WHERE order_id = ? ORDER BY created_at ASC, id ASC")
    .all(id) as Array<{ status: string; created_at: string }>;
  const history = historyFor(
    id,
    row.status,
    events.map((event) => ({ status: event.status, createdAt: event.created_at })),
  );
  return {
    order: {
      ...readOrder(row),
      email: row.user_email,
      history,
    },
    changed,
  };
}

const CANCEL_WINDOW_MS = 24 * 60 * 60 * 1000;

export function cancelOrder(
  token: string,
  id: string,
): { order: StoredOrder & { history: Array<{ status: StoredOrder["status"]; createdAt: string }> } } | { error: string } {
  const user = userRowForToken(token);
  if (!user) return { error: "Not logged in." };
  const row = getDb()
    .prepare(`SELECT ${ORDER_COLUMNS}, user_id FROM orders WHERE id = ?`)
    .get(id) as (Parameters<typeof readOrder>[0] & { user_id: string }) | undefined;
  if (!row || row.user_id !== user.id) return { error: "That order is not yours." };
  if (row.status === "cancelled") return { error: "This order is already cancelled." };
  if (row.status === "refunded") return { error: "This order was refunded." };
  if (row.status === "delivered") return { error: "A delivered order cannot be cancelled." };
  const placed = new Date(row.placed_at).getTime();
  if (!Number.isFinite(placed) || Date.now() - placed > CANCEL_WINDOW_MS) {
    return { error: "An order can be cancelled within 24 hours of placing it." };
  }
  const order = readOrder(row);
  const db = getDb();
  const restore = db.prepare("UPDATE products SET stock = stock + ? WHERE id = ?");
  db.exec("BEGIN");
  try {
    for (const item of order.items) {
      if (!item.productId) continue;
      restore.run(item.quantity, item.productId);
    }
    db.prepare("UPDATE orders SET status = 'cancelled' WHERE id = ?").run(id);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    return { error: error instanceof Error ? error.message : "Could not cancel this order." };
  }
  const events = db
    .prepare("SELECT status, created_at FROM order_events WHERE order_id = ? ORDER BY created_at ASC, id ASC")
    .all(id) as Array<{ status: StoredOrder["status"]; created_at: string }>;
  const history = historyFor(
    id,
    "cancelled",
    events.map((event) => ({ status: event.status, createdAt: event.created_at })),
  );
  return {
    order: {
      ...order,
      status: "cancelled",
      history,
    },
  };
}

export function listCustomers(token: string): { customers: Array<{ id: string; name: string; email: string; createdAt: string }> } | { error: string; status: 401 | 403 } {
  const gate = requireAdmin(token);
  if ("error" in gate) return gate;
  const rows = getDb()
    .prepare("SELECT id, name, email, created_at FROM users WHERE role = 'customer' ORDER BY created_at DESC")
    .all() as Array<{ id: string; name: string; email: string; created_at: string }>;
  return {
    customers: rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      createdAt: row.created_at,
    })),
  };
}

export function adminSummary(token: string) {
  const user = userForToken(token);
  if (!user) return { error: "Not logged in.", status: 401 as const };
  if (user.role !== "admin") return { error: "The shop desk is only for the owner.", status: 403 as const };
  const db = getDb();
  const live = "COALESCE(json_extract(payload, '$.archived'), 0) != 1";
  const products = db.prepare(`SELECT COUNT(*) AS n FROM products WHERE ${live}`).get() as { n: number };
  const stock = db.prepare(`SELECT COALESCE(SUM(stock), 0) AS n FROM products WHERE ${live}`).get() as { n: number };
  const orders = db.prepare("SELECT COUNT(*) AS n FROM orders").get() as { n: number };
  const customers = db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'customer'").get() as { n: number };
  const recent = db
    .prepare(
      `SELECT id, delivery_name, user_email, total, status, placed_at
       FROM orders ORDER BY placed_at DESC LIMIT 8`,
    )
    .all() as Array<{
    id: string;
    delivery_name: string;
    user_email: string;
    total: number;
    status: string;
    placed_at: string;
  }>;
  const inventory = db
    .prepare("SELECT id, name, stock, price FROM products ORDER BY stock ASC, name ASC")
    .all() as Array<{ id: string; name: string; stock: number; price: number }>;
  return {
    products: products.n,
    stock: stock.n,
    orders: orders.n,
    customers: customers.n,
    recentOrders: recent.map((order) => ({
      id: order.id,
      name: order.delivery_name,
      email: order.user_email,
      total: order.total,
      status: order.status,
      placedAt: order.placed_at,
    })),
    inventory,
  };
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function seasonName(month: number) {
  if (month === 11 || month <= 1) return "Winter";
  if (month <= 4) return "Spring";
  if (month <= 7) return "Summer";
  return "Autumn";
}

function occasionParts(product: { category?: string; payload?: string } | undefined, name: string) {
  const parts = [product?.category ?? "", name];
  if (!product?.payload) return parts;
  try {
    const payload = JSON.parse(product.payload) as { alsoIn?: unknown; tags?: unknown };
    if (Array.isArray(payload.alsoIn)) parts.push(...payload.alsoIn.filter((item): item is string => typeof item === "string"));
    if (Array.isArray(payload.tags)) parts.push(...payload.tags.filter((item): item is string => typeof item === "string"));
  } catch {
    return parts;
  }
  return parts;
}

const SHELVES = ["Gift Boxes", "Baskets", "Bouquets", "Custom Hampers", "Deals"] as const;

function shelfName(product: { category?: string; payload?: string } | undefined, itemName: string, dealTitles: Set<string>) {
  if (dealTitles.has(itemName.trim().toLowerCase())) return "Deals";
  const category = product?.category ?? "";
  if ((SHELVES as readonly string[]).includes(category)) return category;
  for (const part of occasionParts(product, itemName)) {
    if ((SHELVES as readonly string[]).includes(part)) return part;
  }
  const text = `${category} ${itemName}`.toLowerCase();
  if (text.includes("basket")) return "Baskets";
  if (text.includes("bouquet")) return "Bouquets";
  if (text.includes("hamper")) return "Custom Hampers";
  if (!product) return "Custom Hampers";
  return "Gift Boxes";
}

function fitLine(values: number[]) {
  const n = values.length;
  if (n === 0) return { intercept: 0, slope: 0 };
  if (n === 1) return { intercept: values[0], slope: 0 };
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let index = 0; index < n; index += 1) {
    sumX += index;
    sumY += values[index];
    sumXY += index * values[index];
    sumXX += index * index;
  }
  const denom = n * sumXX - sumX * sumX;
  const slope = denom === 0 ? 0 : (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;
  return { intercept, slope };
}

function middlePrice(values: number[]) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) return (sorted[mid - 1] + sorted[mid]) / 2;
  return sorted[mid];
}

function projectSeries(values: number[], horizon: number) {
  if (values.length === 0 || horizon <= 0) return { total: 0, usedMean: true };
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const fit = fitLine(values);
  const next = fit.intercept + fit.slope * values.length;
  if (values.length < 2 || next <= 0) return { total: Math.round(Math.max(0, mean) * horizon), usedMean: true };
  const cap = Math.max(mean, ...values, 0) * 1.5;
  let total = 0;
  for (let step = 0; step < horizon; step += 1) {
    const raw = fit.intercept + fit.slope * (values.length + step);
    total += Math.min(cap, Math.max(0, raw));
  }
  return { total: Math.round(total), usedMean: false };
}

function horizonFor(period: SalesPeriod) {
  if (period === "today") return 1;
  if (period === "week") return 7;
  if (period === "year") return 365;
  return 30;
}

function tally(map: Map<string, number>, key: string, qty: number) {
  map.set(key, (map.get(key) ?? 0) + qty);
}

export type SalesPeriod = "today" | "week" | "month" | "year";

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function periodBounds(period: SalesPeriod, now = new Date()) {
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  const start = startOfDay(now);
  if (period === "week") {
    const day = start.getDay();
    start.setDate(start.getDate() - (day === 0 ? 6 : day - 1));
  } else if (period === "month") {
    start.setDate(1);
  } else if (period === "year") {
    start.setDate(start.getDate() - 364);
  }
  return { start, end };
}

function salesPeriodCopy(period: SalesPeriod) {
  if (period === "today") {
    return {
      label: "Today",
      when: "today",
      series: "By hour",
      reason: "Figures are recorded sales for today. Cancelled and refunded orders are excluded.",
    };
  }
  if (period === "week") {
    return {
      label: "This week",
      when: "this week",
      series: "By day",
      reason: "Figures are recorded sales for this week, from Monday through today. Cancelled and refunded orders are excluded.",
    };
  }
  if (period === "year") {
    return {
      label: "Last 365 days",
      when: "in the last 365 days",
      series: "By month",
      reason: "Figures are recorded sales for the last 365 days. Cancelled and refunded orders are excluded.",
    };
  }
  return {
    label: "This month",
    when: "this month",
    series: "By day",
    reason: "Figures are recorded sales for this month. Cancelled and refunded orders are excluded.",
  };
}

function salesSeries(
  period: SalesPeriod,
  start: Date,
  end: Date,
  byHour: Map<string, number>,
  byDay: Map<string, number>,
  byMonth: Map<string, number>,
) {
  if (period === "today") {
    return Array.from({ length: 24 }, (_, hour) => {
      const mark = new Date();
      mark.setHours(hour, 0, 0, 0);
      return {
        label: mark.toLocaleTimeString("en-PK", { hour: "numeric" }),
        quantity: byHour.get(String(hour)) ?? 0,
      };
    });
  }
  if (period === "year") {
    const points: Array<{ label: string; quantity: number }> = [];
    const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
    const last = new Date(end.getFullYear(), end.getMonth(), 1);
    while (cursor <= last) {
      points.push({
        label: cursor.toLocaleDateString("en-PK", { month: "short" }),
        quantity: byMonth.get(`${cursor.getFullYear()}-${cursor.getMonth()}`) ?? 0,
      });
      cursor.setMonth(cursor.getMonth() + 1);
    }
    return points;
  }
  const days: Array<{ label: string; quantity: number }> = [];
  const cursor = startOfDay(start);
  const last = startOfDay(end);
  while (cursor <= last) {
    const key = `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`;
    days.push({
      label: cursor.toLocaleDateString("en-PK", period === "week" ? { weekday: "short" } : { day: "numeric", month: "short" }),
      quantity: byDay.get(key) ?? 0,
    });
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

export function demandForecast(token: string, period: SalesPeriod = "month") {
  const gate = requireAdmin(token);
  if ("error" in gate) return gate;
  const db = getDb();
  const { start, end } = periodBounds(period);
  const orders = db.prepare("SELECT placed_at, items_json FROM orders WHERE status NOT IN ('cancelled', 'refunded')").all() as Array<{ placed_at: string; items_json: string }>;
  const catalog = db.prepare("SELECT id, name, category, price, stock, payload FROM products").all() as Array<{
    id: string;
    name: string;
    category: string;
    price: number;
    stock: number;
    payload: string;
  }>;
  const dealTitles = new Set(
    (getDb().prepare("SELECT title FROM deals").all() as Array<{ title: string }>).map((row) => row.title.trim().toLowerCase()),
  );
  const byId = new Map(catalog.map((product) => [product.id, product]));
  const byName = new Map(catalog.map((product) => [product.name.toLowerCase(), product]));

  const months = new Map<string, number>();
  const weekdays = new Map<string, number>();
  const seasons = new Map<string, number>();
  const occasions = new Map<string, number>();
  const grouped = new Map<string, { id: string; name: string; price: number; occasion: string; sold: number; revenue: number; stock: number | null }>();
  const byDay = new Map<string, number>();
  const byHour = new Map<string, number>();
  const byMonth = new Map<string, number>();
  const trainUnits = new Map<string, number>();
  const soldPrices: number[] = [];
  const trainProduct = new Map<string, Map<string, number>>();
  let trainEarliest = Number.POSITIVE_INFINITY;
  let units = 0;
  let revenue = 0;
  let orderCount = 0;

  for (const order of orders) {
    const at = new Date(order.placed_at);
    if (Number.isNaN(at.getTime())) continue;
    const inPeriod = at >= start && at <= end;
    const dayKey = `${at.getFullYear()}-${at.getMonth()}-${at.getDate()}`;
    if (at.getTime() < trainEarliest) trainEarliest = at.getTime();
    const items = JSON.parse(order.items_json) as StoredOrderItem[];
    let counted = false;
    for (const item of items) {
      const qty = Math.max(0, Math.floor(Number(item.quantity) || 0));
      if (qty === 0) continue;
      const product = (item.productId && byId.get(item.productId)) || byName.get(item.name.toLowerCase());
      const key = product?.id || `custom:${item.name}`;
      const lineRevenue = Math.max(0, Math.round(Number(item.price) || 0)) * qty;
      tally(trainUnits, dayKey, qty);
      for (let copy = 0; copy < qty; copy += 1) soldPrices.push(Math.max(0, Math.round(Number(item.price) || 0)));
      const productDays = trainProduct.get(key) ?? new Map<string, number>();
      tally(productDays, dayKey, qty);
      trainProduct.set(key, productDays);
      if (!inPeriod) continue;
      if (!counted) {
        orderCount += 1;
        counted = true;
      }
      const occasion = shelfName(product, item.name, dealTitles);
      units += qty;
      revenue += lineRevenue;
      tally(byDay, `${at.getFullYear()}-${at.getMonth()}-${at.getDate()}`, qty);
      tally(byHour, String(at.getHours()), qty);
      tally(byMonth, `${at.getFullYear()}-${at.getMonth()}`, qty);
      tally(months, MONTHS[at.getMonth()], qty);
      tally(weekdays, WEEKDAYS[at.getDay()], qty);
      tally(seasons, seasonName(at.getMonth()), qty);
      tally(occasions, occasion, qty);
      const current = grouped.get(key) ?? {
        id: product?.id ?? "",
        name: product?.name ?? item.name,
        price: product?.price ?? item.price,
        occasion,
        sold: 0,
        revenue: 0,
        stock: product ? product.stock : null,
      };
      current.sold += qty;
      current.revenue += lineRevenue;
      grouped.set(key, current);
    }
  }

  const rows = [...grouped.values()]
    .map((product) => ({
      ...product,
      forecast: product.sold,
      short: product.stock !== null && product.sold > product.stock,
    }))
    .sort((a, b) => b.revenue - a.revenue || b.sold - a.sold || a.name.localeCompare(b.name));

  const share = (map: Map<string, number>) =>
    [...map.entries()]
      .map(([label, quantity]) => ({ label, quantity }))
      .sort((a, b) => b.quantity - a.quantity);

  const days = salesSeries(period, start, end, byHour, byDay, byMonth);
  const horizon = horizonFor(period);
  const today = startOfDay(new Date());
  const first = trainEarliest === Number.POSITIVE_INFINITY ? today : startOfDay(new Date(trainEarliest));
  const dayKeys: string[] = [];
  const cursor = new Date(first);
  while (cursor <= today) {
    dayKeys.push(`${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`);
    cursor.setDate(cursor.getDate() + 1);
  }
  const seriesUnits = dayKeys.map((key) => trainUnits.get(key) ?? 0);
  const unitProjection = projectSeries(seriesUnits, horizon);
  const predictedUnits = unitProjection.total;
  const trainedDays = dayKeys.length;
  const model = unitProjection.usedMean ? "Daily average" : "Linear regression";
  const scored = rows.map((product) => {
    const key = product.id || `custom:${product.name}`;
    const history = trainProduct.get(key);
    const series = dayKeys.map((day) => history?.get(day) ?? 0);
    const predicted = projectSeries(series, horizon).total;
    return {
      ...product,
      predicted,
      forecast: predicted,
      short: product.stock !== null && predicted > product.stock,
    };
  });
  const fromProducts = scored.reduce(
    (sum, product) => sum + product.predicted * Math.max(0, Math.round(product.price || 0)),
    0,
  );
  const predictedRevenue = fromProducts > 0
    ? Math.round(fromProducts)
    : Math.round(predictedUnits * middlePrice(soldPrices));
  const forecastUnits = predictedUnits;
  const short = scored.filter((product) => product.short);
  const custom = rows.filter((product) => product.stock === null);
  const busiest = share(weekdays)[0];
  const periodCopy = salesPeriodCopy(period);
  const leader = [...rows].sort((a, b) => b.sold - a.sold || b.revenue - a.revenue)[0];
  const insights = [
    leader
      ? `${leader.name} accounts for ${leader.sold} of ${units} units sold.`
      : `No units have been sold ${periodCopy.when}.`,
    short.length > 0
      ? `The projection exceeds current stock for ${short.map((product) => product.name).join(", ")}.`
      : "The projection stays within current stock.",
    `${model} is trained on ${trainedDays} ${trainedDays === 1 ? "day" : "days"} of sales and projects ${predictedUnits} units over the next ${horizon} ${horizon === 1 ? "day" : "days"}.`,
    period === "today"
      ? orderCount
        ? `${orderCount} ${orderCount === 1 ? "order" : "orders"} recorded today.`
        : "No orders have been recorded today."
      : busiest
        ? `Recorded volume is highest on ${busiest.label}.`
        : "No order dates have been recorded.",
    custom.length > 0
      ? `${custom.map((product) => product.name).join(", ")} ${custom.length === 1 ? "is" : "are"} made to order and ${custom.length === 1 ? "has" : "have"} no stock figure for comparison.`
      : "",
  ].filter(Boolean).slice(0, 3);

  return {
    period,
    periodLabel: periodCopy.label,
    seriesLabel: periodCopy.series,
    method: model,
    modelNote: unitProjection.usedMean
      ? `A straight line fitted to ${trainedDays} days falls to zero, so the forecast uses the average sold per day.`
      : `Linear regression fitted to ${trainedDays} days of daily sales, including days with no orders.`,
    reason: periodCopy.reason,
    orders: orderCount,
    horizonDays: horizon,
    predictedUnits,
    predictedRevenue,
    trainedDays,
    units,
    revenue,
    forecastUnits,
    lines: rows.length,
    days,
    insights,
    from: start.toISOString(),
    to: end.toISOString(),
    months: share(months),
    weekdays: share(weekdays),
    seasons: share(seasons),
    occasions: SHELVES.map((label) => ({ label, quantity: occasions.get(label) ?? 0 })),
    products: scored,
  };
}

export type CountedChoice = { name: string; quantity: number };

export type CustomDraftDetails = {
  flowers: CountedChoice[];
  chocolates: CountedChoice[];
  ribbon: string[];
  wrapping: string[];
  addons: CountedChoice[];
  extras: string[];
  message: string;
  printNote: string;
  photos: string[];
};

export type CustomDraft = {
  id: string;
  customerName: string;
  customerEmail: string;
  details: CustomDraftDetails;
  price: number | null;
  status: "waiting" | "priced" | "cart";
  createdAt: string;
  pricedAt: string | null;
  quoteBy: string;
  shopNote: string;
};

function cleanList(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.trim().slice(0, 120)).slice(0, 20);
}

function cleanCounts(value: unknown): CountedChoice[] | "missing" {
  if (!Array.isArray(value)) return [];
  const items: CountedChoice[] = [];
  for (const item of value) {
    if (typeof item === "string" && item.trim()) {
      items.push({ name: item.trim().slice(0, 120), quantity: 1 });
    } else if (item && typeof item === "object") {
      const record = item as { name?: unknown; quantity?: unknown };
      const name = typeof record.name === "string" ? record.name.trim().slice(0, 120) : "";
      if (!name) continue;
      const quantity = Math.floor(Number(record.quantity));
      if (!(quantity > 0) || quantity > 99) return "missing";
      items.push({ name, quantity });
    }
    if (items.length >= 20) break;
  }
  return items;
}

function readDraftDetails(value: unknown): CustomDraftDetails | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Partial<CustomDraftDetails>;
  const photos = Array.isArray(record.photos)
    ? record.photos.filter((item): item is string => typeof item === "string" && item.startsWith("data:image/"))
    : [];
  const flowers = cleanCounts(record.flowers);
  const chocolates = cleanCounts(record.chocolates);
  const addons = cleanCounts(record.addons);
  if (flowers === "missing" || chocolates === "missing" || addons === "missing") return null;
  const details: CustomDraftDetails = {
    flowers,
    chocolates,
    ribbon: cleanList(record.ribbon),
    wrapping: cleanList(record.wrapping),
    addons,
    extras: cleanList(record.extras),
    message: typeof record.message === "string" ? record.message.trim().slice(0, 4000) : "",
    printNote: typeof record.printNote === "string" ? record.printNote.trim().slice(0, 2000) : "",
    photos,
  };
  const hasRequest = details.flowers.length + details.chocolates.length + details.ribbon.length + details.wrapping.length + details.addons.length + details.extras.length > 0 || details.message.length > 0 || details.printNote.length > 0 || details.photos.length > 0;
  return hasRequest ? details : null;
}

type DraftRow = {
  id: string;
  name: string;
  email: string;
  details_json: string;
  price: number | null;
  status: string;
  created_at: string;
  priced_at: string | null;
  shop_note: string | null;
};

function publicDraft(row: DraftRow): CustomDraft {
  const created = new Date(row.created_at);
  const quoteBy = new Date(created.getTime() + 12 * 60 * 60 * 1000).toISOString();
  const status = row.status === "priced" || row.status === "cart" ? row.status : "waiting";
  return {
    id: row.id,
    customerName: row.name,
    customerEmail: row.email,
    details: JSON.parse(row.details_json) as CustomDraftDetails,
    price: row.price,
    status,
    createdAt: row.created_at,
    pricedAt: row.priced_at,
    quoteBy,
    shopNote: row.shop_note?.trim() || "",
  };
}

export function saveCustomDraft(token: string, input: unknown): { draft: CustomDraft } | { error: string; status: number } {
  const user = userRowForToken(token);
  if (!user) return { error: "Sign in to save a custom gift.", status: 401 };
  const details = readDraftDetails(input);
  if (!details) return { error: "Add at least one thing you want in the gift.", status: 400 };
  if (JSON.stringify(details).length > 8_000_000) return { error: "Those photos are too large to send together.", status: 400 };
  const id = `cd-${randomBytes(6).toString("hex")}`;
  const createdAt = new Date().toISOString();
  getDb()
    .prepare(
      `INSERT INTO custom_drafts (id, user_id, details_json, price, status, created_at, priced_at)
       VALUES (?, ?, ?, NULL, 'waiting', ?, NULL)`,
    )
    .run(id, user.id, JSON.stringify(details), createdAt);
  const row = getDb()
    .prepare(
      `SELECT custom_drafts.*, users.name, users.email
       FROM custom_drafts JOIN users ON users.id = custom_drafts.user_id
       WHERE custom_drafts.id = ?`,
    )
    .get(id) as DraftRow;
  return { draft: publicDraft(row) };
}

export function listMyCustomDrafts(token: string): { drafts: CustomDraft[] } | { error: string; status: number } {
  const user = userRowForToken(token);
  if (!user) return { error: "Sign in to see your custom gifts.", status: 401 };
  const rows = getDb()
    .prepare(
      `SELECT custom_drafts.*, users.name, users.email
       FROM custom_drafts JOIN users ON users.id = custom_drafts.user_id
       WHERE custom_drafts.user_id = ? AND custom_drafts.status != 'cart'
       ORDER BY custom_drafts.created_at DESC`,
    )
    .all(user.id) as DraftRow[];
  return { drafts: rows.map(publicDraft) };
}

export function listAdminCustomDrafts(token: string): { drafts: CustomDraft[] } | { error: string; status: number } {
  const user = userForToken(token);
  if (!user) return { error: "Not logged in.", status: 401 };
  if (user.role !== "admin") return { error: "The shop desk is only for the owner.", status: 403 };
  const rows = getDb()
    .prepare(
      `SELECT custom_drafts.*, users.name, users.email
       FROM custom_drafts JOIN users ON users.id = custom_drafts.user_id
       WHERE custom_drafts.status != 'cart'
       ORDER BY custom_drafts.created_at DESC`,
    )
    .all() as DraftRow[];
  return { drafts: rows.map(publicDraft) };
}

export function priceCustomDraft(token: string, id: string, price: number, note: unknown): { draft: CustomDraft } | { error: string; status: number } {
  const user = userForToken(token);
  if (!user) return { error: "Not logged in.", status: 401 };
  if (user.role !== "admin") return { error: "The shop desk is only for the owner.", status: 403 };
  if (!Number.isInteger(price) || price <= 0) return { error: "Enter the selling price in rupees.", status: 400 };
  const existing = getDb().prepare("SELECT id, status FROM custom_drafts WHERE id = ?").get(id) as { id: string; status: string } | undefined;
  if (!existing) return { error: "That custom gift was not found.", status: 404 };
  if (existing.status === "cart") return { error: "This gift is already in the customer's cart.", status: 400 };
  const shopNote = typeof note === "string" ? note.trim().slice(0, 1000) : "";
  getDb()
    .prepare("UPDATE custom_drafts SET price = ?, status = 'priced', priced_at = ?, shop_note = ? WHERE id = ?")
    .run(price, new Date().toISOString(), shopNote, id);
  const row = getDb()
    .prepare(
      `SELECT custom_drafts.*, users.name, users.email
       FROM custom_drafts JOIN users ON users.id = custom_drafts.user_id
       WHERE custom_drafts.id = ?`,
    )
    .get(id) as DraftRow;
  return { draft: publicDraft(row) };
}

export function useCustomDraft(token: string, id: string): { draft: CustomDraft } | { error: string; status: number } {
  const user = userRowForToken(token);
  if (!user) return { error: "Sign in to add this gift.", status: 401 };
  const row = getDb()
    .prepare(
      `SELECT custom_drafts.*, users.name, users.email
       FROM custom_drafts JOIN users ON users.id = custom_drafts.user_id
       WHERE custom_drafts.id = ? AND custom_drafts.user_id = ?`,
    )
    .get(id, user.id) as DraftRow | undefined;
  if (!row) return { error: "That custom gift was not found.", status: 404 };
  if (row.status !== "priced" || !row.price) return { error: "The price is not ready yet.", status: 400 };
  getDb().prepare("UPDATE custom_drafts SET status = 'cart' WHERE id = ?").run(id);
  const updated = getDb()
    .prepare(
      `SELECT custom_drafts.*, users.name, users.email
       FROM custom_drafts JOIN users ON users.id = custom_drafts.user_id
       WHERE custom_drafts.id = ?`,
    )
    .get(id) as DraftRow;
  return { draft: publicDraft(updated) };
}
