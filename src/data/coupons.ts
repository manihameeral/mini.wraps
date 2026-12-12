export type Coupon = {
  code: string;
  off: number;
};

export const COUPONS: Coupon[] = [{ code: "MINI10", off: 0.1 }];

export function findCoupon(code: string): Coupon | null {
  const typed = code.trim().toLowerCase();
  if (!typed) return null;
  return COUPONS.find((coupon) => coupon.code.toLowerCase() === typed) ?? null;
}

export function couponAmount(subtotal: number, coupon: Coupon | null): number {
  if (!coupon) return 0;
  return Math.round(subtotal * coupon.off);
}
