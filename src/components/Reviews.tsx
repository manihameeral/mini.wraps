import { useEffect, useRef, useState } from "react";
import { User } from "lucide-react";

export type Review = {
  title: string;
  text: string;
  name: string;
  product: string;
  date: string;
  rating: number;
};

// SAMPLE TEXT: replace with real reviews from your customers
export const REVIEWS: Review[] = [
  { title: " Made her cry happy tears", text: "Thank you soo much for packing this order on urgent call & Thanks for giving this cute tiny Crochet Bow band. My friend loved it sooo much. Always satisfied with your work 🥺❤️" , name: "Alina Islam", product: "Gift Box", date: "October 2025", rating: 5 },
  { title: "Worth every rupee", text: "Thank you so much. These were Sooo elegant & Cute 🥺. Sb friends ko bohot passand aya.❤️", name: "Hira Sheikh", product: "Custom Hamper (Bracelets)", date: "September 2025", rating: 5 },
  { title: "Absolutely Loved it!", text: "I really can't thank you enough for your kindness & cuteness 😍. Your hamper is a tremendous help, and I truly appreciate it. The service is amazing 🤩. You're a lifesaver Yar!💜", name: "Aliza Aanwar", product: "Memory Box", date: "August 2025", rating: 4 },
  { title: "Perfect for Eid", text: "Ordered for my 2 friends and they both got a gift that felt personal. The wrapping was gorgeous.", name: "Dur-e-Najaf", product: "Eid Hamper", date: "March 2025", rating: 5 },
  { title: "So thoughtful", text: "Your handwritten letters stole my heart 🥺💜. These are soooo pretty & cute 💜", name: "Aqsa Masood", product: "Handwritten Notes", date: "July 2025", rating: 5 },
  { title: "Beautiful bouquet", text: "It looked so elegant and lasted for ages. Made this bouquet for my friend, she love it so much..", name: "Neha Butt Shahid", product: "Bouquet", date: "March 2025", rating: 5 },
  { title: "Great communication", text: "I recieved my order. Everything is exactly the same I wanted. You answered all my questions and kept me updated until delivery. Thankyou so much.", name: "Musfira Ijaz", product: "Custom Hamper", date: "September 2025", rating: 5 },
  { title: "Best surprise ever", text: "My best friend opened it on video call and her reaction was priceless.", name: "Aisha Jillani", product: "Birthday Gift Box", date: "September 2026", rating: 5 },
  { title: "Cute and cozy", text: "The basket had so many lovely little things inside. Exactly the vibe I wanted.", name: "Nishat Fatima", product: "Gift Basket", date: "November 2025", rating: 4 },
  { title: "Fast delivery", text: "Ordered two days before my friend wedding and it arrived safely. Bohat acha lag raha, sari apki mehnat hai. Thankyou so much 🥺", name: "Haniya", product: "Nikkah Nama", date: "November 2026", rating: 5 },
  { title: "Beautiful packaging", text: "This parcel is amazing. I love it, tysm for this lovely parcel and my experience with you is wonderful. Also packaging is so nice 😍", name: "Hania Zahra", product: "Quran Verse Jar", date: "September 2025", rating: 5 },
  { title: "Perfect anniversary gift", text: "The photo collage was lovely and my husband was really touched.", name: "Nabia Hassan", product: "Memory Box", date: "February 2026", rating: 4 },
  { title: "Will order again", text: "Alhamdulillah parcel recieved. Such a wonderful pendant. Baki bracelets bhi boht amazing hn, efforts hoi vi h ❤️. Inshallah again zaror order krungi.", name: "Qudsia Maryam", product: "Custom Hmaper", date: "August 2025", rating: 4 },
  { title: "Loved the details", text: "My friend ordered gift box for me and literally I loved it. Everything was so perfect and so cute 😭", name: "Aleeza Mirani", product: "Gift Box", date: "October 2025", rating: 4 },
  { title: "My go-to gift shop", text: "This is my third order and I haven't been disappointed once.", name: "Muneeba Maryam", product: "Custom Hamper", date: "September 2026", rating: 5 },
  { title: "So pretty!", text: "Props recieved hogye thy. Thankyou so much itni urgent call pe props ready krny k liye. Bohot cute thy 🥳", name: "Aymen", product: "Bride to be props", date: "June 2026", rating: 4 },
  { title: "Made my day easy", text: "I didn't know what to buy, and you helped me pick something she loved.", name: "Darood Khan", product: "Gift Basket", date: "November 2026", rating: 5 },
];

