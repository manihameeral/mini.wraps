// Write ONLY real ratings from your customers.
// Key = product id from products.ts. average = 1 to 5, count = how many customers rated.
export const BASE_RATINGS: Record<string, { average: number; count: number }> = {
  // p1: { average: 4.8, count: 12 },
  // p15: { average: 5, count: 8 },
};