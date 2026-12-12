import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, Info } from "lucide-react";
import { DealCustomizePanel, type DealLine } from "../components/DealCustomizePanel";
import { useCart } from "../context/CartContext";
import { getDeal, type CartKey, type Deal } from "../data/deals";
import { fetchDeals } from "../lib/deals";
import { readReturnTo } from "../lib/returnTo";

// In cart fields mein jawab ke saath uska label bhi likha jata hai
const KEEP_LABEL: CartKey[] = ["message", "addons"];

export default function DealDetailPage() {
  const { id } = useParams();
  const [deal, setDeal] = useState<Deal | undefined>(() => getDeal(id));
  const [ready, setReady] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = readReturnTo(location.state);

  const goBack = () => {
    const current = window.history.state?.idx;
    if (returnTo && typeof returnTo.idx === "number" && typeof current === "number" && returnTo.idx < current) {
      navigate(returnTo.idx - current);
      return;
    }
    if (returnTo) {
      navigate(returnTo.path, { replace: true });
      return;
    }
    navigate("/shop?category=Deals");
  };
  const { addCustomGift } = useCart();
  const [selected, setSelected] = useState(0);
  const [panelOpen, setPanelOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setReady(false);
    fetchDeals().then((list) => {
      if (cancelled) return;
      if (list) setDeal(list.find((item) => item.id === id));
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (!deal && !ready) {
    return <p className="py-20 text-center text-sm text-muted">Opening this offer…</p>;
  }

  if (!deal) {
    return (
      <div className="py-20 text-center">
        <p className="font-display text-xl font-bold text-ink">This deal is no longer available.</p>
        <Link to="/shop?category=Deals" className="mt-4 inline-block text-sm font-semibold text-accent">
          Back to deals
        </Link>
      </div>
    );
  }

  // "Rs. 11,700" -> 11700
  const priceValue = Number(deal.price?.replace(/[^\d]/g, "")) || 0;

  const handleConfirm = async (lines: DealLine[]) => {
    const collect = (key: CartKey) => {
      const parts = lines
        .filter((l) => (l.cart ?? "addons") === key)
        .map((l) => (KEEP_LABEL.includes(key) ? `${l.label}: ${l.value}` : l.value));
      return parts.length > 0 ? parts.join(" · ") : undefined;
    };

    await addCustomGift({
      name: deal.title,
      price: priceValue,
      imageUrl: deal.images[0],
      customDetails: {
        chocolates: collect("chocolates"),
        wrapping: collect("wrapping"),
        ribbon: collect("ribbon"),
        flowers: collect("flowers"),
        message: collect("message"),
        addons: collect("addons"),
      },
    });

    navigate("/cart");
  };

  return (
    <div className="pb-6">
      <button
        type="button"
        onClick={goBack}
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
      >
        <ArrowLeft size={15} /> {returnTo ? "Back" : "Back to deals"}
      </button>

      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <div className="overflow-hidden rounded-3xl bg-secondary">
            <img
              src={deal.images[selected]}
              alt={deal.title}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
          {deal.images.length > 1 && (
            <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
              {deal.images.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setSelected(i)}
                  aria-label={`Show picture ${i + 1}`}
                  className={`h-20 w-24 shrink-0 overflow-hidden rounded-2xl border-2 transition ${
                    selected === i ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <span className="inline-block rounded-full bg-accent px-3 py-1 text-[11px] font-bold text-white">
            {deal.badge}
          </span>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink">
            {deal.title}
          </h1>

          {deal.price && (
            <p className="mt-3 text-2xl font-bold text-ink">
              {deal.price}
              {deal.oldPrice && (
                <span className="ml-3 text-base font-medium text-muted line-through">
                  {deal.oldPrice}
                </span>
              )}
            </p>
          )}

          <p className="mt-4 text-[15px] leading-7 text-ink/80">{deal.description}</p>

          {deal.includes.length > 0 && (
            <div className="mt-6">
              <h2 className="font-display text-lg font-semibold text-ink">What is included</h2>
              <ul className="mt-3 space-y-2">
                {deal.includes.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-ink">
                    <Check size={16} className="mt-0.5 shrink-0 text-primary" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {deal.validUntil && (
            <p className="mt-6 text-sm font-medium text-ink">
              Valid until <span className="font-bold">{deal.validUntil}</span>
            </p>
          )}

          {deal.terms && deal.terms.length > 0 && (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-muted">
              {deal.terms.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}

          {deal.notice && (
            <p className="mt-6 flex items-start gap-2 rounded-2xl bg-accent/10 px-4 py-3 text-sm font-medium text-ink">
              <Info size={16} className="mt-0.5 shrink-0 text-accent" />
              {deal.notice}
            </p>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                if (deal.steps.length === 0) {
                  void handleConfirm([]);
                  return;
                }
                setPanelOpen(true);
              }}
              className="rounded-full bg-accent px-7 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(225,90,58,0.28)] transition hover:brightness-110"
            >
              {deal.steps.length === 0 ? "Add this offer" : "Customize your deal"}
            </button>
            {deal.category && (
              <Link
                to={`/shop?category=${encodeURIComponent(deal.category)}`}
                className="rounded-full bg-surface px-7 py-3 text-sm font-semibold text-ink shadow-sm transition hover:text-primary"
              >
                More from {deal.category}
              </Link>
            )}
          </div>
        </div>
      </div>

      <DealCustomizePanel
        key={deal.id}
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        deal={deal}
        onConfirm={handleConfirm}
      />
    </div>
  );
}