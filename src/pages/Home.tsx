import { HowItWorks } from "../components/HowItWorks";
import { WrapWisePlay } from "../components/WrapWisePlay";
import { getDeal } from "../data/deals";
import { fetchDeals } from "../lib/deals";
import { Reviews } from "../components/Reviews";
import { useEffect, useRef, useState } from "react";
import { Headphones, RotateCcw, Truck } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { BESTSELLERS, CATEGORIES } from "../data/products";
import { useCatalog } from "../lib/catalog";
import { ProductCard } from "../components/ProductCard";
import { fetchOrders } from "../lib/orders";

const TABS = ["Top Seller", "Trending", "New Products"] as const;
type Tab = (typeof TABS)[number];

const TAB_PRODUCTS: Record<Tab, typeof BESTSELLERS> = {
  "Top Seller": BESTSELLERS.slice(0, 4),
  "Trending": BESTSELLERS.slice(4, 8),
  "New Products": BESTSELLERS.slice(8, 12),
};
const CATEGORY_STYLES: Record<string, { bg: string; shadow: string; image: string }> = {
  "Gift Boxes":    { bg: "#CFE8EC", shadow: "#F2677A", image: "/Pictures/categories/eid.png" },
  "Baskets":       { bg: "#F6C6D0", shadow: "#F2677A", image: "/Pictures/categories/basket.png" },
  "Bouquets":      { bg: "#D9E8CF", shadow: "#F2677A", image: "/Pictures/categories/bouquets.png" },
  "Custom Hampers":{ bg: "#F7E0BF", shadow: "#E15A3A", image: "/Pictures/categories/hampers.png" },
  "Eid":           { bg: "#E4D4F4", shadow: "#F2677A", image: "/Pictures/categories/gift box.png" },
  "Birthday":      { bg: "#FBA5A5", shadow: "#F2677A", image: "/Pictures/categories/birthday.png" },
};
const DEFAULT_STYLE = { bg: "#F1E8FA", shadow: "#F2677A", image: "" };
const WRAPWISE = [
  {
    title: "Not sure what to give?",
  },
];
const FEATURES = [
  {
    icon: Truck,
    title: "Free Shipping",
    text: "Enjoy free shipping on orders of Rs. 10,000 or more.",
    color: "text-accent",
  },
  {
    icon: Headphones,
    title: "24/7 Support",
    text: "Have a question? Message us anytime and we will help you out.",
    color: "text-accent",
  },
  {
  icon: RotateCcw,
  title: "7 Days Return Policy",
  text: "Received a damaged item? Return it within 7 days.",
},
];

