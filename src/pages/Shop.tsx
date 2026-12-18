import { DealsSection } from "../components/DealsSection";
import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Archive,
  Bell,
  Gift,
  Grid3x3,
  SlidersHorizontal,
  Star,
  Flower2,
  Tag,
} from "lucide-react";
import { CATEGORIES, type Category } from "../data/products";
import { useCatalog } from "../lib/catalog";
import { ProductCard } from "../components/ProductCard";
import { cn } from "../lib/cn";
import type { LucideIcon } from "lucide-react";

type Tab = Category | "All" | "Deals";

const ICONS: Record<string, LucideIcon> = {
  All: Grid3x3,
  "Gift Boxes": Gift,
  Baskets: Archive,
  Bouquets: Flower2,
  "Custom Hampers": SlidersHorizontal,
  Eid: Star,
  Birthday: Bell,
  Deals: Tag,
};

export default function ShopPage() {
  const [params, setParams] = useSearchParams();
  const products = useCatalog();
  const active = (params.get("category") as Tab | null) ?? "All";

  const grouped = useMemo(() => {
    if (active === "Deals") return [];
    const cats = active === "All" ? CATEGORIES : CATEGORIES.filter((c) => c === active);
    return cats
      .map((category) => ({
        category,
        products: products.filter((p) => p.category === category || p.alsoIn?.includes(category)),
      }))
      .filter((group) => group.products.length > 0);
  }, [active, products]);

  const setCategory = (cat: Tab) => {
    if (cat === "All") setParams({});
    else setParams({ category: cat });
  };

  return (
    <div>
      <h1 className="mb-3.5 font-display text-[26px] font-bold tracking-tight text-ink">Our Collection</h1>
      <div
        data-lenis-prevent
        className="mb-5 flex w-full min-w-0 flex-nowrap gap-2 overflow-x-auto overscroll-x-contain pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {(["All", ...CATEGORIES, "Deals"] as const).map((cat) => {
          const Icon = ICONS[cat] ?? Gift;
          const isActive = active === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-medium",
                isActive
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-surface text-ink",
              )}
            >
              <Icon
                size={13}
                className={isActive ? "text-white" : "text-primary"}
              />
              {cat}
            </button>
          );
        })}
      </div>

      {active === "Deals" ? (
        <DealsSection />
      ) : (
        <div className="space-y-8">
          {grouped.map(({ category, products }) => (
            <section key={category}>
              <h2 className="mb-3.5 font-display text-2xl font-bold tracking-tight text-ink">{category}</h2>
              <div className="stage-focus grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} fromCategory={category} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}