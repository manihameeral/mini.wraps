import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ChartLine, ClipboardList, Gift, LayoutDashboard, LogOut, Menu, Package, Tag, Users, X, type LucideIcon } from "lucide-react";
import { CATEGORIES, type Category } from "../data/products";
import { EMAIL_CODE_NEEDED, useAuth } from "../context/AuthContext";
import { refreshCatalog, type CatalogProduct } from "../lib/catalog";
import { shopFetch } from "../lib/shopApi";
import { formatRs } from "../lib/cn";
import { postalCodeError } from "../lib/postal";
import { OffersDesk } from "./AdminOffers";
import { AuthDivider, AuthError, AuthField, AuthPassword, AuthSubmit } from "../components/AuthScreen";
import { GoogleAuthButton } from "../components/GoogleAuthButton";

const OWNER_EMAIL = "manihameeral@gmail.com";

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
      { id: "forecast", label: "Analytics", icon: ChartLine },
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

type SalesPeriod = "today" | "week" | "month" | "year";
type ForecastRow = {
  id: string;
  name: string;
  price: number;
  occasion: string;
  sold: number;
  revenue?: number;
  predicted?: number;
  stock: number | null;
  forecast: number;
  short: boolean;
};
type ForecastDay = { label: string; quantity: number };
type ForecastShare = { label: string; quantity: number };
type Forecast = {
  period?: SalesPeriod;
  periodLabel?: string;
  seriesLabel?: string;
  orders?: number;
  method: string;
  modelNote?: string;
  predictedUnits?: number;
  predictedRevenue?: number;
  trainedDays?: number;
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
  weekdays?: ForecastShare[];
  occasions?: ForecastShare[];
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

function OwnerLock({ notice }: { notice?: string }) {
  const { user, login, confirmEmail, sendOwnerPasswordCode, saveOwnerPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [needsCode, setNeedsCode] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [error, setError] = useState<string | null>(
    notice && notice !== "Not logged in." ? notice : null,
  );
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user && user.role !== "admin") {
      setError("Only the shop owner can open this desk.");
    }
  }, [user]);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const entered = email.trim().toLowerCase();
    if (entered !== OWNER_EMAIL) {
      setError("Only the shop owner can open this desk.");
      return;
    }
    if (!password) {
      setError("Enter the password for this account.");
      return;
    }
    setBusy(true);
    setError(null);
    const err = await login(entered, password);
    setBusy(false);
    if (err === EMAIL_CODE_NEEDED) {
      setNeedsCode(true);
      setError(null);
      return;
    }
    if (err === "Set a shop password for the live server.") {
      setError("The live shop does not have your password yet. Email yourself a code, then save the password you want to use.");
      setSavingPassword(true);
      return;
    }
    if (err === "Invalid email or password.") {
      setError("That password is not the one saved for this shop account.");
      setSavingPassword(true);
      return;
    }
    if (err) setError(err);
  };

  const sendPasswordCode = async () => {
    setBusy(true);
    setError(null);
    const err = await sendOwnerPasswordCode(email.trim().toLowerCase());
    setBusy(false);
    if (err) {
      setError(err);
      return;
    }
    setNeedsCode(true);
    setPassword("");
  };

  const savePassword = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const err = await saveOwnerPassword(email.trim().toLowerCase(), code, password);
    setBusy(false);
    if (err) setError(err);
  };

  const confirm = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const err = await confirmEmail(email.trim().toLowerCase(), code);
    setBusy(false);
    if (err) setError(err);
  };

  if (needsCode) {
    return (
      <main className="grid min-h-svh place-items-center bg-cream px-6">
        <div className="w-full max-w-sm text-center">
          <h1 className="font-display text-2xl font-bold text-ink">Admin</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            {savingPassword
              ? "Enter the code from your email, then the password you want to use for this shop."
              : `Enter the code sent to ${email.trim().toLowerCase()}.`}
          </p>
          <form onSubmit={savingPassword ? savePassword : confirm} className="mt-6 text-left">
            <AuthError message={error} />
            <AuthField
              label="Code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="6-digit code"
              inputMode="numeric"
              autoComplete="one-time-code"
            />
            {savingPassword && (
              <AuthPassword
                label="New shop password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 6 characters"
                name="new-password"
                autoComplete="new-password"
              />
            )}
            <AuthSubmit disabled={busy}>{busy ? "Checking…" : savingPassword ? "Save password" : "Confirm email"}</AuthSubmit>
          </form>
          <Link to="/" className="mt-6 inline-block text-sm font-semibold text-primary">
            Back to the shop
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="grid min-h-svh place-items-center bg-cream px-6">
      <div className="w-full max-w-sm text-center">
        <h1 className="font-display text-2xl font-bold text-ink">Admin</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Enter the shop owner's email and password.
        </p>
        <form onSubmit={onSubmit} className="mt-6 text-left">
          <AuthError message={error} />
          <AuthField
            label="Email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            type="email"
            name="email"
            autoComplete="username"
          />
          <AuthPassword
            label="Password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            name="password"
            autoComplete="current-password"
          />
          <AuthSubmit disabled={busy}>{busy ? "Checking…" : "Open the desk"}</AuthSubmit>
          <AuthDivider />
          <GoogleAuthButton onError={setError} disabled={busy} />
          {savingPassword && (
            <button
              type="button"
              onClick={() => void sendPasswordCode()}
              disabled={busy}
              className="mt-4 w-full text-sm font-semibold text-primary"
            >
              Email me a code to save a new password
            </button>
          )}
        </form>
        <Link to="/" className="mt-6 inline-block text-sm font-semibold text-primary">
          Back to the shop
        </Link>
      </div>
    </main>
  );
}

