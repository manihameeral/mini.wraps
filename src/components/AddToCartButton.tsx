import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "../lib/cn";

function wait(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function AddToCartButton({
  onAdd,
  onSettled,
  className,
  children,
  disabled,
  ...rest
}: {
  onAdd: () => void | Promise<void>;
  onSettled?: () => void;
  children: ReactNode;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "type">) {
  const [state, setState] = useState<"idle" | "squash" | "added">("idle");

  async function handleClick() {
    if (disabled || state !== "idle") return;
    setState("squash");
    const started = Date.now();
    try {
      await onAdd();
    } catch {
      setState("idle");
      return;
    }
    const remaining = 560 - (Date.now() - started);
    if (remaining > 0) await wait(remaining);
    setState("added");
    await wait(900);
    onSettled?.();
    window.setTimeout(() => setState("idle"), 700);
  }

  return (
    <button
      type="button"
      disabled={disabled || state === "squash"}
      onClick={() => void handleClick()}
      className={cn(className, state === "squash" && "cart-squash")}
      aria-live="polite"
      {...rest}
    >
      {state === "added" ? "Added to cart" : children}
    </button>
  );
}
