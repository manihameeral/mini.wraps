import type { Deal } from "../data/deals";
import { shopFetch } from "./shopApi";

export async function fetchDeals(): Promise<Deal[] | null> {
  const result = await shopFetch("deals");
  const deals = result?.data.deals;
  if (!result?.ok || !Array.isArray(deals)) return null;
  return deals as Deal[];
}
