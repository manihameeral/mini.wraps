import { Link, useNavigate } from "react-router-dom";
import { Archive, Bell, Gift, SlidersHorizontal, Star, Zap, Flower2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { BESTSELLERS, CATEGORIES } from "../data/products";
import { ProductCard } from "../components/ProductCard";
import { getOrders } from "../lib/orders";
import type { LucideIcon } from "lucide-react";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  "Gift Boxes": Gift,
  Baskets: Archive,
  Bouquets: Flower2,
  "Custom Hampers": SlidersHorizontal,
  Eid: Star,
  Birthday: Bell,
};

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const firstName = user?.name?.split(" ")[0] ?? "there";
  const hasOrdered = Boolean(user?.email && getOrders(user.email).length > 0);
  const greeting = hasOrdered ? "Welcome back," : "Welcome,";

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-[13px] text-muted">{greeting}</p>
          <h1 className="text-[22px] font-bold text-ink">{firstName}</h1>
        </div>
        <img src="/images/logo.png" alt="mini.wraps" className="h-11 w-11 rounded-xl object-cover" />
      </div>

      <button
        type="button"
        onClick={() => navigate("/ai")}
        className="mb-6 flex w-full items-center gap-3.5 rounded-[20px] bg-primary p-5 text-left shadow-[0_6px_16px_rgba(123,53,168,0.25)]"
      >
        <span className="flex h-[46px] w-[46px] items-center justify-center rounded-[14px] bg-gold/30">
          <Zap size={22} className="text-gold" />
        </span>
        <span className="flex-1">
          <span className="mb-1 flex items-center gap-1.5">
            <span className="text-xs font-bold tracking-[0.12em] text-gold uppercase">WrapWise AI</span>
            <span className="rounded bg-gold px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-ink">
              NEW
            </span>
          </span>
          <span className="block text-[17px] font-bold text-white">Let AI choose the perfect gift</span>
          <span className="text-xs text-white/75">
            Answer 5 questions and get a personalized recommendation
          </span>
        </span>
        <span className="text-gold">→</span>
      </button>

      <div className="mb-5 flex items-center gap-2.5">
        <span className="h-px flex-1 bg-border" />
        <span className="text-[10px] font-semibold tracking-[0.14em] text-gold uppercase">
          unbox moments that matter
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <h2 className="mb-3.5 text-lg font-bold text-ink">Shop by Category</h2>
      <div className="mb-7 flex gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => {
          const Icon = CATEGORY_ICONS[cat] ?? Gift;
          return (
            <Link
              key={cat}
              to={`/shop?category=${encodeURIComponent(cat)}`}
              className="flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-2 text-[13px] font-medium text-ink"
            >
              <Icon size={13} className="text-primary" />
              {cat}
            </Link>
          );
        })}
      </div>

      <div className="mb-3.5 flex items-center justify-between">
        <h2 className="text-lg font-bold text-ink">Bestsellers</h2>
        <Link to="/shop" className="text-[13px] font-semibold text-primary">
          See all
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {BESTSELLERS.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      <div className="mt-8 rounded-[20px] border border-primary/20 bg-primary/5 p-5">
        <div className="mb-4 flex items-center gap-3">
          <img src="/images/logo.png" alt="" className="h-11 w-11 rounded-full object-cover" />
          <div className="flex-1">
            <p className="font-bold text-ink">Maniha Meeral</p>
            <p className="text-xs font-medium text-gold">Founder, mini.wraps</p>
          </div>
          <span className="text-5xl leading-none text-primary/25">"</span>
        </div>
        <p className="mb-3.5 text-sm leading-6 text-ink">
          Every gift we wrap carries a little piece of my heart. I started mini.wraps because I believe
          the way you present a gift says just as much as the gift itself. It's the first smile, the gasp
          of delight, the feeling of being truly seen.
          <br />
          <br />
          Thank you for trusting us with your most precious moments. We pour love into every ribbon, every
          fold, every bow, just for you.
        </p>
        <p className="text-right text-sm font-semibold text-primary">Maniha 🤍</p>
      </div>

      <footer className="mt-10 rounded-[24px] border border-border bg-surface px-6 py-7 text-center">
        <a
          href="https://www.instagram.com/mini.wraps/"
          target="_blank"
          rel="noreferrer"
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="2" />
            <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
            <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
          </svg>
          mini.wraps
        </a>
        <p className="text-[11px] leading-5 text-muted">
          © 2026 mini.wraps. All rights reserved.
        </p>
      </footer>
    </div>
  );
}
