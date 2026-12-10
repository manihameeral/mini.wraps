export type DetailGroup = { title: string; items: string[] };

// Words that decide which group an item goes into. Add or remove words any time.
const GROUPS: { title: string; words: string[] }[] = [
  {
    title: "Chocolates & Treats",
    words: [
      "chocolate", "choco", "cadbury", "dairy milk", "diary milk", "opus", "kitkat", "snickers",
      "bounty", "candyland", "cocomo", "biscuit", "cookies", "chips", "lay's", "noodles", "gluco",
      "wispy", "lollipop", "mints", "candies", "snack", "cake", "bittens", "jubilee", "milco",
      "nachos", "puffs", "sonnet", "mars", "twix", "kurkure", "chili mili", "sweet treats",
    ],
  },
  {
    title: "Jewellery & Accessories",
    words: [
      "bracelet", "earring", "jhumka", "jhumak", "necklace", "pendant", "bangle", "chooriyan",
      "clip", "claw", "scrunchie", "hair accessory", "hijab", "hijaab", "niqab", "keychain",
      "watch", "cuffs", "wallet", "headcap",
    ],
  },
  {
    title: "Beauty & Care",
    words: ["perfume", "mist", "mask", "press-on", "nails", "eau de"],
  },
];

const OTHER = "Other Items";

export function groupDetails(items: string[]): DetailGroup[] {
  const buckets = new Map<string, string[]>();
  for (const item of items) {
    const lower = item.toLowerCase();
    const found = GROUPS.find((g) => g.words.some((w) => lower.includes(w)));
    const title = found ? found.title : OTHER;
    buckets.set(title, [...(buckets.get(title) ?? []), item]);
  }
  const order = [...GROUPS.map((g) => g.title), OTHER];
  return order
    .filter((title) => buckets.has(title))
    .map((title) => ({ title, items: buckets.get(title)! }));
}