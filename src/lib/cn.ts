export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function formatRs(amount: number) {
  return `Rs ${amount.toLocaleString()}`;
}
