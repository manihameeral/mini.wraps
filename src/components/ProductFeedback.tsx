import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Heart, Reply } from "lucide-react";
import { PRODUCTS, type Product } from "../data/products";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
  getLocalRatings,
  getMyRating,
  getProductReviews,
  saveProductReview,
  setMyRating,
  type StoredReview,
} from "../lib/ratings";
import { REVIEWS } from "./Reviews";
import { RatingInput, Stars } from "./Stars";

type ShownReview = {
  id: string;
  name: string;
  when: string;
  rating: number;
  title: string;
  text: string;
  ownerReply: string;
};

const OWNER_REPLIES: Record<string, string> = {
  "Made her cry happy tears": "Thank you, Alina. We loved packing that little bow for her.",
  "Worth every rupee": "So happy your friends loved it, Hira. Thank you for trusting mini.wraps.",
  "Absolutely Loved it!": "You are so welcome, Aliza. It means a lot that the hamper helped.",
  "Perfect for Eid": "Eid Mubarak, and thank you. We are glad both gifts felt personal.",
  "So thoughtful": "Those notes are our favourite part to write. Thank you, Aqsa.",
  "Beautiful bouquet": "Thank you, Neha. We are so glad she loved the bouquet.",
  "Great communication": "Thank you for staying with us until delivery, Musfira.",
  "Best surprise ever": "That reaction is exactly why we wrap these. Thank you, Aisha.",
  "Cute and cozy": "So glad the basket matched the vibe you wanted, Nishat.",
  "Fast delivery": "Thank you, Haniya. We were happy it reached you in time.",
  "Beautiful packaging": "Thank you, Hania. Packaging is something we care about a lot.",
  "Perfect anniversary gift": "We are so glad it touched him, Nabia. Thank you.",
  "Will order again": "Inshallah we will wrap the next one with the same care. Thank you.",
  "Loved the details": "Thank you, Aleeza. We are happy every little detail felt right.",
  "My go-to gift shop": "Third order means the world. Thank you for coming back, Muneeba.",
  "So pretty!": "Urgent orders are a joy when they turn out this cute. Thank you, Aymen.",
  "Made my day easy": "We are glad we could help you choose. Thank you.",
};

function reviewsForProduct(product: Product) {
  const index = Math.max(
    0,
    PRODUCTS.findIndex((item) => item.id === product.id),
  );
  const count = Math.min(5, REVIEWS.length);
  const start = (index * 2) % REVIEWS.length;
  return Array.from({ length: count }, (_, step) => REVIEWS[(start + step) % REVIEWS.length]);
}

const PENDING_KEY = "mini.wraps.pendingReview";

type PendingReview = {
  productId: string;
  rating: number;
  title: string;
  text: string;
};

function readPending(productId: string) {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const pending = JSON.parse(raw) as PendingReview;
    return pending.productId === productId ? pending : null;
  } catch {
    return null;
  }
}

function rememberPending(pending: PendingReview) {
  sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));
}

