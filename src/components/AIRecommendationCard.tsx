import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LoaderCircle } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { PRODUCTS } from "../data/products";
import { hereNow } from "../lib/returnTo";
import type { AIRecommendation, SuggestedGift } from "../types/ai";

function parsePrice(value: string) {
  return parseInt(value.replace(/[^0-9]/g, ""), 10) || 0;
}

export function AIRecommendationCard({
  recommendation: rec,
  onAddedToCart,
  onOpenGift,
  initialPick = 0,
}: {
  recommendation: AIRecommendation;
  onAddedToCart?: () => void;
  onOpenGift?: (index: number) => void;
  initialPick?: number;
}) {
  const navigate = useNavigate();
  const { addProduct, addCustomGift } = useCart();
  const { toast } = useToast();
  const [adding, setAdding] = useState(false);
  const options: SuggestedGift[] = [rec, ...rec.alternatives];
  const [pickIndex, setPickIndex] = useState(initialPick);
  const pick = options[pickIndex] ?? rec;

  const product = pick.productId ? PRODUCTS.find((p) => p.id === pick.productId) : undefined;
  const isShopGift = Boolean(product);

  const handleCustomize = () => {
    onOpenGift?.(pickIndex);
    const params = new URLSearchParams({
      fromAI: "true",
      extras: pick.contents.join("||"),
      message: rec.explanation,
    });
    navigate(`/customize?${params.toString()}`, { state: { returnTo: hereNow() } });
  };

  const handleAddToCart = async () => {
    setAdding(true);
    if (product) {
      await addProduct({
        productId: product.id,
        name: product.name,
        price: product.price,
        imageUrl: product.imageUrl,
      });
      toast(`${product.name} has been added to your cart.`);
    } else {
      await addCustomGift({
        name: pick.giftName,
        price: parsePrice(pick.estimatedPrice),
        imageUrl: "",
        customDetails: {
          wrapping: pick.contents.join(", ") || "Not specified",
          flowers: "Not specified",
          chocolates: "Not specified",
          ribbon: "Not specified",
          message: rec.explanation,
          addons: "None",
        },
      });
      toast(`${pick.giftName} has been added to your cart.`);
    }
    setAdding(false);
    onAddedToCart?.();
  };

  const choose = (index: number) => {
    setPickIndex(index);
    document.querySelector("article")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <article>
      <div className="grid items-start gap-8 md:grid-cols-2">
        {pick.imageUrl ? (
          <img src={pick.imageUrl} alt={pick.giftName} className="aspect-[3/3.5] w-full rounded-3xl object-cover" />
        ) : (
          <div className="flex w-full flex-col overflow-hidden rounded-3xl bg-secondary md:aspect-[3/3.5]">
            <img src="/Pictures/categories/gift box.png" alt="" className="min-h-52 w-full flex-1 object-contain p-8" />
            <div className="px-8 pb-8">
              <p className="font-display text-4xl leading-tight font-semibold text-ink">{pick.giftName}</p>
              {pick.description && <p className="mt-4 max-w-sm text-sm leading-6 text-muted">{pick.description}</p>}
            </div>
          </div>
        )}
        <div>
          <h2 className="font-display text-[32px] leading-tight font-semibold tracking-tight text-ink">{pick.giftName}</h2>
          <p className="mt-3 text-[22px] font-semibold text-primary">{pick.estimatedPrice}</p>
          <p className="mt-6 text-[11px] font-medium tracking-[0.16em] text-muted uppercase">Why this fits</p>
          <p className="mt-3 max-w-xl text-[15px] leading-6 text-muted">{pick.reason || rec.explanation}</p>

          <p className="mt-6 text-[11px] font-medium tracking-[0.16em] text-muted uppercase">Inside</p>
          <ul className="mt-3 grid gap-2 text-sm text-ink sm:grid-cols-2">
            {pick.contents.map((item, index) => (
              <li key={`${item}-${index}`} className="flex gap-2">
                <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-accent" />
                <span>{item.split(" · ")[0]}</span>
              </li>
            ))}
          </ul>

          {(isShopGift || pick.contents.length > 0) && (
          <div className="mt-6 flex flex-wrap gap-3">
            {isShopGift && (
              <button
                type="button"
                onClick={() => {
                  onOpenGift?.(pickIndex);
                  navigate(`/product/${pick.productId}`, { state: { returnTo: hereNow() } });
                }}
                className="rounded-full border border-primary px-6 py-3 text-sm font-semibold text-primary"
              >
                View gift
              </button>
            )}
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={adding}
              className="inline-flex items-center justify-center rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white disabled:opacity-70"
            >
              {adding ? <LoaderCircle size={14} className="animate-spin" /> : "Add to cart"}
            </button>
            <button
              type="button"
              onClick={handleCustomize}
              className="rounded-full border border-accent px-6 py-3 text-sm font-semibold text-accent"
            >
              Customize this gift
            </button>
          </div>
          )}

          {options.length > 1 && (
            <div className="mt-8">
              <p className="text-[11px] font-medium tracking-[0.16em] text-muted uppercase">Also considered</p>
              <div className="mt-3 flex flex-col gap-3">
                {options.map((opt, index) => index === pickIndex ? null : (
                  <button
                    key={`${opt.productId ?? opt.giftName}-${index}`}
                    type="button"
                    onClick={() => choose(index)}
                    className={`flex items-center justify-between gap-3 rounded-2xl border bg-surface px-4 py-4 text-left text-sm ${
                      pickIndex === index ? "border-accent text-ink" : "border-border text-muted"
                    }`}
                  >
                    <span>
                    <span className={`block ${pickIndex === index ? "font-semibold" : "font-medium"}`}>{opt.giftName}</span>
                    </span>
                    <span className="shrink-0 text-accent">{opt.estimatedPrice}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
