import { useState } from "react";
import { Star } from "lucide-react";
import { getRatingSummary } from "../lib/ratings";

// Star colour. "text-accent" = your site's orange (the Shop Now button orange).
// For a different orange, write for example: "text-[#F28C28]"
const FILLED = "text-accent";

// Read-only stars. Decimals work too (for example 4.6).
export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  const percent = (Math.min(Math.max(value, 0), 5) / 5) * 100;
  const five = [0, 1, 2, 3, 4];
  return (
    <span
      className="relative inline-flex"
      role="img"
      aria-label={`${value.toFixed(1)} out of 5 stars`}
    >
      <span className="flex text-border">
        {five.map((i) => (
          <Star key={i} size={size} fill="currentColor" strokeWidth={0} className="shrink-0" />
        ))}
      </span>
      <span
        className={`absolute inset-y-0 left-0 flex overflow-hidden ${FILLED}`}
        style={{ width: `${percent}%` }}
      >
        {five.map((i) => (
          <Star key={i} size={size} fill="currentColor" strokeWidth={0} className="shrink-0" />
        ))}
      </span>
    </span>
  );
}

// Stars the customer taps
export function RatingInput({
  value,
  onChange,
  size = 28,
}: {
  value: number;
  onChange: (n: number) => void;
  size?: number;
}) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Your rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(n)}
          className="p-0.5 transition hover:scale-110"
        >
          <Star
            size={size}
            strokeWidth={1.5}
            className={(hover || value) >= n ? `fill-current ${FILLED}` : "text-border"}
          />
        </button>
      ))}
    </div>
  );
}

// "★★★★☆ 4.6 (12)". Shows nothing for a product that has no ratings.
export function ProductRating({
  productId,
  size = 14,
  emptyText,
  className = "",
  onClick,
}: {
  productId: string;
  size?: number;
  emptyText?: string;
  className?: string;
  onClick?: () => void;
}) {
  const { count, average } = getRatingSummary(productId);

  if (count === 0) {
    return emptyText ? <p className={`text-xs text-muted ${className}`}>{emptyText}</p> : null;
  }

  const content = (
    <>
      <Stars value={average} size={size} />
      <span className="text-xs font-semibold text-ink">{average.toFixed(1)}</span>
      <span className="text-xs text-muted">({count})</span>
    </>
  );

  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 hover:opacity-80 ${className}`}
    >
      {content}
    </button>
  ) : (
    <div className={`flex items-center gap-1.5 ${className}`}>{content}</div>
  );
}