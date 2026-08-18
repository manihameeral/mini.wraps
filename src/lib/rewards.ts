import { getOrders } from "./orders";

export const REWARD_THRESHOLD = 5000;
export const REWARD_RATE = 0.1;

export function hasReward(email: string): boolean {
  const spent = getOrders(email).reduce((sum, order) => sum + order.total, 0);
  return spent >= REWARD_THRESHOLD;
}

export function rewardDiscount(subtotal: number, unlocked: boolean): number {
  if (!unlocked) return 0;
  return Math.round(subtotal * REWARD_RATE);
}
