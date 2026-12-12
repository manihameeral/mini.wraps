import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { DEALS, MAX_DEALS, type Deal } from "../data/deals";
import { fetchDeals } from "../lib/deals";

// Set the REAL end date of your offers. The timer hides itself once it passes.
const DEAL_ENDS = new Date("2026-12-01T23:59:59");

function useCountdown(end: Date) {
  const [left, setLeft] = useState(() => end.getTime() - Date.now());

  useEffect(() => {
    const timer = setInterval(() => setLeft(end.getTime() - Date.now()), 1000);
    return () => clearInterval(timer);
  }, [end]);

  if (left <= 0) return null;
  const s = Math.floor(left / 1000);
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    mins: Math.floor((s % 3600) / 60),
    secs: s % 60,
  };
}

export function DealsSection() {
  const time = useCountdown(DEAL_ENDS);
  const [deals, setDeals] = useState<Deal[]>(DEALS.slice(0, MAX_DEALS));

  useEffect(() => {
    let cancelled = false;
    fetchDeals().then((list) => {
      if (!cancelled && list) setDeals(list.slice(0, MAX_DEALS));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.3em] text-primary uppercase">
        
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">
            Offers you will love
          </h2>
        </div>

        {time && (
          <div className="flex items-center gap-2" aria-label="Time left on offers">
            {[
              [time.days, "Days"],
              [time.hours, "Hrs"],
              [time.mins, "Min"],
              [time.secs, "Sec"],
            ].map(([value, label]) => (
              <div key={label} className="min-w-12 rounded-xl bg-brand px-2.5 py-1.5 text-center text-white">
                <p className="text-base leading-none font-bold">{String(value).padStart(2, "0")}</p>
                <p className="mt-0.5 text-[9px] tracking-wider uppercase opacity-80">{label}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {deals.map((deal) => (
          <Link
            key={deal.id}
            to={`/deal/${deal.id}`}
            className="group overflow-hidden rounded-3xl bg-surface transition duration-300 hover:-translate-y-1 hover:shadow-lg"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-secondary">
              <img
                src={deal.images[0]}
                alt={deal.title}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <span className="absolute top-3 left-3 rounded-full bg-accent px-3 py-1 text-[11px] font-bold text-white shadow">
                {deal.badge}
              </span>
            </div>
            <div className="p-4">
              <h3 className="font-display text-base font-semibold text-ink">{deal.title}</h3>
              <p className="mt-1 text-xs leading-5 text-muted">{deal.summary}</p>
              {deal.price && (
                <p className="mt-2 text-sm font-bold text-ink">
                  {deal.price}
                  {deal.oldPrice && (
                    <span className="ml-2 text-xs font-medium text-muted line-through">
                      {deal.oldPrice}
                    </span>
                  )}
                </p>
              )}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}