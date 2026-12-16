import { useEffect, useState } from "react";

const BEATS = [
  { key: "who", prompt: "Who is this gift for?", options: ["Friend", "Mom", "Partner"] },
  { key: "occasion", prompt: "What is the occasion?", options: ["Birthday", "Eid", "Anniversary"] },
  { key: "like", prompt: "What do they like?", options: ["Music", "Books", "Art"] },
  { key: "budget", prompt: "What is your budget?", options: ["Rs 1,000", "Rs 2,000", "Rs 5,000+"] },
] as const;

function giftLine(who: string, occasion: string, like: string, budget: string) {
  const name = occasion.toLowerCase();
  const article = /^[aeiou]/.test(name) ? "An" : "A";
  return `${article} ${name} gift for your ${who.toLowerCase()} who likes ${like.toLowerCase()}, around ${budget}.`;
}

export function WrapWisePlay() {
  const [step, setStep] = useState(0);
  const [picks, setPicks] = useState<string[]>(BEATS.map((beat) => beat.options[0]));
  const [hold, setHold] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const done = step >= BEATS.length;
  const beat = BEATS[Math.min(step, BEATS.length - 1)];

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduceMotion(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    if (reduceMotion || hold) return;
    const wait = window.setTimeout(() => {
      setStep((current) => (current >= BEATS.length ? 0 : current + 1));
    }, done ? 3600 : 2200);
    return () => window.clearTimeout(wait);
  }, [step, done, hold, reduceMotion]);

  const choose = (option: string) => {
    if (done) return;
    setPicks((current) => current.map((pick, index) => (index === step ? option : pick)));
    setStep(step + 1);
  };

  const [who, occasion, like, budget] = picks;

  return (
    <div
      className="relative flex min-h-[280px] flex-col items-center justify-center overflow-hidden rounded-[28px] bg-secondary px-6 py-8 text-center sm:h-[320px] lg:h-[400px]"
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
    >
      <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(225,90,58,0.28),rgba(123,53,168,0.16)_42%,transparent_70%)]" />
      <div className="relative w-full max-w-sm" aria-live="polite">
        {done ? (
          <div key="result" className="chip-in">
            <p className="font-display text-2xl leading-snug font-semibold tracking-tight text-ink sm:text-[1.7rem]">
              {giftLine(who, occasion, like, budget)}
            </p>
            <p className="mt-3 text-sm leading-6 text-muted">
              That is WrapWise. Those four answers become the gift.
            </p>
          </div>
        ) : (
          <div key={beat.key}>
            <p className="text-[11px] font-medium tracking-[0.16em] text-primary uppercase">
              {step + 1} of {BEATS.length}
            </p>
            <p className="chip-in mt-2 font-display text-2xl font-semibold tracking-tight text-ink sm:text-[1.7rem]">{beat.prompt}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {beat.options.map((option, index) => {
                const selected = picks[step] === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => choose(option)}
                    className={`chip-in rounded-full border px-4 py-2 text-sm font-semibold transition ${
                      selected
                        ? "border-accent bg-accent text-white"
                        : "border-border bg-surface text-ink hover:border-primary"
                    }`}
                    style={{ ["--i" as string]: index }}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <div className="relative mt-6 flex items-center gap-1.5" aria-hidden="true">
        {BEATS.map((item, index) => (
          <span
            key={item.key}
            className={`h-1.5 rounded-full transition-all ${
              done || index < step ? "w-5 bg-accent" : index === step ? "w-5 bg-primary" : "w-1.5 bg-ink/15"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
