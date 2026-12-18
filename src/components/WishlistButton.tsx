import { useState, type MouseEvent } from "react";
import { Heart } from "lucide-react";
import { useWishlist } from "../context/WishlistContext";
import { useToast } from "../context/ToastContext";
import { cn } from "../lib/cn";

export function WishlistButton({
  productId,
  productName,
  className,
}: {
  productId: string;
  productName: string;
  className?: string;
}) {
  const { has, toggle } = useWishlist();
  const { toast } = useToast();
  const saved = has(productId);
  const [pulse, setPulse] = useState(0);
  const [added, setAdded] = useState(false);

  const handleClick = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const nowSaved = toggle(productId);
    setAdded(nowSaved);
    setPulse((n) => n + 1);
    toast(
      nowSaved
        ? `${productName} has been added to your wishlist.`
        : `${productName} has been removed from your wishlist.`,
    );
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface/90 text-primary shadow-sm backdrop-blur transition hover:bg-secondary",
        className,
      )}
      aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
      title={saved ? "Remove from wishlist" : "Add to wishlist"}
    >
      <Heart
        key={pulse}
        size={16}
        className={cn(saved ? "fill-primary text-primary" : "", pulse > 0 && (added ? "wish-burst" : "wish-out"))}
      />
    </button>
  );
}
