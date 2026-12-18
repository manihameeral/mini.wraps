import { useEffect, useState, type ReactNode } from "react";
import { Check, Minus, Plus, X } from "lucide-react";
import { AddToCartButton } from "./AddToCartButton";
import type { CartKey, Deal, DealField } from "../data/deals";

// Panel kahan se shuru ho. Number chhota = panel lamba, bara = panel chhota.
const PANEL_TOP = "top-[24svh]";
const SIDE_PAD = "px-5 sm:px-7 lg:px-[max(1.75rem,calc((100%_-_48rem)/2))]";
const NOTE_MAX = 300;

export type DealLine = {
  step: string;
  label: string;
  value: string;
  cart?: CartKey;
};

type Props = {
  open: boolean;
  onClose: () => void;
  deal: Deal;
  onConfirm?: (lines: DealLine[]) => void;
};

const short = (f: DealField) => f.short ?? f.label;
const sum = (r?: Record<string, number>) => Object.values(r ?? {}).reduce((a, b) => a + b, 0);

function localISO(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function SummaryCard({
  title,
  onEdit,
  children,
}: {
  title: string;
  onEdit: () => void;
  children: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-base font-semibold text-ink">{title}</h3>
        <button type="button" onClick={onEdit} className="text-xs font-semibold text-primary hover:underline">
          Edit
        </button>
      </div>
      <div className="mt-2 space-y-1 text-sm text-muted">{children}</div>
    </div>
  );
}

export function DealCustomizePanel({ open, onClose, deal, onConfirm }: Props) {
  const steps = deal.steps;
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [picks, setPicks] = useState<Record<string, Record<string, number>>>({});

  const isSummary = step >= steps.length;
  const current = isSummary ? undefined : steps[step];
  const labels = [...steps.map((s) => s.title), "Summary"];

  // peeche ka page scroll na ho
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function setAnswer(key: string, value: string) {
    setAnswers((prev) => ({ ...prev, [key]: value }));
  }

  function changePick(key: string, name: string, delta: number) {
    setPicks((prev) => {
      const cur = prev[key] ?? {};
      return { ...prev, [key]: { ...cur, [name]: Math.max((cur[name] ?? 0) + delta, 0) } };
    });
  }

  function missingHint(f: DealField): string {
    if (f.type === "pick") {
      const left = f.count - sum(picks[f.key]);
      return left > 0 ? `Choose ${left} more: ${short(f)}` : "";
    }
    if (f.type === "choice") return f.optional || answers[f.key] ? "" : `Please choose: ${short(f)}`;
    if (f.type === "text") {
      return f.optional || answers[f.key]?.trim() ? "" : `Please fill in: ${short(f)}`;
    }
        if (f.type === "number") {
      const raw = answers[f.key];
      if (!raw) return f.optional ? "" : `Please enter: ${short(f)}`;
      const n = Number(raw);
      const min = f.min ?? 0;
      if (n < min || (f.max !== undefined && n > f.max)) {
        return f.max !== undefined
          ? `${short(f)} must be between ${min} and ${f.max}`
          : `${short(f)} must be at least ${min}`;
      }
      return "";
    }
    if (f.type === "date") return answers[f.key] ? "" : `Please choose: ${short(f)}`;
    return "";
  }

  const hint = current ? (current.fields.map(missingHint).find((h) => h) ?? "") : "";
  const canNext = hint === "";

  function buildLines(): DealLine[] {
    const lines: DealLine[] = [];
    for (const s of steps) {
      for (const f of s.fields) {
        if (f.type === "list") continue;
        let value = "";
        if (f.type === "pick") {
          value = Object.entries(picks[f.key] ?? {})
            .filter(([, n]) => n > 0)
            .map(([name, n]) => `${name} × ${n}`)
            .join(", ");
        } else if (f.type === "date") {
          value = answers[f.key] ? formatDate(answers[f.key]) : "";
        } else {
          value = (answers[f.key] ?? "").trim();
        }
        if (value) lines.push({ step: s.title, label: short(f), value, cart: f.cart });
      }
    }
    return lines;
  }

  function renderField(f: DealField): ReactNode {
    if (f.type === "list") {
      return (
        <div>
          <h3 className="font-display text-lg font-semibold text-ink">{f.label}</h3>
          {f.text && <p className="mt-1 text-sm text-muted">{f.text}</p>}
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {f.items.map((item) => (
              <li key={item} className="flex items-center gap-2.5 rounded-xl bg-surface px-3.5 py-2.5 text-sm text-ink">
                <Check size={15} className="shrink-0 text-primary" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      );
    }

    if (f.type === "pick") {
      const sel = picks[f.key] ?? {};
      const used = sum(sel);
      return (
        <div>
          <div className="flex items-end justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-ink">{f.label}</h3>
              {f.text && <p className="mt-1 text-sm text-muted">{f.text}</p>}
            </div>
            <span className="rounded-full bg-brand px-3 py-1 text-xs font-bold text-white">
              {used} / {f.count}
            </span>
          </div>
          <div className="mt-3 space-y-2">
            {f.options.map((o) => {
              const n = sel[o.name] ?? 0;
              return (
                <div
                  key={o.name}
                  className={`flex items-center justify-between rounded-2xl border px-4 py-3 transition ${
                    n > 0 ? "border-primary bg-brand/5" : "border-border bg-surface"
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-ink">{o.name}</p>
                    {o.price !== undefined && <p className="text-xs text-muted">Rs. {o.price}</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      aria-label={`Remove one ${o.name}`}
                      disabled={n === 0}
                      onClick={() => changePick(f.key, o.name, -1)}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-ink transition hover:border-primary hover:text-primary disabled:opacity-30"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="w-4 text-center text-sm font-bold text-ink">{n}</span>
                    <button
                      type="button"
                      aria-label={`Add one ${o.name}`}
                      disabled={used >= f.count}
                      onClick={() => changePick(f.key, o.name, 1)}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-white transition hover:brightness-110 disabled:opacity-30"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (f.type === "choice") {
      return (
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-ink uppercase">
            {f.label}
            {f.optional ? " (optional)" : ""}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {f.options.map((o) => {
              const on = answers[f.key] === o;
              return (
                <button
                  key={o}
                  type="button"
                  onClick={() => setAnswer(f.key, f.optional && on ? "" : o)}
                  className={`rounded-full px-5 py-2.5 text-sm font-medium transition ${
                    on
                      ? "bg-brand text-white shadow-sm"
                      : "border border-border bg-surface text-ink hover:border-primary hover:text-primary"
                  }`}
                >
                  {o}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (f.type === "text") {
      const value = answers[f.key] ?? "";
      const max = f.maxLength ?? (f.long ? NOTE_MAX : 80);
      return (
        <div>
          <label className="text-[11px] font-semibold tracking-wider text-ink uppercase">
            {f.label}
            {f.optional ? " (optional)" : ""}
          </label>
          {f.long ? (
            <>
              <textarea
                value={value}
                onChange={(e) => setAnswer(f.key, e.target.value)}
                rows={3}
                maxLength={max}
                placeholder={f.placeholder}
                className="mt-2 w-full resize-none rounded-xl border border-border bg-surface px-4 py-3 text-sm text-ink outline-none focus:border-primary"
              />
              <p className="mt-1 text-right text-[11px] text-muted">
                {value.length} / {max}
              </p>
            </>
          ) : (
            <input
              type="text"
              value={value}
              onChange={(e) => setAnswer(f.key, e.target.value)}
              maxLength={max}
              placeholder={f.placeholder}
              className="mt-2 w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-ink outline-none focus:border-primary"
            />
          )}
        </div>
      );
    }
    if (f.type === "number") {
      const min = f.min ?? 0;
      const value = answers[f.key] ?? "";
      const n = Number(value) || 0;
      const setNumber = (next: number) => {
        const upper = f.max !== undefined ? Math.min(next, f.max) : next;
        setAnswer(f.key, String(Math.max(min, upper)));
      };
      return (
        <div>
          <label className="text-[11px] font-semibold tracking-wider text-ink uppercase">
            {f.label}
            {f.optional ? " (optional)" : ""}
          </label>
          <div className="mt-2 flex items-center gap-3">
            <button
              type="button"
              aria-label="Decrease"
              disabled={n <= min}
              onClick={() => setNumber(n - 1)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-ink transition hover:border-primary hover:text-primary disabled:opacity-30"
            >
              <Minus size={16} />
            </button>
            <input
              type="text"
              inputMode="numeric"
              value={value}
              onChange={(e) => setAnswer(f.key, e.target.value.replace(/\D/g, "").slice(0, 3))}
              placeholder={f.placeholder}
              className="w-24 rounded-xl border border-border bg-surface px-4 py-3 text-center text-base font-semibold text-ink outline-none focus:border-primary"
            />
            <button
              type="button"
              aria-label="Increase"
              disabled={f.max !== undefined && n >= f.max}
              onClick={() => setNumber(n + 1)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-white transition hover:brightness-110 disabled:opacity-30"
            >
              <Plus size={16} />
            </button>
          </div>
          {f.max !== undefined && (
            <p className="mt-1.5 text-xs text-muted">
              Between {min} and {f.max}.
            </p>
          )}
        </div>
      );
    }
    return (

      <div>
        <label className="text-[11px] font-semibold tracking-wider text-ink uppercase">{f.label}</label>
        <input
          type="date"
          min={localISO(new Date(Date.now() + f.minDaysAhead * 86400000))}
          value={answers[f.key] ?? ""}
          onChange={(e) => setAnswer(f.key, e.target.value)}
          className="mt-2 w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-ink outline-none focus:border-primary"
        />
        {f.note && <p className="mt-1.5 text-xs text-muted">{f.note}</p>}
      </div>
    );
  }

  const lines = isSummary ? buildLines() : [];

  return (
    <>
      {/* blurred background */}
      <div
        data-lenis-prevent
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 z-[60] bg-black/30 backdrop-blur-xl transition-opacity duration-500 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* sliding panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Customize your deal"
        aria-hidden={!open}
        data-lenis-prevent
        className={`fixed inset-x-0 bottom-0 ${PANEL_TOP} z-[80] flex flex-col rounded-t-3xl bg-cream shadow-[0_-12px_40px_rgba(0,0,0,0.18)] transition-[transform,visibility] duration-500 ease-out ${
          open ? "visible translate-y-0" : "invisible translate-y-full"
        }`}
      >
        {/* header */}
        <div className={`shrink-0 pt-3 pb-4 ${SIDE_PAD}`}>
          <div className="mx-auto h-1.5 w-12 rounded-full bg-brand/20" />
          <div className="mt-3 flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.3em] text-accent uppercase">
                Customize your deal
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-ink">
                {deal.title}
                {deal.price && (
                  <span className="ml-2 text-base font-semibold text-muted">{deal.price}</span>
                )}
              </h2>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-ink shadow-sm transition hover:text-accent"
            >
              <X size={18} />
            </button>
          </div>

          <div className="mt-4 flex gap-1.5">
            {labels.map((s, i) => (
              <div key={s} className="min-w-0 flex-1">
                <div
                  className={`h-1.5 rounded-full transition-colors ${i <= step ? "bg-brand" : "bg-brand/15"}`}
                />
                <p
                  className={`mt-1.5 truncate text-[11px] font-semibold ${i === step ? "text-ink" : "text-muted"}`}
                >
                  {s}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* scrolling content */}
        <div data-lenis-prevent className={`flex-1 overflow-y-auto overscroll-contain py-4 ${SIDE_PAD}`}>
          {current ? (
            <div className="space-y-6">
              {current.fields.map((f, i) => (
                <div key={i}>{renderField(f)}</div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              <h3 className="font-display text-lg font-semibold text-ink">Check your deal</h3>
              {deal.notice && (
                <p className="rounded-xl bg-accent/10 px-3.5 py-2.5 text-xs font-medium text-ink">
                  {deal.notice}
                </p>
              )}
              {steps.map((s, i) => (
                <SummaryCard key={s.title} title={s.title} onEdit={() => setStep(i)}>
                  {s.fields.map((f, j) =>
                    f.type === "list" ? <p key={j}>{f.items.join(", ")}</p> : null,
                  )}
                  {lines
                    .filter((l) => l.step === s.title)
                    .map((l, j) => (
                      <p key={j}>
                        {l.label}: {l.value}
                      </p>
                    ))}
                </SummaryCard>
              ))}
            </div>
          )}
        </div>

        {/* footer buttons */}
        <div
          className={`shrink-0 border-t border-border bg-cream pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] ${SIDE_PAD}`}
        >
          {hint && <p className="mb-2 text-center text-xs text-muted">{hint}</p>}
          <div className="flex gap-3">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="rounded-full bg-surface px-6 py-3 text-sm font-semibold text-ink shadow-sm transition hover:text-primary"
              >
                Back
              </button>
            )}
            {!isSummary ? (
              <button
                type="button"
                disabled={!canNext}
                onClick={() => setStep(step + 1)}
                className="flex-1 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-40"
              >
                Next
              </button>
            ) : (
              <AddToCartButton
                onAdd={() => onConfirm?.(buildLines())}
                onSettled={onClose}
                className="flex-1 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(225,90,58,0.28)] hover:brightness-110"
              >
                Add to cart
              </AddToCartButton>
            )}
          </div>
        </div>
      </div>
    </>
  );
}