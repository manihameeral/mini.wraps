export type ReturnTo = { path: string; idx?: number };

export function hereNow(): ReturnTo {
  const idx = window.history.state?.idx;
  return {
    path: `${window.location.pathname}${window.location.search}${window.location.hash}`,
    idx: typeof idx === "number" ? idx : undefined,
  };
}

export function readReturnTo(state: unknown): ReturnTo | null {
  if (!state || typeof state !== "object") return null;
  const value = (state as { returnTo?: unknown }).returnTo;
  if (!value || typeof value !== "object") return null;
  const path = (value as { path?: unknown }).path;
  const idx = (value as { idx?: unknown }).idx;
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) return null;
  return { path, idx: typeof idx === "number" ? idx : undefined };
}
