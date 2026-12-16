import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChartLine, ClipboardList, Gift, LayoutDashboard, Menu, Package, Tag, Users, X, type LucideIcon } from "lucide-react";
import { CATEGORIES, type Category } from "../data/products";
import { useAuth } from "../context/AuthContext";
import { refreshCatalog, type CatalogProduct } from "../lib/catalog";
import { shopFetch } from "../lib/shopApi";
import { formatRs } from "../lib/cn";
import { postalCodeError } from "../lib/postal";
import { OffersDesk } from "./AdminOffers";

type Section = "overview" | "products" | "orders" | "customers" | "forecast" | "offers" | "custom";

type Summary = {
  products: number;
  stock: number;
  orders: number;
  customers: number;
};

type OrderItem = { id: string; productId?: string; name: string; price: number; quantity: number; imageUrl?: string };
type History = { status: string; createdAt: string };
type AdminOrder = {
  id: string;
  email: string;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  paymentMethod: string;
  deliveryName: string;
  deliveryEmail?: string;
  deliveryPhone: string;
  deliveryAddress: string;
  deliveryCity?: string;
  deliveryPostalCode?: string;
  placedAt: string;
  status: string;
  history: History[];
};
type Customer = { id: string; name: string; email: string; createdAt: string };
type Draft = {
  id: string;
  name: string;
  category: Category;
  price: string;
  stock: string;
  description: string;
  inside: string;
};

const GROUPS: Array<{ label: string; items: Array<{ id: Section; label: string; icon: LucideIcon }> }> = [
  {
    label: "Overview",
    items: [
      { id: "forecast", label: "Analytic", icon: ChartLine },
      { id: "overview", label: "Overview", icon: LayoutDashboard },
    ],
  },
  {
    label: "Shop",
    items: [
      { id: "orders", label: "Orders", icon: ClipboardList },
      { id: "custom", label: "Custom gifts", icon: Gift },
      { id: "products", label: "Products", icon: Package },
      { id: "offers", label: "Offers", icon: Tag },
    ],
  },
  {
    label: "People",
    items: [{ id: "customers", label: "Customers", icon: Users }],
  },
];

type CustomRequest = {
  id: string;
  customerName: string;
  customerEmail: string;
  details: {
    flowers: string[] | Array<{ name: string; quantity: number }>;
    chocolates: string[] | Array<{ name: string; quantity: number }>;
    ribbon: string[];
    wrapping?: string[];
    addons: string[] | Array<{ name: string; quantity: number }>;
    extras: string[];
    message: string;
    printNote: string;
    photos: string[];
  };
  price: number | null;
  status: "waiting" | "priced" | "cart";
  createdAt: string;
  quoteBy: string;
  shopNote: string;
};

type ForecastRow = {
  id: string;
  name: string;
  price: number;
  occasion: string;
  sold: number;
  stock: number | null;
  forecast: number;
  short: boolean;
};
type ForecastDay = { label: string; quantity: number };
type Forecast = {
  method: string;
  reason: string;
  horizonDays: number;
  units: number;
  revenue: number;
  forecastUnits: number;
  from: string | null;
  to: string | null;
  days: ForecastDay[];
  insights: string[];
  insightSource?: "shop" | "gemini";
  products: ForecastRow[];
};

const STATUSES = ["processing", "confirmed", "delivered", "refunded"] as const;
const HISTORY_ORDER = ["processing", "confirmed", "delivered", "cancelled", "refunded"];

function isToday(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  const now = new Date();
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
}

