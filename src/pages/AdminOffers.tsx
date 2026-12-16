import { useEffect, useState } from "react";
import type { Deal } from "../data/deals";
import { shopFetch } from "../lib/shopApi";

type StoredCoupon = { code: string; off: number; active: boolean };
type DeskDeal = Deal & { visible: boolean };

type CouponDraft = { code: string; percent: string; active: boolean; existing: boolean };
type DealForm = {
  id: string;
  title: string;
  badge: string;
  summary: string;
  description: string;
  price: string;
  oldPrice: string;
  notice: string;
  category: string;
  imageUrl: string;
  includes: string;
  terms: string;
  visible: boolean;
  copyFrom: string;
};

const FIELD = "w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm outline-none";

function rupeeValue(label?: string) {
  return label?.replace(/[^\d]/g, "") ?? "";
}

function blankDeal(): DealForm {
  return {
    id: "",
    title: "",
    badge: "",
    summary: "",
    description: "",
    price: "",
    oldPrice: "",
    notice: "",
    category: "",
    imageUrl: "",
    includes: "",
    terms: "",
    visible: true,
    copyFrom: "",
  };
}

function formFromDeal(deal: DeskDeal): DealForm {
  return {
    id: deal.id,
    title: deal.title,
    badge: deal.badge,
    summary: deal.summary,
    description: deal.description,
    price: rupeeValue(deal.price),
    oldPrice: rupeeValue(deal.oldPrice),
    notice: deal.notice ?? "",
    category: deal.category ?? "",
    imageUrl: deal.images[0] ?? "",
    includes: deal.includes.join("\n"),
    terms: (deal.terms ?? []).join("\n"),
    visible: deal.visible,
    copyFrom: "",
  };
}

