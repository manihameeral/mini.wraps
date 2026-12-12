import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";

function lastExploredPage() {
  try {
    const saved = sessionStorage.getItem("mini.wraps.lastPage");
    if (!saved) return { path: "/", idx: undefined as number | undefined };
    if (saved.startsWith("/") && !saved.startsWith("//")) return { path: saved, idx: undefined };
    const parsed = JSON.parse(saved) as { path?: string; idx?: number };
    if (parsed.path && parsed.path.startsWith("/") && !parsed.path.startsWith("//")) {
      return { path: parsed.path, idx: parsed.idx };
    }
  } catch {
    /* storage can be blocked */
  }
  return { path: "/", idx: undefined as number | undefined };
}

function ExploreBack() {
  const navigate = useNavigate();

  function goBack() {
    const saved = lastExploredPage();
    const current = window.history.state?.idx;
    if (typeof saved.idx === "number" && typeof current === "number" && saved.idx < current) {
      navigate(saved.idx - current);
      return;
    }
    navigate(saved.path, { replace: true });
  }

  return (
    <button
      type="button"
      onClick={goBack}
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink"
    >
      <ArrowLeft size={16} />
      Back to explore
    </button>
  );
}

export function AuthScreen({
  title,
  subtitle,
  children,
}: {
  title: ReactNode;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-svh bg-cream px-5 py-6 sm:px-8">
      <ExploreBack />
      <div className="mx-auto w-full max-w-md pt-8">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink">{title}</h1>
        <p className="mt-2 mb-5 text-[15px] leading-6 text-muted">{subtitle}</p>
        {children}
      </div>
    </div>
  );
}

const fieldLabel = "mb-2 block text-[12px] font-semibold tracking-[0.14em] text-muted uppercase";
const fieldInput =
  "w-full bg-transparent py-3 text-[15px] text-ink outline-none placeholder:text-muted/70";

export function AuthField({
  label,
  ...props
}: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="mb-3 block">
      <span className={fieldLabel}>{label}</span>
      <span className="flex rounded-full border border-border bg-surface px-5 transition focus-within:border-accent">
        <input className={fieldInput} {...props} />
      </span>
    </label>
  );
}

export function AuthPassword({
  label,
  ...props
}: { label: string } & Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [show, setShow] = useState(false);
  return (
    <label className="mb-3 block">
      <span className={fieldLabel}>{label}</span>
      <span className="flex items-center rounded-full border border-border bg-surface px-5 transition focus-within:border-accent">
        <input className={fieldInput} type={show ? "text" : "password"} {...props} />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          className="text-muted"
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </span>
    </label>
  );
}

export function AuthDivider() {
  return (
    <div className="my-4 flex items-center gap-3">
      <span className="h-px flex-1 bg-border" />
      <span className="text-[11px] font-semibold tracking-[0.16em] text-muted uppercase">or</span>
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

export function AuthError({ message }: { message: string | null }) {
  if (!message) return null;
  return <p className="mb-4 rounded-2xl bg-danger/10 px-4 py-3 text-[13px] text-danger">{message}</p>;
}

export function AuthSubmit({
  children,
  disabled,
}: {
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={disabled}
      className="mt-2 w-full rounded-full bg-accent py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(225,90,58,0.28)] transition hover:brightness-110 disabled:opacity-70"
    >
      {children}
    </button>
  );
}

export function AuthSwitch({ children }: { children: ReactNode }) {
  return <p className="mt-5 text-sm text-muted">{children}</p>;
}