function when(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function titleStatus(status: string) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function historyInOrder(history: Array<{ status: string; createdAt: string }>) {
  const rank = (status: string) => {
    const index = HISTORY_ORDER.indexOf(status);
    return index === -1 ? HISTORY_ORDER.length : index;
  };
  return [...history].sort((a, b) => {
    const diff = rank(a.status) - rank(b.status);
    if (diff !== 0) return diff;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

function paymentLabel(method: string) {
  if (method === "jazzcash") return "JazzCash";
  if (method === "sadapay") return "Sadapay";
  if (method === "cod") return "Cash on delivery";
  return method;
}

export default function AdminPage() {
  const { user, loading } = useAuth();
  const [section, setSection] = useState<Section>("overview");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customRequests, setCustomRequests] = useState<CustomRequest[]>([]);
  const [quotePrice, setQuotePrice] = useState<Record<string, string>>({});
  const [quoteNote, setQuoteNote] = useState<Record<string, string>>({});
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [gate, setGate] = useState("");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState("");
  const [openOrder, setOpenOrder] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (loading || user?.role !== "admin") return;
    let cancelled = false;
    void (async () => {
      const [desk, catalog, history, people, outlook, custom] = await Promise.all([
        shopFetch("admin"),
        shopFetch("admin-products"),
        shopFetch("admin-orders"),
        shopFetch("admin-customers"),
        shopFetch("forecast"),
        shopFetch("admin-custom-drafts"),
      ]);
      if (cancelled) return;
      if (!desk?.ok) {
        setGate(String(desk?.data.error || "The shop desk is only for the owner."));
        return;
      }
      setSummary(desk.data as unknown as Summary);
      const list = catalog?.data.products;
      if (Array.isArray(list)) setProducts(list as CatalogProduct[]);
      const placed = history?.data.orders;
      if (Array.isArray(placed)) setOrders(placed as AdminOrder[]);
      const accounts = people?.data.customers;
      if (Array.isArray(accounts)) setCustomers(accounts as Customer[]);
      const requests = custom?.data.drafts;
      if (Array.isArray(requests)) {
        const rows = requests as CustomRequest[];
        setCustomRequests(rows);
        setQuotePrice(Object.fromEntries(rows.map((row) => [row.id, row.price ? String(row.price) : ""])));
        setQuoteNote(Object.fromEntries(rows.map((row) => [row.id, row.shopNote || ""])));
      }
      if (outlook?.ok) setForecast(outlook.data as unknown as Forecast);
    })();
    return () => {
      cancelled = true;
    };
  }, [loading, user?.role]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const shown = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (!text) return products;
    return products.filter((product) => product.name.toLowerCase().includes(text) || product.category.toLowerCase().includes(text));
  }, [products, query]);

  const todayOrders = useMemo(() => orders.filter((order) => isToday(order.placedAt)), [orders]);

  const saveProduct = async () => {
    if (!draft) return;
    setSaving(true);
    setFormError("");
    const result = await shopFetch(draft.id ? "update-product" : "add-product", {
      id: draft.id,
      name: draft.name,
      category: draft.category,
      price: Number(draft.price),
      stock: Number(draft.stock),
      description: draft.description,
      details: draft.inside.split("\n"),
    });
    setSaving(false);
    if (!result?.ok) {
      setFormError(String(result?.data.error || "Could not save this gift."));
      return;
    }
    const product = result.data.product as CatalogProduct;
    setProducts((current) =>
      draft.id ? current.map((item) => (item.id === product.id ? product : item)) : [product, ...current],
    );
    setSummary((current) => {
      if (!current) return current;
      if (!draft.id) {
        return { ...current, products: current.products + 1, stock: current.stock + (product.stock ?? 0) };
      }
      return {
        ...current,
        stock: current.stock - (products.find((item) => item.id === product.id)?.stock ?? 0) + (product.stock ?? 0),
      };
    });
    setDraft(null);
    refreshCatalog();
  };

  const archiveGift = async (id: string, archived: boolean) => {
    const result = await shopFetch("archive-product", { id, archived });
    if (!result?.ok) {
      setFormError(String(result?.data.error || "Could not archive this gift."));
      return;
    }
    const product = result.data.product as CatalogProduct;
    setProducts((current) => current.map((item) => (item.id === product.id ? product : item)));
    setSummary((current) =>
      current
        ? {
            ...current,
            products: Math.max(0, current.products + (archived ? -1 : 1)),
            stock: Math.max(0, current.stock + (archived ? -1 : 1) * (product.stock ?? 0)),
          }
        : current,
    );
    refreshCatalog();
  };

  const removeProduct = async (id: string) => {
    const result = await shopFetch("delete-product", { id });
    if (!result?.ok) {
      setFormError(String(result?.data.error || "Could not delete this gift."));
      return;
    }
    const removed = products.find((item) => item.id === id);
    setProducts((current) => current.filter((item) => item.id !== id));
    setSummary((current) =>
      current
        ? {
            ...current,
            products: Math.max(0, current.products - 1),
            stock: Math.max(0, current.stock - (removed?.stock ?? 0)),
          }
        : current,
    );
    setPendingDelete("");
    if (draft?.id === id) setDraft(null);
    refreshCatalog();
  };

  const changeStatus = async (id: string, status: string) => {
    setStatusNote("");
    const result = await shopFetch("order-status", { id, status });
    if (!result?.ok) {
      setStatusNote(String(result?.data.error || "Could not update the status."));
      return;
    }
    const order = result.data.order as AdminOrder;
    setOrders((current) => current.map((item) => (item.id === order.id ? order : item)));
  };

  if (loading) {
    return (
      <main className="grid min-h-svh place-items-center bg-cream px-6 text-sm text-muted">
        Opening the desk…
      </main>
    );
  }

  if (!user) {
    return (
      <main className="grid min-h-svh place-items-center bg-cream px-6 text-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Admin</h1>
          <p className="mt-2 text-sm text-muted">Sign in as manihameeral@gmail.com to open the desk.</p>
          <Link to="/login" state={{ from: "/admin" }} className="mt-6 inline-block rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white">
            Sign in
          </Link>
        </div>
      </main>
    );
  }

  if (user.role !== "admin" || gate) {
    return (
      <main className="grid min-h-svh place-items-center bg-cream px-6 text-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Admin</h1>
          <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
            {gate || "Sign in as manihameeral@gmail.com to open the desk."}
          </p>
          <Link to="/" className="mt-6 inline-block text-sm font-semibold text-primary">
            Back to the shop
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div className="flex min-h-svh bg-cream text-ink">
      {menuOpen && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-30 bg-ink/40 md:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-svh w-64 flex-col border-r border-border bg-surface transition-transform md:sticky md:z-auto md:w-60 md:translate-x-0 ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-2.5 px-4 py-5">
          <img src="/images/logo.png" alt="" className="h-9 w-9 rounded-xl object-cover" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-[15px] font-semibold tracking-tight text-ink">mini.wraps</p>
            <p className="text-[11px] font-bold text-primary">Admin</p>
          </div>
          <button
            type="button"
            aria-label="Hide menu"
            onClick={() => setMenuOpen(false)}
            className="grid h-9 w-9 place-items-center rounded-xl text-ink md:hidden"
          >
            <X size={18} />
          </button>
        </div>
        <nav className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-4">
          {GROUPS.map((group) => (
            <div key={group.label} className="mt-5 first:mt-1">
              <p className="px-3 pb-2 text-[11px] font-semibold tracking-[0.14em] text-gold uppercase">{group.label}</p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSection(item.id);
                        setMenuOpen(false);
                      }}
                      className={
                        active
                          ? "flex w-full items-center gap-2.5 rounded-xl bg-secondary px-2.5 py-2.5 text-left text-sm font-semibold text-primary shadow-[inset_3px_0_0_0_var(--color-primary)]"
                          : "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left text-sm font-medium text-muted hover:bg-secondary/60 hover:text-ink"
                      }
                    >
                      <Icon size={16} className={active ? "text-primary" : "text-gold"} />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
        <Link to="/" className="px-4 py-4 text-sm font-medium text-primary">
          Back to shop
        </Link>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-20 flex items-center gap-3 border-b border-border bg-cream px-4 py-3 md:hidden">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setMenuOpen(true)}
            className="grid h-10 w-10 place-items-center rounded-xl text-ink"
          >
            <Menu size={22} />
          </button>
          <p className="font-display text-base font-semibold">Admin</p>
        </div>
      <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-8 sm:px-8">
        {section === "overview" && summary && (
          <section>
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
              <Count label="Gifts" value={String(summary.products)} />
              <Count label="In stock" value={String(summary.stock)} />
              <Count label="Orders" value={String(todayOrders.length)} />
              <Count label="Customers" value={String(summary.customers)} />
            </div>
            <h2 className="mt-10 font-display text-lg font-bold">Today's orders</h2>
            <OrderTable orders={todayOrders} onOpen={setOpenOrder} />
            {todayOrders.length === 0 && <p className="mt-6 text-sm text-muted">No orders today.</p>}
          </section>
        )}

        {section === "products" && (
          <section>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <h2 className="font-display text-lg font-bold">Products</h2>
                <button
                  type="button"
                  onClick={() => {
                    setFormError("");
                    setPendingDelete("");
                    setDraft({
                      id: "",
                      name: "",
                      category: CATEGORIES[0],
                      price: "",
                      stock: "1",
                      description: "",
                      inside: "",
                    });
                  }}
                  className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white"
                >
                  Add product
                </button>
              </div>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search gifts"
                className="w-full rounded-full border border-border bg-surface px-4 py-2 text-sm outline-none sm:max-w-xs"
              />
            </div>
            {draft && (
              <form
                className="mt-6 grid gap-3 sm:grid-cols-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  void saveProduct();
                }}
              >
                <label className="text-sm">
                  <span className="mb-1 block text-xs text-muted">Name</span>
                  <input
                    value={draft.name}
                    onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 outline-none"
                  />
                </label>
                <label className="text-sm">
                  <span className="mb-1 block text-xs text-muted">Category</span>
                  <select
                    value={draft.category}
                    onChange={(event) => setDraft({ ...draft, category: event.target.value as Category })}
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 outline-none"
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                </label>
                <label className="text-sm">
                  <span className="mb-1 block text-xs text-muted">Price (Rs)</span>
                  <input
                    inputMode="numeric"
                    value={draft.price}
                    onChange={(event) => setDraft({ ...draft, price: event.target.value })}
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 outline-none"
                  />
                </label>
                <label className="text-sm">
                  <span className="mb-1 block text-xs text-muted">Stock</span>
                  <input
                    inputMode="numeric"
                    value={draft.stock}
                    onChange={(event) => setDraft({ ...draft, stock: event.target.value })}
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 outline-none"
                  />
                </label>
                <label className="text-sm sm:col-span-2">
                  <span className="mb-1 block text-xs text-muted">Description</span>
                  <textarea
                    value={draft.description}
                    onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                    rows={3}
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 outline-none"
                  />
                </label>
                <label className="text-sm sm:col-span-2">
                  <span className="mb-1 block text-xs text-muted">What is inside, one per line</span>
                  <textarea
                    value={draft.inside}
                    onChange={(event) => setDraft({ ...draft, inside: event.target.value })}
                    rows={4}
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 outline-none"
                  />
                </label>
                {formError && <p className="text-sm text-danger sm:col-span-2">{formError}</p>}
                <div className="flex gap-3 sm:col-span-2">
                  <button type="submit" disabled={saving} className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">
                    {saving ? "Saving…" : draft.id ? "Save" : "Add gift"}
                  </button>
                  <button type="button" onClick={() => { setDraft(null); setFormError(""); }} className="rounded-full px-4 py-2 text-sm text-muted">
                    Cancel
                  </button>
                </div>
              </form>
            )}
            <ul className="mt-4 divide-y divide-border">
              {shown.map((product) => (
                <li key={product.id} className="flex items-center gap-3 py-4">
                  {product.imageUrl ? (
                    <img src={product.imageUrl} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                  ) : (
                    <span className="h-14 w-14 shrink-0 rounded-xl bg-secondary" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{product.name}</span>
                    <span className="block text-sm text-muted">
                      {product.category} · {formatRs(product.price)} · {product.stock ?? 0} in stock
                      {product.archived ? " · Archived" : ""}
                    </span>
                    {pendingDelete === product.id && (
                      <span className="mt-2 flex items-center gap-3 text-sm">
                        <span className="text-muted">Delete this gift?</span>
                        <button type="button" onClick={() => void removeProduct(product.id)} className="font-semibold text-accent">
                          Delete
                        </button>
                        <button type="button" onClick={() => setPendingDelete("")} className="text-muted">
                          Keep
                        </button>
                      </span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setFormError("");
                      setPendingDelete("");
                      setDraft({
                        id: product.id,
                        name: product.name,
                        category: product.category,
                        price: String(product.price),
                        stock: String(product.stock ?? 0),
                        description: product.description,
                        inside: contentsOf(product),
                      });
                    }}
                    className="text-sm font-semibold text-primary"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void archiveGift(product.id, !product.archived)}
                    className="text-sm font-semibold text-primary"
                  >
                    {product.archived ? "Restore" : "Archive"}
                  </button>
                  <button type="button" onClick={() => setPendingDelete(product.id)} className="text-sm font-semibold text-accent">
                    Delete
                  </button>
                </li>
              ))}
            </ul>
            {shown.length === 0 && <p className="mt-6 text-sm text-muted">No gifts match that search.</p>}
          </section>
        )}

        {section === "offers" && <OffersDesk />}

        {section === "orders" && (
          <OrdersDesk orders={orders} onOpen={setOpenOrder} />
        )}

        {section === "forecast" && <ForecastView forecast={forecast} />}

        {section === "custom" && (
          <section>
            <h2 className="font-display text-lg font-bold">Custom gifts</h2>
            <p className="mt-1 text-sm text-muted">Set one selling price for the whole request. The customer sees it on Customize and can then check out.</p>
            {customRequests.length === 0 ? (
              <p className="mt-4 text-sm text-muted">No custom requests yet.</p>
            ) : (
              <ul className="mt-4 grid gap-4">
                {customRequests.map((request) => {
                  const named = (items: Array<string | { name: string; quantity: number }>) =>
                    items.map((item) => (typeof item === "string" ? item : `${item.name} × ${item.quantity}`));
                  const names = [...request.details.extras, ...named(request.details.flowers), ...named(request.details.chocolates), ...request.details.ribbon, ...(request.details.wrapping ?? []), ...named(request.details.addons)];
                  return (
                    <li key={request.id} className="rounded-2xl border border-border p-4">
                      <p className="font-medium">{request.customerName}</p>
                      <p className="text-sm text-muted">{request.customerEmail}</p>
                      <p className="mt-2 text-sm leading-6">{names.join(", ") || "Custom gift"}</p>
                      {request.details.message && <p className="mt-2 text-sm leading-6 text-muted">{request.details.message}</p>}
                      {request.details.printNote && <p className="mt-2 text-sm leading-6 text-ink">Print: {request.details.printNote}</p>}
                      {request.details.photos.length > 0 && <p className="mt-2 text-sm text-muted">{request.details.photos.length} photos attached</p>}
                      <p className="mt-2 text-xs text-muted">Asked {when(request.createdAt)} · price by {when(request.quoteBy)} · {request.status}</p>
                      {request.status === "cart" ? (
                        <div className="mt-3">
                          {request.shopNote && <p className="text-sm leading-6 text-ink">{request.shopNote}</p>}
                          <p className="mt-2 text-sm font-medium">In the customer&apos;s cart{request.price ? ` at ${formatRs(request.price)}` : ""}.</p>
                        </div>
                      ) : (
                        <form
                          className="mt-3 grid gap-2"
                          onSubmit={(event) => {
                            event.preventDefault();
                            const price = Number(quotePrice[request.id]);
                            void shopFetch("price-custom-draft", { id: request.id, price, note: quoteNote[request.id] || "" }).then((result) => {
                              if (!result?.ok) return;
                              const saved = result.data.draft as CustomRequest | undefined;
                              if (!saved) return;
                              setCustomRequests((current) => current.map((row) => (row.id === saved.id ? saved : row)));
                            });
                          }}
                        >
                          <textarea
                            value={quoteNote[request.id] || ""}
                            onChange={(event) => setQuoteNote((current) => ({ ...current, [request.id]: event.target.value }))}
                            placeholder="If something is unavailable, tell them what can replace it."
                            className="min-h-20 w-full rounded-2xl border border-border px-4 py-3 text-sm leading-6 outline-none focus:border-accent"
                          />
                          <div className="flex flex-wrap items-center gap-2">
                          <input
                            inputMode="numeric"
                            value={quotePrice[request.id] || ""}
                            onChange={(event) => setQuotePrice((current) => ({ ...current, [request.id]: event.target.value.replace(/[^\d]/g, "") }))}
                            placeholder="Selling price"
                            className="w-36 rounded-full border border-border px-4 py-2 text-sm outline-none focus:border-accent"
                          />
                          <button type="submit" className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white">
                            {request.status === "priced" ? "Update price" : "Confirm price"}
                          </button>
                          </div>
                        </form>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}

        {section === "customers" && (
          <section>
            <h2 className="font-display text-lg font-bold">Customers</h2>
            {customers.length === 0 ? (
              <p className="mt-4 text-sm text-muted">No customer accounts yet.</p>
            ) : (
              <ul className="mt-2 divide-y divide-border">
                {customers.map((customer) => (
                  <li key={customer.id} className="flex items-baseline justify-between gap-3 py-3 text-sm">
                    <span>
                      <span className="block font-medium">{customer.name}</span>
                      <span className="block text-muted">{customer.email}</span>
                    </span>
                    <span className="shrink-0 text-muted">{when(customer.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </main>
      </div>
      {orders.find((order) => order.id === openOrder) && (
        <OrderSheet
          order={orders.find((order) => order.id === openOrder)!}
          onClose={() => { setOpenOrder(""); setStatusNote(""); }}
          onStatus={changeStatus}
          statusNote={statusNote}
        />
      )}
    </div>
  );
}

function contentsOf(product: CatalogProduct) {
  const lines = product.detailGroups?.length
    ? product.detailGroups.flatMap((group) => group.items)
    : product.details ?? [];
  return lines.join("\n");
}

function ForecastView({ forecast }: { forecast: Forecast | null }) {
  if (!forecast) return <p className="text-sm text-muted">Reading the sales history…</p>;
  const tracked = forecast.products.filter((product) => product.stock !== null);
  const covered = tracked.filter((product) => !product.short).length;
  return (
    <section>
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold">Demand forecast</h2>
          <p className="mt-1 max-w-xl text-sm leading-6 text-muted">{forecast.reason}</p>
        </div>
        <p className="shrink-0 text-xs font-medium text-muted">Next {forecast.horizonDays} days</p>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Gifts sold" value={String(forecast.units)} note={forecast.method} />
        <Kpi label="Sales" value={formatRs(forecast.revenue)} note="From gift prices" />
        <Kpi label="Forecast" value={String(forecast.forecastUnits)} note={`Next ${forecast.horizonDays} days`} />
        <Kpi label="May run short" value={String(forecast.products.filter((product) => product.short).length)} note="Forecast above stock" />
      </div>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_18rem]">
        <div className="rounded-2xl bg-surface px-4 py-4 sm:px-5">
          <h3 className="font-display text-base font-bold">Demand</h3>
          <p className="text-xs text-muted">Gifts sold each day</p>
          <DemandChart points={forecast.days} />
        </div>
        <div className="rounded-2xl bg-surface px-4 py-4 sm:px-5">
          <h3 className="font-display text-base font-bold">Stock</h3>
          <p className="mt-1 text-sm text-muted">
            {tracked.length === 0 ? "No catalog gifts in these sales." : `${covered}/${tracked.length} have enough for the forecast`}
          </p>
          <ul className="mt-4 space-y-3">
            {forecast.products.map((product) => (
              <li key={product.id || product.name}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate font-medium">{product.name}</span>
                  <span className={product.short ? "text-accent" : "text-muted"}>
                    {product.stock === null ? "Custom" : product.short ? "Short" : "Enough"}
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div
                    className={product.short ? "h-full rounded-full bg-accent" : "h-full rounded-full bg-primary"}
                    style={{ width: stockWidth(product) }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <div className="rounded-2xl bg-secondary px-5 py-5">
          <h3 className="font-display text-base font-bold">Insights</h3>
          <p className="mt-1 text-xs text-muted">
            {forecast.insightSource === "gemini" ? "Written by Gemini from these sales figures." : "Written from these sales figures."}
          </p>
          <ul className="mt-4 space-y-3">
            {forecast.insights.map((line) => (
              <li key={line} className="text-sm leading-6">{line}</li>
            ))}
          </ul>
        </div>
        <div className="overflow-x-auto rounded-2xl bg-surface px-4 py-4 sm:px-5">
          <h3 className="font-display text-base font-bold">Next {forecast.horizonDays} days</h3>
          <table className="mt-3 w-full text-left text-sm">
            <thead>
              <tr className="text-xs text-muted">
                <th className="py-2 pr-3 font-medium">Gift</th>
                <th className="py-2 pr-3 font-medium">Sold</th>
                <th className="py-2 pr-3 font-medium">Stock</th>
                <th className="py-2 font-medium">Forecast</th>
              </tr>
            </thead>
            <tbody>
              {forecast.products.map((product) => (
                <tr key={product.id || product.name} className="border-t border-border">
                  <td className="py-2.5 pr-3 font-medium">{product.name}</td>
                  <td className="py-2.5 pr-3">{product.sold}</td>
                  <td className="py-2.5 pr-3">{product.stock === null ? "—" : product.stock}</td>
                  <td className="py-2.5">{product.forecast}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function stockWidth(product: ForecastRow) {
  if (product.stock === null) return "0%";
  const scale = Math.max(product.stock, product.forecast, 1);
  return `${Math.max(8, Math.round((product.forecast / scale) * 100))}%`;
}

function Kpi({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-2xl bg-surface px-4 py-4">
      <p className="text-xs tracking-wide text-muted uppercase">{label}</p>
      <p className="mt-2 font-display text-2xl font-bold">{value}</p>
      <p className="mt-1 text-xs text-muted">{note}</p>
    </div>
  );
}

function DemandChart({ points }: { points: ForecastDay[] }) {
  const width = 320;
  const height = 140;
  const peak = Math.max(1, ...points.map((point) => point.quantity));
  const step = points.length > 1 ? width / (points.length - 1) : width;
  const coords = points.map((point, index) => {
    const x = index * step;
    const y = height - (point.quantity / peak) * (height - 20) - 10;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = `M${coords.join(" L")}`;
  const area = `${line} L${width},${height} L0,${height} Z`;
  return (
    <div className="mt-4">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-40 w-full text-primary" role="img" aria-label="Gifts sold each day">
        <path d={area} className="fill-primary/15" />
        <path d={line} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
      <div className="mt-1 flex justify-between text-xs text-muted">
        <span>{points[0]?.label}</span>
        <span>{points[points.length - 1]?.label}</span>
      </div>
    </div>
  );
}

function Count({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-display text-3xl font-bold">{value}</p>
      <p className="text-xs tracking-wide text-muted uppercase">{label}</p>
    </div>
  );
}

function GiftThumb({ item, className, icon = 18 }: { item?: OrderItem; className: string; icon?: number }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    setBroken(false);
  }, [item?.id, item?.imageUrl]);
  if (item?.imageUrl && !broken) {
    return <img src={item.imageUrl} alt="" onError={() => setBroken(true)} className={className} />;
  }
  return (
    <span className={`flex items-center justify-center bg-secondary text-primary ${className}`}>
      <Gift size={icon} />
    </span>
  );
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function shortOrder(id: string) {
  const digits = id.replace(/\D/g, "");
  return `#${digits.slice(-4) || id}`;
}

function PostalCode({ code, city }: { code?: string; city?: string }) {
  const alert = postalCodeError(code, city);
  if (alert) {
    return <span className="font-semibold text-accent">{code?.trim() || "Missing"}</span>;
  }
  return <span>{code}</span>;
}

function StatusMark({ status }: { status: string }) {
  const dot = status === "cancelled" || status === "refunded" ? "bg-accent" : status === "delivered" ? "bg-primary" : status === "processing" ? "bg-gold" : "bg-muted";
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {titleStatus(status)}
    </span>
  );
}

function OrdersDesk({ orders, onOpen }: { orders: AdminOrder[]; onOpen: (id: string) => void }) {
  const [status, setStatus] = useState("all");
  const shown = status === "all" ? orders : orders.filter((order) => order.status === status);
  return (
    <section>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold">Orders</h2>
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          aria-label="Status"
          className="rounded-full border border-border bg-surface px-3 py-1.5 text-sm outline-none"
        >
          <option value="all">All statuses</option>
          {STATUSES.map((item) => (
            <option key={item} value={item}>
              {titleStatus(item)}
            </option>
          ))}
          <option value="cancelled">Cancelled</option>
        </select>
      </div>
      <OrderTable orders={shown} onOpen={onOpen} />
      {shown.length === 0 && <p className="mt-6 text-sm text-muted">No orders for that status.</p>}
    </section>
  );
}

function OrderTable({ orders, onOpen }: { orders: AdminOrder[]; onOpen: (id: string) => void }) {
  if (orders.length === 0) return null;
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead>
          <tr className="text-xs tracking-wide text-muted">
            <th className="py-2 pr-3 font-medium">Order</th>
            <th className="py-2 pr-3 font-medium">Customer</th>
            <th className="py-2 pr-3 font-medium">Payment</th>
            <th className="py-2 pr-3 font-medium">Status</th>
            <th className="py-2 pr-3 font-medium">Postal code</th>
            <th className="py-2 pr-3 font-medium">Gift</th>
            <th className="py-2 text-right font-medium">Total</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            const gift = order.items[0];
            const extra = order.items.length - 1;
            return (
              <tr
                key={order.id}
                tabIndex={0}
                onClick={() => onOpen(order.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") onOpen(order.id);
                }}
                className="cursor-pointer border-t border-border align-middle hover:bg-secondary/40"
              >
                <td className="py-3 pr-3">
                  <span className="block font-semibold">{shortOrder(order.id)}</span>
                  <span className="block text-xs text-muted">{when(order.placedAt)}</span>
                </td>
                <td className="py-3 pr-3">
                  <span className="flex items-center gap-2">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-secondary text-[11px] font-semibold text-primary">
                      {initials(order.deliveryName)}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{order.deliveryName}</span>
                      <span className="block truncate text-xs text-muted">{order.email}</span>
                    </span>
                  </span>
                </td>
                <td className="py-3 pr-3 whitespace-nowrap">{paymentLabel(order.paymentMethod)}</td>
                <td className="py-3 pr-3">
                  <StatusMark status={order.status} />
                </td>
                <td className="py-3 pr-3 whitespace-nowrap">
                  <PostalCode code={order.deliveryPostalCode} city={order.deliveryCity} />
                </td>
                <td className="py-3 pr-3">
                  <span className="flex items-center gap-2">
                    <GiftThumb item={gift} icon={16} className="h-9 w-9 shrink-0 rounded-lg object-cover" />
                    <span className="min-w-0">
                      <span className="block max-w-[180px] truncate">{gift?.name}</span>
                      {extra > 0 && <span className="block text-xs text-muted">+{extra} more</span>}
                    </span>
                  </span>
                </td>
                <td className="py-3 text-right font-semibold whitespace-nowrap">{formatRs(order.total)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function OrderSheet({
  order,
  onClose,
  onStatus,
  statusNote,
}: {
  order: AdminOrder;
  onClose: () => void;
  onStatus: (id: string, status: string) => void;
  statusNote: string;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const address = [order.deliveryAddress, order.deliveryCity].filter(Boolean).join(", ");
  const postalAlert = postalCodeError(order.deliveryPostalCode, order.deliveryCity);

  return (
    <div className="fixed inset-0 z-30">
      <button type="button" aria-label="Close order" className="absolute inset-0 bg-ink/25" onClick={onClose} />
      <aside className="absolute top-3 right-3 bottom-3 flex w-[min(100%-1.5rem,26rem)] flex-col overflow-hidden rounded-2xl bg-surface shadow-2xl">
        <div className="flex items-start justify-between gap-3 px-5 pt-5">
          <div>
            <h2 className="font-display text-xl font-bold">Order {shortOrder(order.id)}</h2>
            <p className="mt-1 text-xs text-muted">{order.id}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="text-ink">
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">
          <p className="text-sm font-semibold">
            Order items <span className="text-muted">{order.items.length}</span>
          </p>
          <ul className="mt-3 space-y-4">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center gap-3">
                <GiftThumb item={item} className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{item.name}</span>
                  <span className="text-xs text-muted">× {item.quantity}</span>
                </span>
                <span className="text-sm font-semibold">{formatRs(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-1 border-t border-border pt-3 text-sm text-muted">
            <p className="flex justify-between"><span>Subtotal</span><span>{formatRs(order.subtotal)}</span></p>
            {order.discount > 0 && (
              <p className="flex justify-between"><span>Discount</span><span>−{formatRs(order.discount)}</span></p>
            )}
            <p className="flex justify-between"><span>Shipping</span><span>{formatRs(order.shipping)}</span></p>
            <p className="flex justify-between pt-1 text-base font-semibold text-ink">
              <span>Total</span>
              <span>{formatRs(order.total)}</span>
            </p>
          </div>
          <h3 className="mt-6 text-sm font-semibold">Contacts</h3>
          <dl className="mt-2 space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Customer</dt>
              <dd className="text-right">{order.deliveryName}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Email</dt>
              <dd className="text-right break-all">{order.deliveryEmail || order.email}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Phone</dt>
              <dd>{order.deliveryPhone}</dd>
            </div>
          </dl>
          <h3 className="mt-6 text-sm font-semibold">Delivery</h3>
          <p className="mt-2 text-sm leading-6 text-muted">{address}</p>
          <div className="mt-2 flex items-center justify-between gap-3 text-sm">
            <span className="text-muted">Postal code</span>
            <PostalCode code={order.deliveryPostalCode} city={order.deliveryCity} />
          </div>
          {postalAlert && (
            <p role="alert" className="mt-2 rounded-xl bg-accent/10 px-3 py-2 text-sm font-medium text-accent">
              {postalAlert}
            </p>
          )}
          <p className="mt-1 text-sm text-muted">{paymentLabel(order.paymentMethod)}</p>
          <h3 className="mt-6 text-sm font-semibold">Status history</h3>
          <ol className="mt-2 space-y-1 text-sm">
            {historyInOrder(order.history).map((event, index) => (
              <li key={`${event.createdAt}-${index}`} className="text-muted">
                <span className="text-ink">{titleStatus(event.status)}</span> · {when(event.createdAt)}
              </li>
            ))}
          </ol>
          <div className="mt-4 flex flex-wrap gap-2">
            {STATUSES.map((status) => {
              const ticked = order.status === status;
              return (
                <button
                  key={status}
                  type="button"
                  aria-pressed={ticked}
                  onClick={() => onStatus(order.id, status)}
                  className={
                    ticked
                      ? "rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-white"
                      : "rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold text-ink"
                  }
                >
                  {titleStatus(status)}
                </button>
              );
            })}
          </div>
          {statusNote && <p className="mt-2 text-xs text-accent">{statusNote}</p>}
        </div>
      </aside>
    </div>
  );
}