export default function HomePage() {
  const catalogIds = new Set(useCatalog().map((product) => product.id));
  const [birthdayDeal, setBirthdayDeal] = useState(() => getDeal("birthday-box"));
  const { user } = useAuth();
  const navigate = useNavigate();
  const firstName = user?.name?.split(" ")[0];
  const [hasOrdered, setHasOrdered] = useState(false);
  useEffect(() => {
    let cancelled = false;
    fetchDeals().then((list) => {
      if (!cancelled && list) setBirthdayDeal(list.find((deal) => deal.id === "birthday-box"));
    });
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    if (!user?.email) {
      setHasOrdered(false);
      return;
    }
    let cancelled = false;
    fetchOrders().then((orders) => {
      if (!cancelled) setHasOrdered(orders.length > 0);
    });
    return () => {
      cancelled = true;
    };
  }, [user?.email]);
  const greeting = hasOrdered ? "Welcome back," : "Welcome,";
 const scrollerRef = useRef<HTMLDivElement>(null);
const wrapRef = useRef<HTMLDivElement>(null);
const [active, setActive] = useState(0);
const [wrapIndex, setWrapIndex] = useState(0);

function showWrap(index: number) {
  const el = wrapRef.current;
  if (!el) return;
  const count = el.children.length;
  const next = (index + count) % count;
  const slide = el.children[next] as HTMLElement;
  el.scrollTo({ left: slide.offsetLeft, behavior: "smooth" });
}

function onWrapScroll() {
  const el = wrapRef.current;
  if (!el || el.clientWidth === 0) return;
  const slides = [...el.children] as HTMLElement[];
  const nearest = slides.reduce((best, slide, index) =>
    Math.abs(slide.offsetLeft - el.scrollLeft) < Math.abs(slides[best].offsetLeft - el.scrollLeft) ? index : best,
  0);
  setWrapIndex(nearest);
}

useEffect(() => {
  const el = wrapRef.current;
  if (!el) return;
  const fit = () => {
    const width = el.clientWidth;
    for (const child of el.children) {
      if (child instanceof HTMLElement) child.style.flexBasis = `${width}px`;
    }
  };
  fit();
  const observer = new ResizeObserver(fit);
  observer.observe(el);
  return () => observer.disconnect();
}, []);

function goTo(index: number) {
  const el = scrollerRef.current;
  if (!el) return;
  el.scrollTo({ left: el.clientWidth * index, behavior: "smooth" });
}

function handleScroll() {
  const el = scrollerRef.current;
  if (!el) return;
  setActive(Math.round(el.scrollLeft / el.clientWidth));
}

  useEffect(() => {
    if (!window.location.hash) return;
    document.querySelector(window.location.hash)?.scrollIntoView({ behavior: "smooth" });
  }, []);

  return (
    <div className="pb-0">
      <section aria-label="Home" className="py-4 lg:py-10">
        <div
          ref={wrapRef}
          onScroll={onWrapScroll}
          className="flex w-full min-w-0 snap-x snap-mandatory items-start overflow-x-auto overscroll-x-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <article className="grid w-full min-w-0 shrink-0 snap-start items-center gap-4 overflow-hidden lg:grid-cols-[1.05fr_0.95fr] lg:gap-8">
            <div>
              <p className="mb-3 text-sm text-muted sm:mb-4">
                {greeting}
                {firstName ? <span className="font-medium text-ink"> {firstName}</span> : null}
              </p>
              <h1 className="font-display max-w-xl text-[1.7rem] leading-[1.12] font-extrabold tracking-tight text-ink sm:text-5xl lg:text-[3.35rem]">
                Surprise them with gifts that make{" "}
                <span className="whitespace-nowrap">
                  <span className="relative inline-block">
                    memories
                    <span className="absolute right-0 -bottom-1 left-0 h-[3px] rounded-full bg-accent" />
                  </span>
                  ,
                </span>{" "}
                not just moments.
              </h1>
              <p className="mt-3 max-w-md text-[15px] leading-6 text-muted sm:mt-5">
                Explore handmade gift boxes, bouquets, and custom hampers. Every wrap is chosen to make
                them smile.
              </p>
              <div className="mt-4 sm:mt-7">
                <button
                  type="button"
                  onClick={() => navigate("/shop")}
                  className="rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(225,90,58,0.28)] transition hover:brightness-110"
                >
                  Shop Now
                </button>
              </div>
            </div>
            <div className="overflow-hidden rounded-[28px] bg-secondary aspect-[2000/1410] sm:aspect-auto">
              <img
                src="/Pictures/Banner.png"
                alt="A mini.wraps birthday gift box"
                className="h-full w-full object-cover sm:h-[320px] lg:h-[400px]"
              />
            </div>
          </article>
          {WRAPWISE.map((slide) => (
            <article key={slide.title} className="grid w-full min-w-0 shrink-0 snap-start items-center gap-4 overflow-hidden lg:grid-cols-[1.05fr_0.95fr] lg:gap-8">
              <WrapWisePlay />
              <div>
                <p className="text-[11px] font-medium tracking-[0.18em] text-primary uppercase">WrapWise</p>
                <h2 className="mt-2 font-display max-w-xl text-[1.7rem] leading-[1.12] font-extrabold tracking-tight text-accent sm:mt-3 sm:text-5xl lg:text-[3.35rem]">
                  Not sure what to{" "}
                  <span className="whitespace-nowrap">
                    <span className="relative inline-block">
                      give
                      <span className="absolute right-0 -bottom-1 left-0 h-[3px] rounded-full bg-primary" />
                    </span>
                    ?
                  </span>
                </h2>
                <p className="mt-3 max-w-md text-[15px] leading-6 text-muted sm:mt-5">
                  Answer who they are, the occasion, what they like, and your budget. WrapWise turns that into a gift.
                </p>
                <Link
                  to="/ai"
                  className="mt-4 inline-flex rounded-full bg-footer px-6 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(45,27,74,0.28)] transition hover:brightness-125 sm:mt-7"
                >
                  Try WrapWise
                </Link>
              </div>
            </article>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-center gap-1">
          <button
            type="button"
            aria-label="Show the home banner"
            onClick={() => showWrap(0)}
            className="grid h-8 w-8 place-items-center"
          >
            <span className={`h-2 rounded-full transition ${wrapIndex === 0 ? "w-6 bg-accent" : "w-2 bg-accent/30"}`} />
          </button>
          {WRAPWISE.map((slide, index) => (
            <button
              key={slide.title}
              type="button"
              aria-label={`Show ${slide.title}`}
              onClick={() => showWrap(index + 1)}
              className="grid h-8 w-8 place-items-center"
            >
              <span className={`h-2 rounded-full transition ${wrapIndex === index + 1 ? "w-6 bg-accent" : "w-2 bg-accent/30"}`} />
            </button>
          ))}
        </div>
      </section>

      <section className="mb-12 text-center">
  <p className="mb-8 px-14 text-sm text-muted md:px-0">
    Check our popular gift categories and choose the one for yours
  </p>

  <div className="flex justify-start gap-6 overflow-x-auto px-2 pr-16 pb-4 sm:justify-center sm:gap-10 md:pr-2">
    {CATEGORIES.map((cat) => {
      const style = CATEGORY_STYLES[cat] ?? DEFAULT_STYLE;
      return (
        <Link
          key={cat}
          to={`/shop?category=${encodeURIComponent(cat)}`}
          className="group flex shrink-0 flex-col items-center gap-6"
        >
          <div
            className="flex h-22 w-28 items-center justify-center overflow-hidden rounded-full transition group-hover:-translate-y-1 sm:h-44 sm:w-36"
            style={{
              backgroundColor: style.bg,
              boxShadow: `0 10px 0 0 ${style.shadow}`,
            }}
          >
            {style.image ? (
              <img src={style.image} alt="" className="h-full w-full object-contain p-4" />
            ) : (
              <span className="text-3xl">🎁</span>
            )}
          </div>
          <span className="text-[10px] font-semibold tracking-[0.14em] text-ink uppercase sm:text-[11px] sm:tracking-[0.3em]">
            {cat}
          </span>
        </Link>
      );
    })}
  </div>
</section>

      <section id="bestsellers">
        <div className="mb-8 text-center">
  <p className="text-[11px] font-semibold tracking-[0.35em] text-accent uppercase">
    Our favourites
  </p>
  <h2 className="mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">
    Find the gift that says it all
  </h2>
  <p className="mt-2 text-sm text-muted">Handmade gifts for every moment that matters.</p>
</div>
  <div className="mb-6 flex flex-wrap items-center justify-center gap-3">
    {TABS.map((t, i) => (
      <button
        key={t}
        type="button"
        onClick={() => goTo(i)}
        className={
  active === i
    ? "rounded-full bg-primary px-7 py-2.5 text-[13px] font-semibold tracking-wider text-white uppercase shadow-md transition duration-300"
    : "rounded-full bg-surface px-7 py-2.5 text-[13px] font-semibold tracking-wider text-ink uppercase shadow-sm transition duration-300 hover:text-primary"
}
      >
        {t}
      </button>
    ))}
  </div>

  <div
    ref={scrollerRef}
    onScroll={handleScroll}
    className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
  >
    {TABS.map((t) => (
      <div key={t} className="w-full shrink-0 snap-center">
        <div className="stage-focus grid grid-cols-2 gap-3 lg:grid-cols-4">
          {(TAB_PRODUCTS[t] ?? [])
  .filter(
    (product): product is NonNullable<typeof product> =>
      product != null && catalogIds.has(product.id)
  )
  .map((product) => (
    <ProductCard
      key={product.id}
      product={product}
      editorial
    />
  ))}
        </div>
      </div>
    ))}
  </div>

  <div className="mt-6 flex items-center justify-center gap-2">
    {TABS.map((t, i) => (
      <span
        key={t}
        className={`h-2 rounded-full transition-all ${active === i ? "w-6 bg-primary" : "w-2 bg-primary/30"}`}
      />
    ))}
  </div>

  <div className="mt-4 text-center">
    <Link to="/shop" className="text-sm font-semibold text-ink hover:text-accent">
      See all
    </Link>
  </div>
</section>
{birthdayDeal && (
  <section className="mt-14 grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
    <Link
      to="/shop?category=Deals"
      aria-label="See our birthday deal"
      className="group block overflow-hidden rounded-3xl shadow-md transition duration-300 hover:-translate-y-1 hover:shadow-xl"
    >
      <img
        src={birthdayDeal.images[0]}
        alt="Birthday deal: a cake, a chocolate bouquet and a birthday gift box"
        className="h-auto w-full transition duration-500 group-hover:scale-[1.02]"
      />
    </Link>

    <div className="text-center lg:text-left">
      <h2 className="font-display mx-auto max-w-xl text-[2rem] leading-[1.08] font-extrabold tracking-tight text-accent sm:text-5xl lg:mx-0 lg:text-[3.35rem]">
  Birthdays should feel like a{" "}
  <span className="relative inline-block">
    celebration
    <span className="absolute right-0 -bottom-1 left-0 h-[3px] rounded-full bg-ink" />
  </span>
  , not just a date.
</h2>
<p className="mx-auto mt-5 max-w-md text-[15px] leading-6 text-muted lg:mx-0">
  Explore our birthday deal with a cake, a chocolate bouquet, and a handmade gift box. Every
  detail is chosen to make them smile.
</p>

      <Link
        to="/shop?category=Deals"
        className="mt-6 inline-block rounded-full bg-primary px-7 py-3 text-sm font-semibold text-white shadow-lg shadow-primary/30 transition hover:brightness-110"
      >
        View the deals
      </Link>
    </div>
  </section>
)}
<HowItWorks />
<Reviews />
<section className="mt-20 grid gap-8 border-t border-border pt-10 md:grid-cols-3 md:gap-0">
  {FEATURES.map((f, i) => {
    
    const Icon = f.icon;
    return (
      <div
        key={f.title}
        className={`group flex cursor-pointer items-start gap-4 transition duration-300 hover:-translate-y-1 md:px-8 ${i > 0 ? "md:border-l md:border-border" : ""}`}
      >
        <Icon
          size={44}
          strokeWidth={1.5}
          className="shrink-0 text-[#E15A3A] transition duration-300 group-hover:scale-110"
        />
        <div>
          <h3 className="font-display text-lg font-semibold tracking-tight text-ink transition-colors duration-300 group-hover:text-accent">
            {f.title}
          </h3>
          <p className="mt-1.5 text-[13px] leading-5 text-muted">{f.text}</p>
        </div>
      </div>
    );
  })}
</section>
    </div>
  );
}
