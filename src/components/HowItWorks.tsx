import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { Heart, Sparkles, Star, Truck, type LucideIcon } from "lucide-react";
import { PRODUCTS } from "../data/products";

const STEPS = [
  {
    title: "Choose a gift",
    text: "Browse our gift boxes, bouquets and hampers, and pick the one that feels right for them.",
    duration: 1600,
  },
  {
    title: "Customize it",
    text: "Choose colours, add a personal note or their name, and make it truly theirs.",
    duration: 2200,
  },
  {
    title: "We wrap it by hand and deliver",
    text: "Every gift is wrapped by hand with care, then delivered to their door.",
    duration: 5000,
  },
];

// Real products from your shop. The second one gets "picked" in step 1.
const PICK_IDS = ["p15", "p1", "p6", "p9"];
const PICKS = PICK_IDS.map(
  (id) => PRODUCTS.find((p) => p.id === id)?.imageUrl ?? `/images/prod_${id}.jpg`,
);

const SWATCHES = ["#cbb4e8", "#f6c6d0", "#bfe3d0", "#bbd9f2"];

const FLOATS: {
  Icon: LucideIcon;
  left: string;
  delay: string;
  dur: string;
  size: number;
  color: string;
}[] = [
  { Icon: Heart, left: "8%", delay: "0s", dur: "9s", size: 16, color: "#e15a3a" },
  { Icon: Sparkles, left: "22%", delay: "-4s", dur: "11s", size: 18, color: "#8b4fbf" },
  { Icon: Star, left: "40%", delay: "-7s", dur: "10s", size: 14, color: "#e9a23b" },
  { Icon: Heart, left: "62%", delay: "-2s", dur: "12s", size: 14, color: "#cbb4e8" },
  { Icon: Sparkles, left: "78%", delay: "-6s", dur: "9.5s", size: 16, color: "#e15a3a" },
  { Icon: Heart, left: "90%", delay: "-9s", dur: "13s", size: 18, color: "#f2a3b6" },
];

const CONFETTI = [
  { dx: -86, dy: -72, r: 220, c: "#e15a3a" },
  { dx: -52, dy: -98, r: -160, c: "#cbb4e8" },
  { dx: -14, dy: -108, r: 300, c: "#f6c6d0" },
  { dx: 30, dy: -100, r: -240, c: "#e9a23b" },
  { dx: 66, dy: -80, r: 180, c: "#8b4fbf" },
  { dx: 92, dy: -44, r: -300, c: "#e15a3a" },
  { dx: -92, dy: -30, r: 140, c: "#e9a23b" },
  { dx: -70, dy: 20, r: -200, c: "#8b4fbf" },
  { dx: -30, dy: 46, r: 260, c: "#f6c6d0" },
  { dx: 24, dy: 50, r: -140, c: "#cbb4e8" },
  { dx: 70, dy: 30, r: 320, c: "#e15a3a" },
  { dx: 94, dy: 8, r: -180, c: "#e9a23b" },
];

const vars = (v: Record<string, string>) => v as CSSProperties;

function GiftArt() {
  return (
    <div className="sb-gift">
      <div className="sb-gift-body">
        <i className="sb-g-rib" />
      </div>
      <div className="sb-gift-lid">
        <i className="sb-g-rib" />
      </div>
      <div className="sb-g-bow">
        <i className="sb-g-loop l" />
        <i className="sb-g-loop r" />
        <i className="sb-g-knot" />
      </div>
    </div>
  );
}