export function OffersDesk() {
  const [coupons, setCoupons] = useState<StoredCoupon[]>([]);
  const [deals, setDeals] = useState<DeskDeal[]>([]);
  const [couponDraft, setCouponDraft] = useState<CouponDraft | null>(null);
  const [dealDraft, setDealDraft] = useState<DealForm | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingCoupon, setPendingCoupon] = useState("");
  const [pendingDeal, setPendingDeal] = useState("");

  const load = async () => {
    const result = await shopFetch("admin-offers");
    if (!result?.ok) {
      setError(String(result?.data.error || "Could not open offers."));
      return;
    }
    setCoupons((result.data.coupons as StoredCoupon[]) ?? []);
    setDeals((result.data.deals as DeskDeal[]) ?? []);
  };

  useEffect(() => {
    void load();
  }, []);

  const saveCoupon = async () => {
    if (!couponDraft) return;
    setSaving(true);
    setError("");
    setNotice("");
    const result = await shopFetch("save-coupon", {
      code: couponDraft.code,
      percent: Number(couponDraft.percent),
      active: couponDraft.active,
    });
    setSaving(false);
    if (!result?.ok) {
      setError(String(result?.data.error || "Could not save this coupon."));
      return;
    }
    const coupon = result.data.coupon as StoredCoupon;
    if (typeof result.data.mailNote === "string" && result.data.mailNote) setNotice(result.data.mailNote);
    setCoupons((current) => {
      const rest = current.filter((item) => item.code !== coupon.code);
      return [...rest, coupon].sort((a, b) => a.code.localeCompare(b.code));
    });
    setCouponDraft(null);
  };

  const removeCoupon = async (code: string) => {
    const result = await shopFetch("delete-coupon", { code });
    if (!result?.ok) {
      setError(String(result?.data.error || "Could not delete this coupon."));
      return;
    }
    setCoupons((current) => current.filter((item) => item.code !== code));
    setPendingCoupon("");
    if (couponDraft?.code === code) setCouponDraft(null);
  };

  const saveDeal = async () => {
    if (!dealDraft) return;
    setSaving(true);
    setError("");
    setNotice("");
    const result = await shopFetch("save-deal", {
      id: dealDraft.id || undefined,
      title: dealDraft.title,
      badge: dealDraft.badge,
      summary: dealDraft.summary,
      description: dealDraft.description,
      price: Number(dealDraft.price),
      oldPrice: dealDraft.oldPrice ? Number(dealDraft.oldPrice) : undefined,
      notice: dealDraft.notice,
      category: dealDraft.category,
      imageUrl: dealDraft.imageUrl,
      includes: dealDraft.includes.split("\n"),
      terms: dealDraft.terms.split("\n"),
      visible: dealDraft.visible,
      copyFrom: dealDraft.copyFrom || undefined,
    });
    setSaving(false);
    if (!result?.ok) {
      setError(String(result?.data.error || "Could not save this offer."));
      return;
    }
    const deal = result.data.deal as DeskDeal;
    if (typeof result.data.mailNote === "string" && result.data.mailNote) setNotice(result.data.mailNote);
    setDeals((current) => {
      const rest = current.filter((item) => item.id !== deal.id);
      return dealDraft.id ? current.map((item) => (item.id === deal.id ? deal : item)) : [deal, ...rest];
    });
    setDealDraft(null);
  };

  const archiveDeal = async (deal: DeskDeal) => {
    const result = await shopFetch("archive-deal", { id: deal.id, archived: deal.visible });
    if (!result?.ok) {
      setError(String(result?.data.error || "Could not archive this offer."));
      return;
    }
    setDeals((current) => current.map((item) => (item.id === deal.id ? { ...item, visible: !deal.visible } : item)));
    if (typeof result.data.mailNote === "string" && result.data.mailNote) setNotice(result.data.mailNote);
  };

  const removeDeal = async (id: string) => {
    const result = await shopFetch("delete-deal", { id });
    if (!result?.ok) {
      setError(String(result?.data.error || "Could not delete this offer."));
      return;
    }
    setDeals((current) => current.filter((item) => item.id !== id));
    setPendingDeal("");
    if (dealDraft?.id === id) setDealDraft(null);
  };

  return (
    <div className="space-y-12">
      {notice && <p className="text-sm font-medium text-ink">{notice}</p>}
      <section>
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold">Coupon codes</h2>
            <p className="mt-1 text-sm text-muted">Customers enter a code at checkout. Saving an active code emails subscribers.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setError("");
              setDealDraft(null);
              setCouponDraft({ code: "", percent: "10", active: true, existing: false });
            }}
            className="shrink-0 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white"
          >
            Add code
          </button>
        </div>
        {couponDraft && (
          <form
            className="mt-5 grid gap-3 sm:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault();
              void saveCoupon();
            }}
          >
            <label className="text-sm">
              <span className="mb-1 block text-xs text-muted">Code</span>
              <input
                value={couponDraft.code}
                disabled={couponDraft.existing}
                onChange={(event) => setCouponDraft({ ...couponDraft, code: event.target.value.toUpperCase() })}
                className={FIELD}
              />
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-xs text-muted">Percent off</span>
              <input
                inputMode="numeric"
                value={couponDraft.percent}
                onChange={(event) => setCouponDraft({ ...couponDraft, percent: event.target.value })}
                className={FIELD}
              />
            </label>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input
                type="checkbox"
                checked={couponDraft.active}
                onChange={(event) => setCouponDraft({ ...couponDraft, active: event.target.checked })}
              />
              Customers can use this code
            </label>
            <div className="flex gap-3 sm:col-span-2">
              <button type="submit" disabled={saving} className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">
                {saving ? "Saving…" : "Save"}
              </button>
              <button type="button" onClick={() => setCouponDraft(null)} className="rounded-full px-4 py-2 text-sm text-muted">
                Cancel
              </button>
            </div>
          </form>
        )}
        <ul className="mt-4 divide-y divide-border">
          {coupons.map((coupon) => (
            <li key={coupon.code} className="flex items-center justify-between gap-3 py-3 text-sm">
              <span>
                <span className="font-medium">{coupon.code}</span>
                <span className="ml-2 text-muted">{Math.round(coupon.off * 100)}% off · {coupon.active ? "On" : "Off"}</span>
              </span>
              {pendingCoupon === coupon.code ? (
                <span className="flex items-center gap-3">
                  <button type="button" onClick={() => void removeCoupon(coupon.code)} className="font-semibold text-accent">
                    Delete
                  </button>
                  <button type="button" onClick={() => setPendingCoupon("")} className="text-muted">
                    Keep
                  </button>
                </span>
              ) : (
                <span className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setDealDraft(null);
                      setCouponDraft({
                        code: coupon.code,
                        percent: String(Math.round(coupon.off * 100)),
                        active: coupon.active,
                        existing: true,
                      });
                    }}
                    className="font-semibold text-primary"
                  >
                    Edit
                  </button>
                  <button type="button" onClick={() => setPendingCoupon(coupon.code)} className="font-semibold text-accent">
                    Delete
                  </button>
                </span>
              )}
            </li>
          ))}
        </ul>
        {coupons.length === 0 && <p className="mt-4 text-sm text-muted">No coupon codes yet.</p>}
      </section>

      <section>
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold">Deals</h2>
            <p className="mt-1 max-w-xl text-sm leading-6 text-muted">
              A shown offer appears in the shop. Saving a new or updated offer emails subscribers.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setError("");
              setCouponDraft(null);
              setDealDraft(blankDeal());
            }}
            className="shrink-0 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white"
          >
            Add offer
          </button>
        </div>
        {dealDraft && (
          <form
            className="mt-5 grid gap-3 sm:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault();
              void saveDeal();
            }}
          >
            <label className="text-sm sm:col-span-2">
              <span className="mb-1 block text-xs text-muted">Name</span>
              <input value={dealDraft.title} onChange={(event) => setDealDraft({ ...dealDraft, title: event.target.value })} className={FIELD} />
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-xs text-muted">Badge</span>
              <input value={dealDraft.badge} onChange={(event) => setDealDraft({ ...dealDraft, badge: event.target.value })} className={FIELD} />
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-xs text-muted">Category</span>
              <input value={dealDraft.category} onChange={(event) => setDealDraft({ ...dealDraft, category: event.target.value })} className={FIELD} />
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-xs text-muted">Price (Rs)</span>
              <input inputMode="numeric" value={dealDraft.price} onChange={(event) => setDealDraft({ ...dealDraft, price: event.target.value })} className={FIELD} />
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-xs text-muted">Old price (Rs)</span>
              <input inputMode="numeric" value={dealDraft.oldPrice} onChange={(event) => setDealDraft({ ...dealDraft, oldPrice: event.target.value })} className={FIELD} />
            </label>
            <label className="text-sm sm:col-span-2">
              <span className="mb-1 block text-xs text-muted">Summary</span>
              <input value={dealDraft.summary} onChange={(event) => setDealDraft({ ...dealDraft, summary: event.target.value })} className={FIELD} />
            </label>
            <label className="text-sm sm:col-span-2">
              <span className="mb-1 block text-xs text-muted">Description</span>
              <textarea value={dealDraft.description} onChange={(event) => setDealDraft({ ...dealDraft, description: event.target.value })} rows={3} className={FIELD} />
            </label>
            <label className="text-sm sm:col-span-2">
              <span className="mb-1 block text-xs text-muted">Image</span>
              <input value={dealDraft.imageUrl} onChange={(event) => setDealDraft({ ...dealDraft, imageUrl: event.target.value })} className={FIELD} />
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-xs text-muted">Included, one per line</span>
              <textarea value={dealDraft.includes} onChange={(event) => setDealDraft({ ...dealDraft, includes: event.target.value })} rows={4} className={FIELD} />
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-xs text-muted">Terms, one per line</span>
              <textarea value={dealDraft.terms} onChange={(event) => setDealDraft({ ...dealDraft, terms: event.target.value })} rows={4} className={FIELD} />
            </label>
            <label className="text-sm sm:col-span-2">
              <span className="mb-1 block text-xs text-muted">Note on the offer page</span>
              <input value={dealDraft.notice} onChange={(event) => setDealDraft({ ...dealDraft, notice: event.target.value })} className={FIELD} />
            </label>
            {!dealDraft.id && (
              <label className="text-sm sm:col-span-2">
                <span className="mb-1 block text-xs text-muted">Customer questions</span>
                <select value={dealDraft.copyFrom} onChange={(event) => setDealDraft({ ...dealDraft, copyFrom: event.target.value })} className={FIELD}>
                  <option value="">No extra questions. Add the offer straight to the cart.</option>
                  {deals.map((deal) => (
                    <option key={deal.id} value={deal.id}>
                      Copy questions from {deal.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" checked={dealDraft.visible} onChange={(event) => setDealDraft({ ...dealDraft, visible: event.target.checked })} />
              Show this offer in the shop
            </label>
            {error && <p className="text-sm text-accent sm:col-span-2">{error}</p>}
            <div className="flex gap-3 sm:col-span-2">
              <button type="submit" disabled={saving} className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">
                {saving ? "Saving…" : "Save"}
              </button>
              <button type="button" onClick={() => { setDealDraft(null); setError(""); }} className="rounded-full px-4 py-2 text-sm text-muted">
                Cancel
              </button>
            </div>
          </form>
        )}
        <ul className="mt-4 divide-y divide-border">
          {deals.map((deal) => (
            <li key={deal.id} className="flex items-center gap-3 py-4">
              {deal.images[0] ? (
                <img src={deal.images[0]} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
              ) : (
                <span className="h-14 w-14 shrink-0 rounded-xl bg-secondary" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{deal.title}</span>
                <span className="block text-sm text-muted">
                  {deal.badge} · {deal.price} · {deal.visible ? "Shown" : "Archived"}
                </span>
                {pendingDeal === deal.id && (
                  <span className="mt-2 flex items-center gap-3 text-sm">
                    <span className="text-muted">Delete this offer?</span>
                    <button type="button" onClick={() => void removeDeal(deal.id)} className="font-semibold text-accent">
                      Delete
                    </button>
                    <button type="button" onClick={() => setPendingDeal("")} className="text-muted">
                      Keep
                    </button>
                  </span>
                )}
              </span>
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setCouponDraft(null);
                  setDealDraft(formFromDeal(deal));
                }}
                className="text-sm font-semibold text-primary"
              >
                Edit
              </button>
              <button type="button" onClick={() => void archiveDeal(deal)} className="text-sm font-semibold text-primary">
                {deal.visible ? "Archive" : "Restore"}
              </button>
              <button type="button" onClick={() => setPendingDeal(deal.id)} className="text-sm font-semibold text-accent">
                Delete
              </button>
            </li>
          ))}
        </ul>
      </section>
      {error && !dealDraft && <p className="text-sm text-accent">{error}</p>}
    </div>
  );
}