const STEP_VH = 45; // scroll distance per review (higher = slower)
const FADE = 0.25; // share of each review's scroll used for fading in and out

function ease(x: number) {
  return x * x * (3 - 2 * x);
}

export function Reviews() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const barRef = useRef<HTMLDivElement>(null);
  const [counter, setCounter] = useState(0);

  useEffect(() => {
    const n = REVIEWS.length;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let target = 0;
    let current = 0;
    let shown = 0;
    let raf = 0;

    function readTarget() {
      const el = wrapperRef.current;
      if (!el) return;
      const scrollable = el.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return;
      const p = Math.min(Math.max(-el.getBoundingClientRect().top / scrollable, 0), 1);
      target = Math.min(p * n, n - 0.0001);
    }

    function paint() {
      cardRefs.current.forEach((card, i) => {
        if (!card) return;
        const t = current - i;
        let o = 0;
        let y = 0;

        if (t >= 0 && t < 1) {
          o = 1;
          if (t < FADE && i > 0) {
            const k = ease(t / FADE);
            o = k;
            y = (1 - k) * 36;
          } else if (t > 1 - FADE && i < n - 1) {
            const k = ease((1 - t) / FADE);
            o = k;
            y = -(1 - k) * 36;
          }
        }

        card.style.opacity = String(o);
        card.style.transform = reduce ? "none" : `translateY(${Math.round(y)}px)`;
        card.style.visibility = o > 0.01 ? "visible" : "hidden";
      });

      if (barRef.current) {
        barRef.current.style.width = `${(Math.min(current, n - 0.0001) / (n - 0.0001)) * 100}%`;
      }
      const idx = Math.floor(current);
      if (idx !== shown) {
        shown = idx;
        setCounter(idx);
      }
    }

    function tick() {
      current += (target - current) * (reduce ? 1 : 0.14);
      if (Math.abs(target - current) < 0.001) current = target;
      paint();
      raf = current !== target ? requestAnimationFrame(tick) : 0;
    }

    function onScroll() {
      readTarget();
      if (!raf) raf = requestAnimationFrame(tick);
    }

    readTarget();
    current = target;
    paint();

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section className="mt-16">
      <div
        ref={wrapperRef}
        className="relative"
        style={{ height: `calc(100svh + ${REVIEWS.length * STEP_VH}vh)` }}
      >
        <div className="sticky top-0 flex h-[calc(100svh-4.5rem)] flex-col items-center justify-center px-1 pb-24 md:h-svh md:pb-0">
          <div className="mb-8 text-center">
            <p className="text-[11px] font-semibold tracking-[0.35em] text-accent uppercase">
              Testimonials
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
              Little notes from happy hearts
            </h2>
          </div>

          <div className="grid w-full max-w-2xl">
            {REVIEWS.map((review, i) => (
              <article
                key={i}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                style={{ opacity: i === 0 ? 1 : 0, visibility: i === 0 ? "visible" : "hidden" }}
                className="col-start-1 row-start-1 self-center rounded-3xl border border-border bg-surface p-6 shadow-md sm:p-8"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-full bg-secondary px-3 py-1 text-[11px] font-semibold text-primary">
                    Verified purchase
                  </span>
                  <span
                    className="text-sm tracking-widest text-accent"
                    aria-label={`${review.rating} out of 5 stars`}
                  >
                    {"★".repeat(review.rating)}
                    <span className="text-border">{"★".repeat(5 - review.rating)}</span>
                  </span>
                </div>

                <h3 className="mt-4 font-display text-xl font-semibold text-ink">
                  "{review.title}"
                </h3>
                <p className="mt-2 text-sm leading-6 text-ink/80 sm:text-[15px]">{review.text}</p>

                <div className="mt-5 flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand/15 text-primary">
                    <User size={18} />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">{review.name}</p>
                    <p className="text-xs text-muted">
                      {review.product} · {review.date}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-8 flex w-full max-w-2xl items-center gap-4">
            <span className="text-xs font-semibold tracking-widest text-muted">
              {String(counter + 1).padStart(2, "0")} / {String(REVIEWS.length).padStart(2, "0")}
            </span>
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-primary/15">
              <div ref={barRef} className="h-full w-0 rounded-full bg-primary" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}