export function HowItWorks() {
  const rootRef = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reduce] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  const goTo = useCallback((n: number) => setStep(n), []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || reduce) return;
    const io = new IntersectionObserver(
      ([entry]) => setPlaying(entry.isIntersecting),
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduce]);

  useEffect(() => {
    if (!playing || reduce) return;
    const t = window.setTimeout(
      () => setStep((current) => (current + 1) % STEPS.length),
      STEPS[step].duration,
    );
    return () => window.clearTimeout(t);
  }, [playing, reduce, step]);

  // which place in the stack a card is in: 0 = front
  const off = (i: number) => (i - step + STEPS.length) % STEPS.length;

  return (
    <section ref={rootRef} className="mt-16">
      <div className="mb-10 text-center">
        <p className="text-[11px] font-semibold tracking-[0.35em] text-accent uppercase">
          How it works
        </p>
        <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
          From our hands to theirs
        </h2>
        <p className="mt-2 text-sm text-muted">
          Three simple steps from picking a gift to a smile at their door.
        </p>
      </div>

      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
        {/* scrapbook scene */}
        <div
          className="sb-stage"
          data-step={step}
          data-active={playing && !reduce}
          style={vars({ "--sb-dur": `${STEPS[step].duration}ms` })}
          aria-hidden="true"
        >
          <i className="sb-washi sb-washi-a" />
          <i className="sb-washi sb-washi-b" />

          {FLOATS.map((f, i) => (
            <span
              key={i}
              className="sb-float"
              style={{
                left: f.left,
                color: f.color,
                animationDelay: f.delay,
                animationDuration: f.dur,
              }}
            >
              <f.Icon size={f.size} fill="currentColor" strokeWidth={0} />
            </span>
          ))}

          <div className="sb-deck">
            {/* card 1: choose */}
            <div className="sb-card sb-c0" data-off={off(0)}>
              <span className="sb-num">1</span>
              <div className="sb-photo-box">
                <div className="grid h-full grid-cols-2 grid-rows-2 gap-[3px]">
                  {PICKS.map((src, i) => (
                    <div key={src} className={`sb-cell${i === 1 ? " sb-chosen" : ""}`}>
                      <img src={src} alt="" className="sb-photo" />
                      {i === 1 && (
                        <span className="sb-heartpop">
                          <Heart size={20} fill="currentColor" />
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <p className="sb-cap">pick your favourite</p>
            </div>

            {/* card 2: customize */}
            <div className="sb-card sb-c1" data-off={off(1)}>
              <span className="sb-num">2</span>
              <div className="sb-photo-box" style={{ background: "#fdf7ee" }}>
                <GiftArt />
                <div className="sb-swatches">
                  {SWATCHES.map((c, k) => (
                    <i key={c} className="sb-sw" style={{ background: c, animationDelay: `${k}s` }} />
                  ))}
                </div>
                <div className="sb-note">
                  <span className="sb-type">For my favourite one</span>
                </div>
              </div>
              <p className="sb-cap">make it yours</p>
            </div>

            {/* card 3: wrap and deliver */}
            <div className="sb-card sb-c2" data-off={off(2)}>
              <span className="sb-num">3</span>
              <div className="sb-photo-box" style={{ background: "#fdf7ee" }}>
                <GiftArt />
                <i className="sb-road" />
                <Truck className="sb-truck" size={34} />
                <span className="sb-stamp">Delivered</span>
                {CONFETTI.map((c, i) => (
                  <i
                    key={i}
                    className="sb-conf"
                    style={vars({
                      background: c.c,
                      "--dx": `${c.dx}px`,
                      "--dy": `${c.dy}px`,
                      "--r": `${c.r}deg`,
                    })}
                  />
                ))}
              </div>
              <p className="sb-cap">wrapped with love</p>
            </div>
          </div>
        </div>

        {/* steps */}
        <div>
          <ol className="space-y-3">
            {STEPS.map((s, i) => {
              const active = step === i;
              return (
                <li key={s.title}>
                  <button
                    type="button"
                    onClick={() => goTo(i)}
                    aria-current={active ? "step" : undefined}
                    className={`relative w-full overflow-hidden rounded-2xl border p-5 text-left transition ${
                      active
                        ? "border-primary bg-surface shadow-md"
                        : "border-border bg-surface hover:border-primary/50"
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold transition ${
                          active ? "bg-accent text-white" : "bg-brand/15 text-primary"
                        }`}
                      >
                        {i + 1}
                      </span>
                      <div>
                        <h3 className="font-display text-lg font-semibold text-ink">{s.title}</h3>
                        <p className="mt-1 text-sm leading-6 text-muted">{s.text}</p>
                      </div>
                    </div>
                    {playing && active && (
                      <span
                        key={step}
                        className="sb-fill"
                        style={{ animationDuration: `${s.duration}ms` }}
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ol>

          <Link
            to="/shop"
            className="mt-6 inline-block rounded-full bg-primary px-7 py-3 text-sm font-semibold text-white shadow-lg shadow-primary/30 transition hover:brightness-110"
          >
            Pick your gift
          </Link>
        </div>
      </div>
    </section>
  );
}