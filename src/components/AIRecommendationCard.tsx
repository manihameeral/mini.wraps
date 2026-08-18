import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LoaderCircle } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { PRODUCTS } from "../data/products";
import type { AIRecommendation, SuggestedGift } from "../types/ai";

function parsePrice(value: string) {
  return parseInt(value.replace(/[^0-9]/g, ""), 10) || 0;
}

export function AIRecommendationCard({
  recommendation: rec,
  onAddedToCart,
}: {
  recommendation: AIRecommendation;
  onAddedToCart?: () => void;
}) {
  const navigate = useNavigate();
  const { addProduct, addCustomGift } = useCart();
  const { toast } = useToast();
  const [adding, setAdding] = useState(false);
  const options: SuggestedGift[] = [rec, ...rec.alternatives];
  const [pickIndex, setPickIndex] = useState(0);
  const pick = options[pickIndex] ?? rec;

  const product = pick.productId ? PRODUCTS.find((p) => p.id === pick.productId) : undefined;
  const isShopGift = Boolean(product);

  const handleCustomize = () => {
    const params = new URLSearchParams({
      fromAI: "true",
      extras: pick.contents.join("||"),
      message: rec.explanation,
    });
    navigate(`/customize?${params.toString()}`);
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
        imageUrl: "/images/logo.png",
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

  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <p className="mb-4 text-sm text-muted">{rec.explanation}</p>
      <h3 className="mb-3 text-xl font-bold text-ink">{pick.giftName}</h3>

      <div className="mb-4">
        <p className="mb-1.5 text-sm text-muted">Includes</p>
        <ul className="space-y-1 text-sm font-medium text-ink">
          {pick.contents.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      <p className="mb-5 text-lg font-bold text-primary">{pick.estimatedPrice}</p>

      <div className="flex gap-2.5">
        <button
          type="button"
          onClick={() =>
            isShopGift ? navigate(`/product/${pick.productId}`) : handleCustomize()
          }
          className="flex-1 rounded-xl border-[1.5px] border-primary py-3 text-sm font-semibold text-primary"
        >
          {isShopGift ? "View Gift" : "Customize"}
        </button>
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={adding}
          className="flex flex-1 items-center justify-center rounded-xl bg-primary py-3 text-sm font-semibold text-white disabled:opacity-70"
        >
          {adding ? <LoaderCircle size={14} className="animate-spin" /> : "Add to Cart"}
        </button>
      </div>

      {options.length > 1 && (
        <div className="mt-5 border-t border-border pt-4">
          <p className="mb-2 text-xs font-medium tracking-wide text-muted uppercase">
            Other gifts that fit
          </p>
          <div className="space-y-2">
            {options.map((opt, index) => (
              <button
                key={`${opt.giftName}-${index}`}
                type="button"
                onClick={() => setPickIndex(index)}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm ${
                  pickIndex === index
                    ? "border-primary bg-primary/5"
                    : "border-border bg-surface"
                }`}
              >
                <span className="font-medium text-ink">{opt.giftName}</span>
                <span className="text-primary">{opt.estimatedPrice}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