export default function AdminPage() {
  const { user, loading, logout } = useAuth();
  const [section, setSection] = useState<Section>("overview");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customRequests, setCustomRequests] = useState<CustomRequest[]>([]);
  const [quotePrice, setQuotePrice] = useState<Record<string, string>>({});
  const [quoteNote, setQuoteNote] = useState<Record<string, string>>({});
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [salesPeriod, setSalesPeriod] = useState<SalesPeriod>("today");
  const [gate, setGate] = useState("");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState("");
  const [openOrder, setOpenOrder] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [statusFailed, setStatusFailed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (loading || user?.role !== "admin") return;
    setGate("");
    let cancelled = false;
    void (async () => {
      const [desk, catalog, history, people, custom] = await Promise.all([
        shopFetch("admin"),
        shopFetch("admin-products"),
        shopFetch("admin-orders"),
        shopFetch("admin-customers"),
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
    })();
    return () => {
      cancelled = true;
    };
  }, [loading, user?.role]);

  useEffect(() => {
    if (loading || user?.role !== "admin") return;
    let cancelled = false;
    void (async () => {
      const outlook = await shopFetch("forecast", undefined, { period: salesPeriod });
      if (cancelled) return;
      if (outlook?.ok) setForecast(outlook.data as unknown as Forecast);
    })();
    return () => {
      cancelled = true;
    };
  }, [loading, user?.role, salesPeriod]);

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
    setStatusFailed(false);
    const result = await shopFetch("order-status", { id, status });
    if (!result?.ok) {
      setStatusFailed(true);
      setStatusNote(String(result?.data.error || "Could not update the status."));
      return;
    }
    const order = result.data.order as AdminOrder;
    setOrders((current) => current.map((item) => (item.id === order.id ? order : item)));
    setStatusFailed(false);
    setStatusNote(typeof result.data.mailNote === "string" ? result.data.mailNote : "");
  };

  if (loading) {
    return (
      <main className="grid min-h-svh place-items-center bg-cream px-6 text-sm text-muted">
        Opening the desk…
      </main>
    );
  }

  if (!user || user.role !== "admin" || gate) {
    return <OwnerLock notice={gate} />;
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
        <div className="border-t border-border px-2.5 py-3">
          <Link
            to="/"
            onClick={() => setMenuOpen(false)}
            className="flex w-full items-center rounded-xl px-2.5 py-2.5 text-sm font-medium text-primary hover:bg-secondary/60"
          >
            Back to shop
          </Link>
          <button
            type="button"
            onClick={() => {
              if (!window.confirm("Are you sure you want to sign out?")) return;
              setMenuOpen(false);
              void logout();
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left text-sm font-medium text-danger hover:bg-danger/10"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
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
        {section === "overview" && !summary && <p className="text-sm text-muted">Opening the desk…</p>}
        {section === "overview" && summary && (
          <section>
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
              <Count label="Gifts" value={String(summary.products)} />
              <Count label="In stock" value={String(summary.stock)} />
              <Count label="Orders" value={String(todayOrders.length)} />
              <Count label="Customers" value={String(summary.customers)} />
            </div>
            <h2 className="mt-10 font-display text-lg font-bold">Today's orders</h2>
            <OrderList orders={todayOrders} onOpen={setOpenOrder} />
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
                <li key={product.id} className="flex items-start gap-3 py-4">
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
                    <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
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
                </li>
              ))}
            </ul>
            {shown.length === 0 && <p className="mt-6 text-sm text-muted">No gifts match that search.</p>}
          </section>
        )}

        {section === "offers" && <OffersDesk />}

        {section === "orders" && (
          <OrdersDesk orders={todayOrders} onOpen={setOpenOrder} />
        )}

        {section === "forecast" && <ForecastView forecast={forecast} period={salesPeriod} onPeriod={setSalesPeriod} />}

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
          onClose={() => { setOpenOrder(""); setStatusNote(""); setStatusFailed(false); }}
          onStatus={changeStatus}
          statusNote={statusNote}
          statusFailed={statusFailed}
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

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SALES_PERIODS: Array<{ id: SalesPeriod; label: string }> = [
  { id: "today", label: "Today" },
  { id: "week", label: "Weekly" },
  { id: "month", label: "Monthly" },
  { id: "year", label: "Yearly" },
];

