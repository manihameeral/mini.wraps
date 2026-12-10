import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { clearMyRating, getMyRating, setMyRating } from "../lib/ratings";
import { RatingInput } from "./Stars";

export function RateProduct({
  productId,
  onChange,
}: {
  productId: string;
  onChange?: () => void;
}) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [mine, setMine] = useState(0);

  useEffect(() => {
    setMine(getMyRating(productId, user?.email));
  }, [productId, user?.email]);

  if (!user?.email) {
    return (
      <p className="text-xs text-muted">
        <Link
          to="/login"
          state={{ from: `/product/${productId}` }}
          className="font-semibold text-primary hover:underline"
        >
          Log in
        </Link>{" "}
        to rate this gift.
      </p>
    );
  }

  const email = user.email;

  function rate(n: number) {
    setMyRating(productId, email, n);
    setMine(n);
    onChange?.();
    toast("Thanks for rating!");
  }

  function remove() {
    clearMyRating(productId, email);
    setMine(0);
    onChange?.();
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="text-xs font-semibold text-muted">
        {mine ? "Your rating" : "Rate your happiness"}
      </span>
      <RatingInput value={mine} onChange={rate} size={20} />
      {mine > 0 && (
        <button
          type="button"
          onClick={remove}
          className="text-xs font-semibold text-accent hover:underline"
        >
          Remove
        </button>
      )}
    </div>
  );
}