import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { couponAmount } from "../src/data/coupons.js";
import { postalCodeError } from "../src/lib/postal.js";
import { CATEGORIES, PRODUCTS, shippingFor, type Product } from "../src/data/products.js";
import { lookupCoupon, seedOffers } from "./offers.js";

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
};

let database: DatabaseSync | undefined;

function databaseFile() {
  if (process.env.VERCEL) return path.join("/tmp", "miniwraps.sqlite");
  const dir = path.join(process.cwd(), "data");
  mkdirSync(dir, { recursive: true });
  return path.join(dir, "miniwraps.sqlite");
}

export function adminEmail() {
  return (process.env.ADMIN_EMAIL || process.env.ORDER_NOTIFY_EMAIL || "manihameeral@gmail.com")
    .trim()
    .toLowerCase();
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
      created_at TEXT NOT NULL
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
  seedOffers(db);
  return db;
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
  const role = row.email === adminEmail() ? "admin" : asRole(row.role);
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

export function signupAccount(name: string, email: string, password: string): { user: PublicUser; token: string } | { error: string } {
  const normalized = email.trim().toLowerCase();
  const trimmed = name.trim();
  if (!trimmed || !normalized.includes("@")) return { error: "Enter your name and a valid email." };
  if (password.length < 6) return { error: "Password must be at least 6 characters." };
  const existing = findUserByEmail(normalized);
  if (existing?.password_hash) return { error: "An account with this email already exists." };
  if (existing) return { error: "This email is already registered with Google. Sign in with Google." };
  const { salt, hash } = hashPassword(password);
  const id = `user-${randomBytes(8).toString("hex")}`;
  const role = normalized === adminEmail() ? "admin" : "customer";
  getDb()
    .prepare(
      `INSERT INTO users (id, name, email, password_hash, password_salt, role, provider, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'password', ?)`,
    )
    .run(id, trimmed, normalized, hash, salt, role, new Date().toISOString());
  const user = findUserByEmail(normalized);
  if (!user) return { error: "Could not create the account." };
  return { user: publicUser(user), token: openSession(user.id) };
}

export function loginAccount(email: string, password: string): { user: PublicUser; token: string } | { error: string } {
  const normalized = email.trim().toLowerCase();
  const user = findUserByEmail(normalized);
  if (user && !user.password_hash) return { error: "This account uses Google. Continue with Google." };
  if (!user?.password_hash || !user.password_salt || !passwordMatches(password, user.password_salt, user.password_hash)) {
    return { error: "Invalid email or password." };
  }
  return { user: publicUser(user), token: openSession(user.id) };
}

export function loginGoogle(profile: {
  sub?: string;
  email?: string;
  name?: string;
  picture?: string;
}): { user: PublicUser; token: string } | { error: string } {
  const email = profile.email?.trim().toLowerCase() ?? "";
  if (!email || !profile.sub) return { error: "Google did not share an email address." };
  const existing = getDb()
    .prepare("SELECT * FROM users WHERE google_sub = ? OR email = ?")
    .get(profile.sub, email) as UserRow | undefined;
  if (!existing) {
    const id = `user-${randomBytes(8).toString("hex")}`;
    const role = email === adminEmail() ? "admin" : "customer";
    getDb()
      .prepare(
        `INSERT INTO users (id, name, email, role, provider, google_sub, avatar_uri, created_at)
         VALUES (?, ?, ?, ?, 'google', ?, ?, ?)`,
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
         SET email = ?, name = ?, google_sub = ?, avatar_uri = COALESCE(avatar_uri, ?)
         WHERE id = ?`,
      )
      .run(email, existing.name || profile.name?.trim() || email, profile.sub, profile.picture ?? null, existing.id);
  }
  const user = findUserByEmail(email);
  if (!user) return { error: "Could not sign in with Google." };
  return { user: publicUser(user), token: openSession(user.id) };
}

function openSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  getDb()
    .prepare("INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)")
    .run(token, userId, new Date().toISOString());
  return token;
}

export function userForToken(token: string): PublicUser | null {
  if (!token) return null;
  const row = getDb()
    .prepare(
      `SELECT users.* FROM sessions
       JOIN users ON users.id = sessions.user_id
       WHERE sessions.token = ?`,
    )
    .get(token) as UserRow | undefined;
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
      input.deliveryEmail?.trim() || null,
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
): { order: AdminOrder } | { error: string; status?: 401 | 403 } {
  const gate = requireAdmin(token);
  if ("error" in gate) return gate;
  if (status !== "confirmed" && status !== "processing" && status !== "delivered" && status !== "refunded") {
    return { error: "Choose a status." };
  }
  const row = getDb()
    .prepare(`SELECT ${ORDER_COLUMNS}, user_email FROM orders WHERE id = ?`)
    .get(id) as (Parameters<typeof readOrder>[0] & { user_email: string }) | undefined;
  if (!row) return { error: "That order is not in the shop." };
  if (row.status !== status) {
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

function occasionName(category: string, name: string) {
  const text = `${category} ${name}`.toLowerCase();
  if (text.includes("eid")) return "Eid";
  if (text.includes("birthday")) return "Birthday";
  if (text.includes("wedding") || text.includes("anniversary")) return "Celebration";
  return "Everyday";
}

function tally(map: Map<string, number>, key: string, qty: number) {
  map.set(key, (map.get(key) ?? 0) + qty);
}

export function demandForecast(token: string) {
  const gate = requireAdmin(token);
  if ("error" in gate) return gate;
  const db = getDb();
  const orders = db.prepare("SELECT placed_at, items_json FROM orders WHERE status NOT IN ('cancelled', 'refunded')").all() as Array<{ placed_at: string; items_json: string }>;
  const catalog = db.prepare("SELECT id, name, category, price, stock FROM products").all() as Array<{
    id: string;
    name: string;
    category: string;
    price: number;
    stock: number;
  }>;
  const byId = new Map(catalog.map((product) => [product.id, product]));
  const byName = new Map(catalog.map((product) => [product.name.toLowerCase(), product]));

  const months = new Map<string, number>();
  const weekdays = new Map<string, number>();
  const seasons = new Map<string, number>();
  const occasions = new Map<string, number>();
  const grouped = new Map<string, { id: string; name: string; price: number; occasion: string; sold: number; stock: number | null }>();
  const byDay = new Map<string, number>();
  const times: number[] = [];
  let units = 0;
  let revenue = 0;

  for (const order of orders) {
    const at = new Date(order.placed_at);
    if (Number.isNaN(at.getTime())) continue;
    const items = JSON.parse(order.items_json) as StoredOrderItem[];
    for (const item of items) {
      const qty = Math.max(0, Math.floor(Number(item.quantity) || 0));
      if (qty === 0) continue;
      const product = (item.productId && byId.get(item.productId)) || byName.get(item.name.toLowerCase());
      const category = product?.category ?? "";
      const occasion = occasionName(category, item.name);
      units += qty;
      revenue += Math.max(0, Math.round(Number(item.price) || 0)) * qty;
      times.push(at.getTime());
      tally(byDay, `${at.getFullYear()}-${at.getMonth()}-${at.getDate()}`, qty);
      tally(months, MONTHS[at.getMonth()], qty);
      tally(weekdays, WEEKDAYS[at.getDay()], qty);
      tally(seasons, seasonName(at.getMonth()), qty);
      tally(occasions, occasion, qty);
      const key = product?.id ?? `custom:${item.name}`;
      const current = grouped.get(key) ?? {
        id: product?.id ?? "",
        name: product?.name ?? item.name,
        price: product?.price ?? item.price,
        occasion,
        sold: 0,
        stock: product ? product.stock : null,
      };
      current.sold += qty;
      grouped.set(key, current);
    }
  }

  const earliest = times.length ? Math.min(...times) : 0;
  const spanDays = times.length ? Math.max(1, Math.round((Date.now() - earliest) / 86_400_000)) : 0;
  const windowDays = Math.max(30, spanDays);
  const shortHistory = spanDays < 14;
  const rows = [...grouped.values()]
    .map((product) => {
      const forecast = Math.max(0, Math.round((product.sold * 30) / windowDays));
      return {
        ...product,
        forecast,
        short: product.stock !== null && forecast > product.stock,
      };
    })
    .sort((a, b) => Number(b.short) - Number(a.short) || b.forecast - a.forecast || a.name.localeCompare(b.name));

  const share = (map: Map<string, number>) =>
    [...map.entries()]
      .map(([label, quantity]) => ({ label, quantity }))
      .sort((a, b) => b.quantity - a.quantity);

  const days = Array.from({ length: 14 }, (_, index) => {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - (13 - index));
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    return {
      label: date.toLocaleDateString("en-PK", { day: "numeric", month: "short" }),
      quantity: byDay.get(key) ?? 0,
    };
  });

  const forecastUnits = rows.reduce((sum, product) => sum + product.forecast, 0);
  const short = rows.filter((product) => product.short);
  const custom = rows.filter((product) => product.stock === null);
  const busiest = share(weekdays)[0];
  const insights = [
    rows[0]
      ? `${rows[0].name} leads with ${rows[0].sold} of ${units} gifts sold.`
      : "No gifts have sold yet, so the forecast stays at zero.",
    short.length > 0
      ? `${short.map((product) => product.name).join(", ")} may run short. The 30-day forecast is above the stock on hand.`
      : "No catalog gift is forecast above its current stock.",
    busiest
      ? `The sales on record fall on ${busiest.label}. A seasonal model needs more days before it can be trusted.`
      : "There are no sale dates yet.",
    custom.length > 0
      ? `${custom.map((product) => `${product.name} (${product.forecast})`).join(", ")} ${custom.length === 1 ? "is a custom gift" : "are custom gifts"} with no stock count to compare.`
      : "",
  ].filter(Boolean).slice(0, 3);

  return {
    method: shortHistory ? "Repeat recent demand" : "Daily demand rate",
    reason: shortHistory
      ? "Sales cover too few days to fit a seasonal model, so the next 30 days repeat what each gift has already sold."
      : "Each gift’s average daily sales, taken from the order dates, is projected over the next 30 days.",
    horizonDays: 30,
    units,
    revenue,
    forecastUnits,
    lines: rows.length,
    days,
    insights,
    from: times.length ? new Date(earliest).toISOString() : null,
    to: times.length ? new Date(Math.max(...times)).toISOString() : null,
    months: share(months),
    weekdays: share(weekdays),
    seasons: share(seasons),
    occasions: share(occasions),
    products: rows,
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