const CARD_PERIODS: Array<{ id: SalesPeriod; label: string }> = [
  { id: "today", label: "Today" },
  { id: "week", label: "Weekly" },
  { id: "month", label: "Monthly" },
];

function ForecastView({
  forecast,
  period,
  onPeriod,
}: {
  forecast: Forecast | null;
  period: SalesPeriod;
  onPeriod: (period: SalesPeriod) => void;
}) {
  const peakWord = period === "today" ? "hour" : period === "year" ? "month" : "day";
  const periods = (
    <div role="tablist" aria-label="Sales period" className="flex flex-wrap gap-2">
      {SALES_PERIODS.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={period === item.id}
          onClick={() => onPeriod(item.id)}
          className={
            period === item.id
              ? "rounded-full bg-[#241433] px-4 py-2 text-sm font-semibold text-[#faf5ff]"
              : "rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold text-ink"
          }
        >
          {item.label}
        </button>
      ))}
    </div>
  );
  if (!forecast || forecast.period !== period) {
    return (
      <section className="space-y-5">
        {periods}
        <p className="text-sm text-muted">Preparing the sales figures…</p>
      </section>
    );
  }
  const categories = forecast.occasions ?? [];
  const categoryTotal = categories.reduce((sum, item) => sum + item.quantity, 0);
  const weekdayMap = new Map((forecast.weekdays ?? []).map((item) => [item.label, item.quantity]));
  const weekdayPeak = Math.max(1, ...WEEKDAYS.map((day) => weekdayMap.get(day) ?? 0));
  const busiest = WEEKDAYS.reduce((best, day) => ((weekdayMap.get(day) ?? 0) > (weekdayMap.get(best) ?? 0) ? day : best), WEEKDAYS[0]);
  const busiestUnits = weekdayMap.get(busiest) ?? 0;
  const measures = [
    ["Units sold", String(forecast.units)],
    ["Orders", String(forecast.orders ?? 0)],
    ["Items", String(forecast.products.length)],
  ];
  return (
    <section className="space-y-5">
      {periods}
      <header className="overflow-hidden rounded-3xl bg-[#241433] text-[#faf5ff]">
        <div className="grid gap-8 px-6 py-7 sm:px-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-end">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#d4b3ea] uppercase">{forecast.periodLabel ?? "Sales"}</p>
            <p className="mt-5 font-display text-5xl leading-none font-semibold tabular-nums tracking-tight sm:text-6xl">{formatRs(forecast.revenue)}</p>
            <h2 className="mt-3 font-display text-xl font-medium">Recorded revenue</h2>
          </div>
          <div>
            <p className="text-sm leading-6 text-[#f4ebfb]">{forecast.reason}</p>
            <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-white/15 pt-5">
              {measures.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-[11px] tracking-[0.12em] text-[#c4a8dc] uppercase">{label}</dt>
                  <dd className="mt-1 font-display text-lg font-semibold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </header>

      <div className="rounded-3xl border border-border bg-surface px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-display text-base font-semibold">Sales forecast</h2>
          {period === "today" && <p className="text-xs text-muted">{forecast.method}</p>}
        </div>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{forecast.modelNote}</p>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-[11px] tracking-[0.14em] text-muted uppercase">Next {forecast.horizonDays} {forecast.horizonDays === 1 ? "day" : "days"}</dt>
            <dd className="mt-1 font-display text-3xl font-semibold tabular-nums">{forecast.predictedUnits ?? 0} <span className="text-base font-medium text-muted">units</span></dd>
          </div>
          <div>
            <dt className="text-[11px] tracking-[0.14em] text-muted uppercase">Predicted revenue</dt>
            <dd className="mt-1 font-display text-3xl font-semibold tabular-nums">{formatRs(forecast.predictedRevenue ?? 0)}</dd>
          </div>
        </dl>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(16rem,0.85fr)]">
        <div className="rounded-3xl border border-border bg-surface px-5 py-5 sm:px-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-base font-semibold">{forecast.seriesLabel ?? "Daily volume"}</h2>
            <p className="text-xs text-muted">{forecast.periodLabel}</p>
          </div>
          <DemandChart points={forecast.days} peakWord={peakWord} />
        </div>
        <div className="rounded-3xl border border-border bg-surface px-5 py-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold">What sold</h2>
            <div role="tablist" aria-label="Category period" className="flex flex-wrap gap-1.5">
              {CARD_PERIODS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={period === item.id}
                  onClick={() => onPeriod(item.id)}
                  className={
                    period === item.id
                      ? "rounded-full bg-[#241433] px-3 py-1.5 text-xs font-semibold text-[#faf5ff]"
                      : "rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-ink"
                  }
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <ul className="mt-4 space-y-3">
            {categories.map((item) => {
              const share = categoryTotal === 0 ? 0 : Math.round((item.quantity / categoryTotal) * 100);
              return (
                <li key={item.label}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-medium">{item.label}</span>
                    <span className="text-muted">{item.quantity === 1 ? "1 gift" : `${item.quantity} gifts`}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted">
                    {categoryTotal === 0 ? "None sold in this period" : share === 100 ? "All of the gifts sold" : share === 0 ? "None of the gifts sold" : share === 50 ? "Half of the gifts sold" : `${share}% of the gifts sold`}
                  </p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${share}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="rounded-3xl border border-border bg-surface px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-display text-base font-semibold">Demand by weekday</h2>
          <p className="text-xs text-muted">{busiestUnits ? `Highest volume: ${busiest}, ${busiestUnits} units` : "No weekday volume has been recorded."}</p>
        </div>
        <ol className="mt-4 grid grid-cols-7 gap-2">
          {WEEKDAYS.map((day) => {
            const quantity = weekdayMap.get(day) ?? 0;
            const peakDay = quantity > 0 && quantity === weekdayPeak;
            return (
              <li
                key={day}
                className={`rounded-2xl px-1 py-3 text-center ${peakDay ? "bg-primary text-white" : "bg-secondary text-ink"}`}
              >
                <p className={`text-[11px] tracking-wide uppercase ${peakDay ? "text-white/80" : "text-muted"}`}>{day.slice(0, 3)}</p>
                <p className="mt-1 font-display text-lg font-semibold tabular-nums">{quantity}</p>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="overflow-hidden rounded-3xl border border-border bg-surface">
        <h2 className="px-5 pt-5 font-display text-base font-semibold sm:px-6">Items sold, {forecast.periodLabel?.toLowerCase()}</h2>
        <div className="mt-3 overflow-x-auto px-2 pb-2 sm:px-3">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead>
              <tr className="text-[11px] tracking-[0.14em] text-muted uppercase">
                <th className="px-3 py-2 font-medium">Item</th>
                <th className="px-3 py-2 font-medium">Category</th>
                <th className="px-3 py-2 text-right font-medium">Units sold</th>
                <th className="px-3 py-2 text-right font-medium">Revenue</th>
                <th className="px-3 py-2 text-right font-medium">Predicted</th>
                <th className="px-3 py-2 text-right font-medium">Predicted revenue</th>
                <th className="px-3 py-2 text-right font-medium">Stock</th>
              </tr>
            </thead>
            <tbody>
              {forecast.products.map((product) => (
                <tr key={product.id || product.name} className="border-t border-border">
                  <td className="px-3 py-3 font-medium">{product.name}</td>
                  <td className="px-3 py-3 text-muted">{product.occasion}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{product.sold}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{formatRs(product.revenue ?? 0)}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{product.predicted ?? product.forecast}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{formatRs(Math.round((product.predicted ?? product.forecast) * (product.price || 0)))}</td>
                  <td className={`px-3 py-3 text-right tabular-nums ${product.short ? "font-semibold text-accent" : ""}`}>{product.stock === null ? "—" : product.stock}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {forecast.insights.length > 0 && (
        <div className="rounded-3xl bg-secondary px-5 py-5 sm:px-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-display text-base font-semibold">Assessment</h2>
            <p className="text-xs text-muted">Prepared from recorded sales</p>
          </div>
          <ol className="mt-4 space-y-3">
            {forecast.insights.map((line, index) => (
              <li key={line} className="grid grid-cols-[2rem_1fr] gap-2 text-sm leading-6">
                <span className="font-display font-semibold text-primary tabular-nums">{String(index + 1).padStart(2, "0")}</span>
                <span>{line}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

function DemandChart({ points, peakWord }: { points: ForecastDay[]; peakWord: string }) {
  const width = 640;
  const height = 168;
  const padTop = 16;
  const peak = Math.max(0, ...points.map((point) => point.quantity));
  const scale = Math.max(1, peak);
  const gap = 10;
  const barWidth = points.length ? (width - gap * (points.length - 1)) / points.length : width;
  const sold = points.filter((point) => point.quantity > 0).map((point) => `${point.label}: ${point.quantity}`);
  return (
    <div className="mt-4">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-44 w-full" role="img" aria-label={sold.length ? sold.join(", ") : "No units recorded in the last 14 days"}>
        <line x1="0" y1={height - 1} x2={width} y2={height - 1} className="stroke-border" strokeWidth="1" />
        {points.map((point, index) => {
          const barHeight = point.quantity === 0 ? 0 : Math.max(6, (point.quantity / scale) * (height - padTop - 8));
          const x = index * (barWidth + gap);
          return (
            <g key={`${point.label}-${index}`}>
              {point.quantity > 0 && (
                <text x={x + barWidth / 2} y={height - barHeight - 6} textAnchor="middle" fontSize="11" className="fill-muted">
                  {point.quantity}
                </text>
              )}
              <rect
                x={x}
                y={point.quantity ? height - barHeight - 1 : height - 3}
                width={barWidth}
                height={point.quantity ? barHeight : 2}
                rx="1"
                className={point.quantity ? "fill-primary" : "fill-border"}
              />
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex justify-between text-[11px] text-muted">
        <span>{points[0]?.label}</span>
        <span>{peak > 0 ? `Highest ${peakWord} ${peak}` : "No units"}</span>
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
      <OrderList orders={shown} onOpen={onOpen} />
      {shown.length === 0 && <p className="mt-6 text-sm text-muted">No orders for that status.</p>}
    </section>
  );
}

function OrderList({ orders, onOpen }: { orders: AdminOrder[]; onOpen: (id: string) => void }) {
  if (orders.length === 0) return null;
  return (
    <>
      <ul className="mt-4 space-y-3 md:hidden">
        {orders.map((order) => (
          <li key={order.id}>
            <button
              type="button"
              onClick={() => onOpen(order.id)}
              className="w-full rounded-2xl border border-border bg-surface px-4 py-3 text-left"
            >
              <span className="flex items-center justify-between gap-3">
                <span className="font-semibold">{shortOrder(order.id)}</span>
                <span className="font-semibold">{formatRs(order.total)}</span>
              </span>
              <span className="mt-1 block truncate text-sm">{order.deliveryName}</span>
              <span className="mt-2 flex items-center justify-between gap-3 text-xs text-muted">
                <span>{when(order.placedAt)}</span>
                <StatusMark status={order.status} />
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="hidden md:block">
        <OrderTable orders={orders} onOpen={onOpen} />
      </div>
    </>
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
  statusFailed,
}: {
  order: AdminOrder;
  onClose: () => void;
  onStatus: (id: string, status: string) => void;
  statusNote: string;
  statusFailed: boolean;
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
          {statusNote && <p className={`mt-2 text-xs ${statusFailed ? "text-accent" : "text-muted"}`}>{statusNote}</p>}
        </div>
      </aside>
    </div>
  );
}