function timeAgo(createdAt: number) {
  const minutes = Math.round((Date.now() - createdAt) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  return new Date(createdAt).toLocaleDateString();
}

function shownReviews(product: Product, written: StoredReview[]): ShownReview[] {
  const mine = written.map((review) => ({
    id: review.email,
    name: review.name,
    when: timeAgo(review.createdAt),
    rating: review.rating,
    title: review.title,
    text: review.text,
    ownerReply: "",
  }));
  const shop = reviewsForProduct(product).map((review) => ({
    id: `shop-${product.id}-${review.name}`,
    name: review.name,
    when: review.date,
    rating: review.rating,
    title: review.title.trim(),
    text: review.text,
    ownerReply: OWNER_REPLIES[review.title.trim()] ?? "",
  }));
  return [...mine, ...shop];
}

export function ProductFeedback({ product }: { product: Product }) {
  const { user, loading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [written, setWritten] = useState(() => getProductReviews(product.id));
  const [localRatings, setLocalRatings] = useState(() => getLocalRatings(product.id));
  const [forId, setForId] = useState(product.id);
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [liked, setLiked] = useState<string[]>([]);
  const [repliesOpen, setRepliesOpen] = useState<string[]>([]);

  if (forId !== product.id) {
    setForId(product.id);
    setWritten(getProductReviews(product.id));
    setLocalRatings(getLocalRatings(product.id));
    setRating(0);
    setTitle("");
    setText("");
    setOpen(false);
  }

  const refresh = () => {
    setWritten(getProductReviews(product.id));
    setLocalRatings(getLocalRatings(product.id));
  };

  const askToLogin = (nextRating = rating) => {
    rememberPending({ productId: product.id, rating: nextRating, title, text });
    navigate("/login", { state: { from: `/product/${product.id}` } });
  };

  useEffect(() => {
    if (loading || !user?.email) return;
    setRating(getMyRating(product.id, user.email));
    const pending = readPending(product.id);
    if (!pending) return;
    sessionStorage.removeItem(PENDING_KEY);
    if (pending.rating && pending.title.trim() && pending.text.trim()) {
      saveProductReview({
        productId: product.id,
        email: user.email,
        name: user.name || user.email,
        rating: pending.rating,
        title: pending.title.trim(),
        text: pending.text.trim(),
        createdAt: Date.now(),
      });
      setTitle("");
      setText("");
      setOpen(true);
      toast("Thanks for your review.");
    } else if (pending.rating) {
      setMyRating(product.id, user.email, pending.rating);
      toast("Thanks for rating!");
    }
    setRating(getMyRating(product.id, user.email));
    setWritten(getProductReviews(product.id));
    setLocalRatings(getLocalRatings(product.id));
  }, [loading, user, product.id, toast]);

  const reviews = shownReviews(product, written);
  const counts = [0, 0, 0, 0, 0];
  for (const review of reviews) counts[review.rating - 1] += 1;
  const writtenEmails = new Set(written.map((review) => review.email));
  for (const [email, stars] of Object.entries(localRatings)) {
    if (!writtenEmails.has(email) && stars >= 1 && stars <= 5) counts[stars - 1] += 1;
  }
  const total = counts.reduce((sum, count) => sum + count, 0);
  const average = total ? counts.reduce((sum, count, index) => sum + count * (index + 1), 0) / total : 0;
  const visible = open ? reviews : reviews.slice(0, 2);

  function rate(next: number) {
    if (loading) return;
    if (!user?.email) {
      askToLogin(next);
      return;
    }
    setRating(next);
    const existing = getProductReviews(product.id).find((review) => review.email === user.email);
    if (existing) {
      saveProductReview({ ...existing, rating: next });
    } else {
      setMyRating(product.id, user.email, next);
    }
    refresh();
    toast("Thanks for rating!");
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (loading) return;
    if (!user?.email) {
      askToLogin();
      return;
    }
    if (!rating || !title.trim() || !text.trim()) {
      toast("Add a star rating, a title, and your review.");
      return;
    }
    const review: StoredReview = {
      productId: product.id,
      email: user.email,
      name: user.name || user.email,
      rating,
      title: title.trim(),
      text: text.trim(),
      createdAt: Date.now(),
    };
    saveProductReview(review);
    refresh();
    setTitle("");
    setText("");
    setOpen(true);
    toast("Thanks for your review.");
  }

  return (
    <section className="mt-14 border-t border-border pt-10">
      <h2 className="font-display text-2xl font-bold text-ink">Customers Feedback</h2>
      <div className="mt-4 grid max-w-xl gap-4 rounded-2xl bg-footer p-4 text-white sm:grid-cols-[5.5rem_1fr] sm:items-center [&_.text-border]:text-white/30">
        <div>
          <p className="text-4xl font-bold tracking-tight text-white">{average.toFixed(1)}</p>
          <Stars value={average} size={14} />
          <p className="mt-1 text-[11px] text-white/70">Product Rating</p>
        </div>
        <div className="space-y-1.5">
          {[5, 4, 3, 2, 1].map((stars) => {
            const count = counts[stars - 1];
            const percent = total ? Math.round((count / total) * 100) : 0;
            return (
              <div key={stars} className="flex items-center gap-2">
                <span className="w-[4.25rem] shrink-0">
                  <Stars value={stars} size={12} />
                </span>
                <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-white/15">
                  <div className="h-full rounded-full bg-[#3c9a55]" style={{ width: `${percent}%` }} />
                </div>
                <span className="w-8 shrink-0 text-right text-[11px] text-white/70">{percent}%</span>
              </div>
            );
          })}
        </div>
      </div>

      <h2 className="mt-10 font-display text-2xl font-bold text-ink">Reviews</h2>
      {visible.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No reviews yet. Be the first to share how this gift felt.</p>
      ) : (
        <div>
          {visible.map((review) => (
            <article key={review.id} className="border-b border-border py-5">
              <div className="flex gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
                  {review.name.trim().charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <p className="font-semibold text-ink">{review.name}</p>
                    <p className="text-xs text-muted">{review.when}</p>
                  </div>
                  <div className="mt-1">
                    <Stars value={review.rating} size={14} />
                  </div>
                  {review.title && <p className="mt-2 text-sm font-semibold text-ink">{review.title}</p>}
                  {review.text && <p className="mt-1 text-sm leading-6 text-muted">{review.text}</p>}
                  <div className="mt-2 flex gap-3">
                    <button
                      type="button"
                      aria-label={liked.includes(review.id) ? "Unlike" : "Like"}
                      aria-pressed={liked.includes(review.id)}
                      onClick={() =>
                        setLiked((ids) =>
                          ids.includes(review.id) ? ids.filter((id) => id !== review.id) : [...ids, review.id],
                        )
                      }
                      className={liked.includes(review.id) ? "text-accent" : "text-primary"}
                    >
                      <Heart size={16} className={liked.includes(review.id) ? "fill-current" : ""} />
                    </button>
                    <button
                      type="button"
                      aria-label={repliesOpen.includes(review.id) ? "Hide owner reply" : "Reply from owner"}
                      aria-pressed={repliesOpen.includes(review.id)}
                      onClick={() =>
                        setRepliesOpen((ids) =>
                          ids.includes(review.id) ? ids.filter((id) => id !== review.id) : [...ids, review.id],
                        )
                      }
                      className={repliesOpen.includes(review.id) ? "text-accent" : "text-primary"}
                    >
                      <Reply size={16} />
                    </button>
                  </div>
                  {repliesOpen.includes(review.id) && (
                    <div className="mt-3 rounded-xl bg-secondary px-3 py-2.5">
                      <p className="text-xs font-semibold text-ink">
                        mini.wraps <span className="font-medium text-primary">Owner</span>
                      </p>
                      <p className="mt-1 text-sm leading-6 text-muted">
                        {review.ownerReply || "The owner has not replied to this review yet."}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </article>
          ))}
          {reviews.length > 2 && (
            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              className="mt-4 text-sm font-semibold text-primary hover:underline"
            >
              {open ? "Show fewer reviews" : "View all reviews"}
            </button>
          )}
        </div>
      )}

      <form onSubmit={submit} className="mt-10">
        <h2 className="font-display text-2xl font-bold text-ink">Write a Review</h2>
        <p className="mt-4 text-sm font-semibold text-ink">How was this gift?</p>
        <div className="mt-2">
          <RatingInput value={rating} onChange={rate} size={22} />
        </div>
        <label className="mt-4 block max-w-xl text-sm font-semibold text-ink">
          Review Title
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Give your review a title"
            className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2 text-sm font-normal text-ink outline-none placeholder:text-muted/70 focus:border-accent"
          />
        </label>
        <label className="mt-4 block max-w-xl text-sm font-semibold text-ink">
          Review Content
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={3}
            placeholder="Share what you liked about this gift"
            className="mt-1.5 w-full resize-y rounded-xl border border-border bg-surface px-4 py-2 text-sm font-normal leading-6 text-ink outline-none placeholder:text-muted/70 focus:border-accent"
          />
        </label>
        <button
          type="submit"
          className="mt-4 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(225,90,58,0.28)] transition hover:brightness-110"
        >
          {user ? "Submit Review" : "Log in to review"}
        </button>
      </form>
    </section>
  );
}
