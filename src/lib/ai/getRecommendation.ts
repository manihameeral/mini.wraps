import { PRODUCTS, type Product } from "../../data/products.js";
import type {
  AIRecommendation,
  Budget,
  Gender,
  Occasion,
  Personality,
  QuizAnswers,
  Recipient,
  SuggestedGift,
} from "../../types/ai.js";

const BUDGET_MAX: Record<Budget, number> = {
  "Rs 1000": 1000,
  "Rs 2000": 2000,
  "Rs 3000": 3000,
  "Rs 5000+": 10000,
};

const BUDGET_MIN: Record<Budget, number> = {
  "Rs 1000": 0,
  "Rs 2000": 0,
  "Rs 3000": 0,
  "Rs 5000+": 5000,
};

const SKIP_IDS = new Set(["p11", "p12"]);

const GIFT_GENDER: Record<string, Gender[]> = {
  p1: ["Male", "Female"],
  p2: ["Female"],
  p3: ["Female"],
  p1b: ["Female"],
  p1c: ["Male", "Female"],
  p1d: ["Female"],
  p1e: ["Female"],
  p1f: ["Male", "Female"],
  p1g: ["Female"],
  p1h: ["Female"],
  p1i: ["Female"],
  p1j: ["Female"],
  p1k: ["Female"],
  p4: ["Male", "Female"],
  p5: ["Male", "Female"],
  p6: ["Male"],
  p4b: ["Female"],
  p4c: ["Female"],
  p4d: ["Male"],
  p7: ["Female"],
  p8: ["Male", "Female"],
  p9: ["Male", "Female"],
  p10: ["Male", "Female"],
  p10b: ["Female"],
  p10c: ["Female"],
  p10d: ["Female"],
  p12b: ["Male", "Female"],
  p12c: ["Male", "Female"],
  p12d: ["Male", "Female"],
  p12e: ["Male", "Female"],
  p12f: ["Male"],
  p12g: ["Male", "Female"],
  p12h: ["Female"],
  p12i: ["Male", "Female"],
  p12j: ["Female"],
  p12k: ["Male", "Female"],
  p13: ["Male"],
  p14: ["Female"],
  p14b: ["Female"],
  p14c: ["Female"],
  p14d: ["Female"],
  p14e: ["Female"],
  p14f: ["Female"],
  p14g: ["Female"],
  p14h: ["Female"],
  p15: ["Female"],
  p16: ["Male", "Female"],
  p16b: ["Male", "Female"],
  p16c: ["Female"],
  p16d: ["Female"],
  p16e: ["Female"],
  p16f: ["Male", "Female"],
};

function fitsGender(productId: string, gender: Gender) {
  return (GIFT_GENDER[productId] ?? ["Male", "Female"]).includes(gender);
}

interface GiftMatch {
  occasions: Occasion[];
  recipients: Recipient[];
  personalities: Personality[];
  contents: string[];
}

const GIFT_MATCH: Record<string, GiftMatch> = {
  p1: {
    occasions: ["Anniversary", "Birthday", "Just Because"],
    recipients: ["Partner", "Mom", "Friend"],
    personalities: ["Romantic", "Emotional"],
    contents: ["Framed photo collage", "Dairy Milk", "Opus chocolates", "Personal notes"],
  },
  p2: {
    occasions: ["Birthday", "Just Because", "Sorry"],
    recipients: ["Friend", "Sibling"],
    personalities: ["Funny"],
    contents: ["Candyland snacks", "Scrunchie", "Unicorn pen", "Hair clip"],
  },
  p3: {
    occasions: ["Birthday", "Just Because", "Congratulations"],
    recipients: ["Mom", "Friend", "Teacher"],
    personalities: ["Elegant", "Minimal", "Emotional"],
    contents: ["Press-on nails", "Body mist", "Beauty pouch"],
  },
  p1b: {
    occasions: ["Birthday", "Eid", "Congratulations"],
    recipients: ["Friend", "Sibling", "Mom", "Partner"],
    personalities: ["Elegant", "Funny"],
    contents: ["Hijabs", "Flower hair clips", "Personalised card"],
  },
  p1c: {
    occasions: ["Anniversary", "Congratulations", "Just Because"],
    recipients: ["Partner", "Friend", "Sibling"],
    personalities: ["Romantic", "Emotional"],
    contents: ["Wrapped gifts", "Dairy Milk", "Anniversary banner", "Personal notes"],
  },
  p1d: {
    occasions: ["Birthday", "Eid", "Just Because"],
    recipients: ["Friend", "Sibling", "Mom", "Partner"],
    personalities: ["Elegant", "Emotional"],
    contents: ["Beaded bracelets", "Hair claws", "Quran Verse Jar", "Macrame keychain"],
  },
  p1e: {
    occasions: ["Birthday", "Eid", "Just Because"],
    recipients: ["Friend", "Sibling", "Mom"],
    personalities: ["Elegant", "Emotional"],
    contents: ["Hijab", "Choco Bliss", "Tasbih counter", "Notebook", "Sheet mask"],
  },
  p1f: {
    occasions: ["Birthday", "Just Because"],
    recipients: ["Friend", "Partner", "Sibling"],
    personalities: ["Funny", "Romantic"],
    contents: ["Purple ribbon box", "Happy to see you sticker"],
  },
  p1g: {
    occasions: ["Birthday", "Just Because", "Anniversary"],
    recipients: ["Friend", "Sibling", "Partner"],
    personalities: ["Romantic", "Funny"],
    contents: ["Heart wrap", "Pink bracelet", "Sonnet chocolate"],
  },
  p1h: {
    occasions: ["Birthday", "Eid", "Just Because"],
    recipients: ["Friend", "Sibling", "Mom"],
    personalities: ["Elegant", "Emotional"],
    contents: ["Quran Verse Jar", "Name bracelet", "Polaroid photos"],
  },
  p1i: {
    occasions: ["Birthday", "Eid", "Just Because"],
    recipients: ["Friend", "Sibling", "Mom"],
    personalities: ["Elegant", "Emotional"],
    contents: ["Navy hijab", "Quran Verse Jar", "Mood tags"],
  },
  p1j: {
    occasions: ["Birthday", "Eid", "Congratulations"],
    recipients: ["Friend", "Sibling", "Mom"],
    personalities: ["Elegant"],
    contents: ["Sage hijab", "Terracotta hijab", "Hijab pins"],
  },
  p1k: {
    occasions: ["Birthday", "Just Because"],
    recipients: ["Friend", "Sibling"],
    personalities: ["Funny", "Emotional"],
    contents: ["Orange mug", "Name bracelet", "Flower hair clips", "Birthday card"],
  },
  p4: {
    occasions: ["Just Because", "Congratulations", "Eid"],
    recipients: ["Mom", "Teacher", "Friend"],
    personalities: ["Elegant", "Minimal"],
    contents: ["Lay's chips", "Como biscuits", "Quran Verse Jar"],
  },
  p5: {
    occasions: ["Birthday", "Just Because"],
    recipients: ["Partner", "Friend", "Sibling", "Mom"],
    personalities: ["Emotional", "Funny"],
    contents: ["Bow tumbler", "Choco Pie", "Personal notes"],
  },
  p6: {
    occasions: ["Congratulations", "Birthday", "Just Because"],
    recipients: ["Teacher", "Friend", "Partner"],
    personalities: ["Elegant", "Funny"],
    contents: ["Zellbury t-shirt", "Wallet", "Forever perfume", "Quran Verse Jar"],
  },
  p4b: {
    occasions: ["Eid", "Birthday", "Anniversary"],
    recipients: ["Mom", "Partner", "Friend", "Sibling"],
    personalities: ["Elegant", "Romantic"],
    contents: ["Bangles", "Jewellery", "Beauty treats"],
  },
  p4c: {
    occasions: ["Birthday", "Eid", "Just Because"],
    recipients: ["Friend", "Sibling", "Mom"],
    personalities: ["Funny", "Elegant"],
    contents: ["Earbuds", "Scarf", "Candyland Puffs", "LU Milco"],
  },
  p4d: {
    occasions: ["Birthday", "Just Because", "Anniversary"],
    recipients: ["Partner", "Friend", "Sibling"],
    personalities: ["Elegant", "Funny", "Romantic"],
    contents: ["Activity Sky perfume", "Dairy Milk", "Birthday gift box"],
  },
  p7: {
    occasions: ["Anniversary", "Birthday", "Just Because"],
    recipients: ["Partner", "Friend"],
    personalities: ["Romantic", "Emotional"],
    contents: ["Butterfly bouquet", "Fairy lights"],
  },
  p8: {
    occasions: ["Birthday", "Just Because", "Anniversary"],
    recipients: ["Mom", "Partner", "Friend"],
    personalities: ["Elegant", "Minimal", "Emotional"],
    contents: ["Crochet tulips", "Crochet sunflower", "Quran Verse Jar"],
  },
  p9: {
    occasions: ["Birthday", "Just Because", "Anniversary"],
    recipients: ["Friend", "Partner", "Sibling"],
    personalities: ["Funny", "Romantic"],
    contents: ["Dairy Milk", "Snickers", "Chocolate bouquet"],
  },
  p10: {
    occasions: ["Birthday", "Just Because", "Sorry"],
    recipients: ["Friend", "Sibling", "Mom"],
    personalities: ["Funny"],
    contents: ["Crochet sunflowers", "Long-lasting bouquet"],
  },
  p10b: {
    occasions: ["Birthday", "Eid", "Just Because"],
    recipients: ["Friend", "Sibling", "Mom", "Partner"],
    personalities: ["Elegant", "Funny"],
    contents: ["Jhumka earrings", "Bittens chocolate", "Hair claw", "Gift boxes"],
  },
  p10c: {
    occasions: ["Eid"],
    recipients: ["Friend", "Sibling", "Mom", "Partner"],
    personalities: ["Elegant", "Romantic"],
    contents: ["Jhumka earrings", "Bittens chocolate", "Happy Eid card"],
  },
  p10d: {
    occasions: ["Birthday", "Just Because", "Anniversary"],
    recipients: ["Friend", "Sibling", "Partner"],
    personalities: ["Emotional", "Romantic"],
    contents: ["Polaroid bouquet", "Purple satin bow", "Memory photos"],
  },
  p12b: {
    occasions: ["Anniversary", "Just Because"],
    recipients: ["Partner"],
    personalities: ["Romantic", "Emotional"],
    contents: ["5 Year photo frame", "Cadbury cookies", "Memory scrolls"],
  },
  p12c: {
    occasions: ["Congratulations", "Anniversary"],
    recipients: ["Partner", "Friend"],
    personalities: ["Elegant", "Romantic"],
    contents: ["Framed Nikahnama", "Couple names and date"],
  },
  p12d: {
    occasions: ["Congratulations", "Anniversary"],
    recipients: ["Friend", "Partner"],
    personalities: ["Elegant", "Romantic"],
    contents: ["Favour cones", "Personalised chocolate cards"],
  },
  p12e: {
    occasions: ["Anniversary", "Just Because", "Birthday"],
    recipients: ["Partner", "Friend"],
    personalities: ["Romantic", "Emotional"],
    contents: ["Song lyric cards", "Photo letter", "Dairy Milk", "Love notes"],
  },
  p12f: {
    occasions: ["Birthday", "Anniversary", "Just Because"],
    recipients: ["Partner", "Friend", "Sibling"],
    personalities: ["Funny", "Romantic"],
    contents: ["Denim jeans", "My man envelope", "Memory scroll"],
  },
  p12g: {
    occasions: ["Anniversary", "Just Because", "Birthday"],
    recipients: ["Partner", "Friend"],
    personalities: ["Romantic", "Funny"],
    contents: ["Sticker gift bag", "SoulMates sticker", "Love notes"],
  },
  p12h: {
    occasions: ["Birthday", "Just Because", "Congratulations"],
    recipients: ["Friend", "Sibling", "Mom"],
    personalities: ["Emotional", "Funny"],
    contents: ["Framed photo collage", "Friendship keepsake"],
  },
  p12i: {
    occasions: ["Congratulations", "Birthday"],
    recipients: ["Friend", "Teacher", "Sibling"],
    personalities: ["Elegant", "Emotional"],
    contents: ["Framed certificate", "White satin ribbon"],
  },
  p12j: {
    occasions: ["Birthday", "Eid", "Just Because"],
    recipients: ["Friend", "Sibling", "Mom", "Partner"],
    personalities: ["Elegant", "Romantic"],
    contents: ["Butterfly necklace", "Name bead bracelets"],
  },
  p12k: {
    occasions: ["Anniversary", "Just Because", "Birthday", "Sorry"],
    recipients: ["Partner", "Friend", "Sibling"],
    personalities: ["Emotional", "Romantic"],
    contents: ["Read Me When jar", "Mood notes", "mini.wraps card"],
  },
  p13: {
    occasions: ["Eid"],
    recipients: ["Mom", "Partner", "Friend"],
    personalities: ["Elegant", "Romantic"],
    contents: ["Janan Gold perfume", "Happy Eid card", "Personalised note"],
  },
  p14: {
    occasions: ["Eid"],
    recipients: ["Mom", "Partner", "Sibling", "Friend"],
    personalities: ["Elegant", "Romantic"],
    contents: ["Jhumka earrings", "Purple bangles", "Mehndi cone", "Bittens chocolate"],
  },
  p14b: {
    occasions: ["Eid"],
    recipients: ["Mom", "Partner", "Friend", "Sibling", "Teacher"],
    personalities: ["Elegant", "Romantic", "Emotional"],
    contents: ["Gold jhumkas", "Glitter bangles", "Mehndi cone", "Eid Mubarak card"],
  },
  p14c: {
    occasions: ["Eid"],
    recipients: ["Friend", "Sibling", "Mom"],
    personalities: ["Funny", "Romantic"],
    contents: ["Purple bangles", "Bittens chocolate", "Eid greeting card"],
  },
  p14d: {
    occasions: ["Eid"],
    recipients: ["Friend", "Sibling", "Mom", "Partner"],
    personalities: ["Elegant", "Romantic"],
    contents: ["Eid gift boxes", "Jhumka earrings", "Bittens chocolate"],
  },
  p14e: {
    occasions: ["Eid"],
    recipients: ["Friend", "Sibling", "Mom", "Partner"],
    personalities: ["Elegant", "Romantic"],
    contents: ["Jhumka earrings", "Bittens chocolate", "Happy Eid card"],
  },
  p14f: {
    occasions: ["Eid"],
    recipients: ["Friend", "Sibling", "Mom"],
    personalities: ["Elegant", "Funny"],
    contents: ["Jhumka earrings", "Black bangles", "Cocomo", "Mehndi cone"],
  },
  p14g: {
    occasions: ["Eid"],
    recipients: ["Friend", "Sibling", "Mom"],
    personalities: ["Funny", "Romantic"],
    contents: ["Cocomo biscuits", "Jhumka earrings", "Happy Eid card"],
  },
  p14h: {
    occasions: ["Eid"],
    recipients: ["Friend", "Sibling", "Mom", "Partner"],
    personalities: ["Elegant", "Romantic"],
    contents: ["Purple bangles", "Navy earrings", "Bittens chocolate", "Mehndi cone"],
  },
  p15: {
    occasions: ["Birthday"],
    recipients: ["Friend", "Sibling", "Mom", "Partner", "Teacher"],
    personalities: ["Funny", "Romantic"],
    contents: ["Noodles", "Gluco Teddy", "Colourful pens", "Scrunchie", "Birthday card"],
  },
  p16: {
    occasions: ["Birthday"],
    recipients: ["Mom", "Partner", "Friend"],
    personalities: ["Romantic", "Elegant", "Emotional"],
    contents: ["Custom bento cake", "Butterfly fairy-lights bouquet"],
  },
  p16b: {
    occasions: ["Birthday"],
    recipients: ["Friend", "Sibling", "Partner"],
    personalities: ["Funny", "Romantic"],
    contents: ["Dairy Milk bars", "Red roses", "Maroon satin bow"],
  },
  p16c: {
    occasions: ["Birthday"],
    recipients: ["Friend", "Sibling"],
    personalities: ["Funny"],
    contents: ["Snack treats", "Gel pens", "Scrunchies", "Birthday card"],
  },
  p16d: {
    occasions: ["Birthday"],
    recipients: ["Friend", "Sibling", "Partner", "Mom"],
    personalities: ["Romantic", "Elegant", "Emotional"],
    contents: ["Blue Lady perfume", "Dream chocolates", "Polaroids", "Birthday banner"],
  },
  p16e: {
    occasions: ["Birthday"],
    recipients: ["Partner", "Friend", "Sibling"],
    personalities: ["Romantic", "Emotional"],
    contents: ["Song lyric card", "Rose necklace", "Memory scroll", "Birthday banner"],
  },
  p16f: {
    occasions: ["Birthday"],
    recipients: ["Friend", "Sibling", "Partner"],
    personalities: ["Funny", "Emotional", "Romantic"],
    contents: ["Polaroid photo bouquet", "Snack basket", "Happy birthday card"],
  },
};

function relation(answers: QuizAnswers) {
  if (answers.recipient === "Mom") return "your mother";
  if (answers.recipient === "Partner") return "your partner";
  if (answers.recipient === "Teacher") return "your teacher";
  if (answers.recipient === "Friend") return "your friend";
  if (answers.recipient === "Sibling") return answers.gender === "Female" ? "your sister" : "your brother";
  return answers.recipient.trim() || "them";
}

function lifeStage(age: string, gender: QuizAnswers["gender"]) {
  const their = gender === "Female" ? "her" : "his";
  const known: Record<string, string> = {
    "Under 12": "still young",
    Teen: "a teenager",
    "18-25": `in ${their} twenties`,
    "26-35": `in ${their} thirties`,
    "36-50": `in ${their} forties`,
    "50+": "over 50",
  };
  return known[age] ?? `aged ${age.trim()}`;
}

function giftOpening(occasion: string) {
  const known: Record<string, string> = {
    Birthday: "birthday gift",
    Anniversary: "anniversary gift",
    Sorry: "gentle apology",
    Congratulations: "congratulations gift",
    "Just Because": "just-because gift",
    Eid: "Eid gift",
  };
  const phrase = known[occasion] ?? `${occasion.trim().toLowerCase()} gift`;
  return /^[aeiou]/i.test(phrase) ? `An ${phrase}` : `A ${phrase}`;
}

function money(budget: string) {
  const value = budget.trim();
  if (/^rs\b/i.test(value)) return value.replace(/^rs/i, "Rs");
  const amount = value.replace(/[^0-9+]/g, "");
  return amount ? `Rs ${amount}` : value;
}

export function budgetCap(value: string) {
  if (value in BUDGET_MAX) return BUDGET_MAX[value as Budget];
  const amount = Number(value.replace(/[^0-9]/g, ""));
  return Number.isFinite(amount) && amount > 0 ? amount : 2000;
}

export function budgetFloor(value: string) {
  if (value in BUDGET_MIN) return BUDGET_MIN[value as Budget];
  return 0;
}

function occasionName(occasion: string) {
  const known: Record<string, string> = {
    Birthday: "birthday",
    Anniversary: "anniversary",
    Sorry: "apology",
    Congratulations: "congratulations",
    "Just Because": "just-because moment",
    Eid: "Eid",
  };
  return known[occasion] ?? occasion.trim().toLowerCase();
}

export function why(answers: QuizAnswers) {
  const tone = answers.personality.trim().toLowerCase();
  const interest = answers.interest.trim().toLowerCase();
  const who = relation(answers);
  const place = answers.place.trim();
  const pronoun = answers.gender === "Female" ? "She" : "He";
  return `${giftOpening(answers.occasion)} for ${who} in ${place}, ${lifeStage(answers.age, answers.gender)}. ${pronoun} prefers a ${tone} feeling, with ${interest} kept in mind, and the spend stays within ${money(answers.budget)}. The gift should feel personal to ${who}, close to life in ${place}, and right for this ${occasionName(answers.occasion)}.`;
}

function insideOf(product: Product) {
  const grouped = (product.detailGroups ?? []).flatMap((group) => group.items);
  const listed = product.details ?? [];
  const full = (grouped.length ? grouped : listed).map((item) => item.trim()).filter(Boolean);
  if (full.length) return full;
  return GIFT_MATCH[product.id]?.contents ?? [];
}

function toSuggested(product: Product): SuggestedGift {
  return {
    productId: product.id,
    giftName: product.name,
    description: product.description,
    estimatedPrice: `Rs ${product.price.toLocaleString()}`,
    imageUrl: product.imageUrl,
    contents: insideOf(product),
  };
}

export function catalogForQuiz(answers: QuizAnswers) {
  const maxBudget = budgetCap(answers.budget);
  const minBudget = budgetFloor(answers.budget);
  return PRODUCTS.filter(
    (product) =>
      !SKIP_IDS.has(product.id) &&
      !product.customizable &&
      product.price >= minBudget &&
      product.price <= maxBudget &&
      fitsGender(product.id, answers.gender),
  ).map((product) => ({
    id: product.id,
    name: product.name,
    category: product.category,
    price: product.price,
    description: product.description,
    contents: GIFT_MATCH[product.id]?.contents ?? [],
  }));
}

export function buildRecommendationFromIds(
  answers: QuizAnswers,
  productIds: string[],
  explanation?: string,
  ideas: SuggestedGift[] = [],
  reasons: Map<string, string> = new Map(),
): AIRecommendation | null {
  const seen = new Set<string>();
  const picked: Product[] = [];
  const minBudget = budgetFloor(answers.budget);
  const maxBudget = budgetCap(answers.budget);
  const inBudget = (product: Product) => product.price >= minBudget && product.price <= maxBudget;
  for (const id of productIds) {
    const product = PRODUCTS.find((p) => p.id === id);
    if (!product || SKIP_IDS.has(product.id) || seen.has(product.id) || !inBudget(product)) continue;
    if (!fitsGender(product.id, answers.gender)) continue;
    seen.add(product.id);
    picked.push(product);
    if (picked.length >= 2) break;
  }
  if (picked.length === 0) return null;

  for (const passage of retrieveGifts(answers, 8)) {
    if (picked.length >= 2) break;
    const product = PRODUCTS.find((item) => item.id === passage.id);
    if (!product || seen.has(product.id) || !inBudget(product)) continue;
    seen.add(product.id);
    picked.push(product);
  }

  const outside = ideas.filter((idea) => !idea.productId).slice(0, 2);
  const suggestions = [...picked.map((product) => ({ ...toSuggested(product), reason: reasons.get(product.id) })), ...outside];
  const [primary, ...rest] = suggestions;
  return {
    id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ...primary,
    occasionTag: answers.occasion,
    alternatives: rest,
    explanation: explanation?.trim() || why(answers),
  };
}

function scoreProduct(product: Product, answers: QuizAnswers, maxBudget: number): number {
  const match = GIFT_MATCH[product.id];
  if (!match || SKIP_IDS.has(product.id) || product.price > maxBudget || product.price < budgetFloor(answers.budget)) return -1;
  if (!fitsGender(product.id, answers.gender)) return -1;

  let score = 0;
  if ((match.occasions as readonly string[]).includes(answers.occasion)) score += 50;
  else if (product.category === answers.occasion) score += 40;
  if ((match.recipients as readonly string[]).includes(answers.recipient)) score += 30;
  if ((match.personalities as readonly string[]).includes(answers.personality)) score += 25;

  const closeness = 1 - Math.abs(product.price - maxBudget) / maxBudget;
  score += Math.round(closeness * 15);

  if (answers.occasion === "Eid" && product.category === "Eid") score += 20;
  if (answers.occasion === "Birthday" && product.category === "Birthday") score += 20;
  if (answers.recipient === "Teacher" && (product.id === "p12b" || product.id === "p4b" || product.id === "p14")) {
    score -= 40;
  }

  return score;
}

const QUERY_STOP = new Set([
  "the", "and", "for", "with", "their", "they", "are", "from", "this", "that", "your", "gift", "gifts",
]);

export type GiftPassage = {
  id: string;
  name: string;
  category: string;
  price: number;
  text: string;
};

function passageText(product: Product) {
  const inside = (product.details ?? []).slice(0, 6).join(", ");
  const tags = (product.tags ?? []).join(", ");
  const about = product.description.replace(/\s+/g, " ").trim().slice(0, 180);
  return `${product.name} | id ${product.id} | ${product.category} | Rs ${product.price}${tags ? ` | ${tags}` : ""} | ${about}${inside ? ` | inside: ${inside}` : ""}`;
}

function queryTokens(answers: QuizAnswers) {
  return [answers.recipient, answers.gender, answers.age, answers.place, answers.occasion, answers.personality, answers.interest]
    .join(" ")
    .toLowerCase()
    .split(/[^a-z0-9+]+/)
    .filter((word) => word.length > 2 && !QUERY_STOP.has(word));
}

export function retrieveGifts(answers: QuizAnswers, limit = 8): GiftPassage[] {
  const maxBudget = budgetCap(answers.budget);
  const minBudget = budgetFloor(answers.budget);
  const tokens = queryTokens(answers);
  const interest = answers.interest.toLowerCase();
  const eligible = PRODUCTS.filter(
    (product) =>
      !product.archived &&
      !SKIP_IDS.has(product.id) &&
      product.price >= minBudget &&
      product.price <= maxBudget &&
      fitsGender(product.id, answers.gender),
  );
  const ranked = eligible
    .map((product) => {
      const matched = scoreProduct(product, answers, maxBudget);
      let score = matched < 0 ? 0 : matched;
      const hay = [product.name, product.category, ...(product.alsoIn ?? []), ...(product.tags ?? []), ...(product.details ?? []), product.description]
        .join(" ")
        .toLowerCase();
      for (const token of tokens) {
        if (product.name.toLowerCase().includes(token)) score += 8;
        else if (hay.includes(token)) score += 3;
      }
      if (interest && hay.includes(interest)) score += 12;
      return { product, score };
    })
    .sort((a, b) => b.score - a.score || a.product.price - b.product.price);

  const chosen = ranked.some((row) => row.score > 0) ? ranked.filter((row) => row.score > 0) : ranked;
  return chosen.slice(0, limit).map((row) => ({
    id: row.product.id,
    name: row.product.name,
    category: row.product.category,
    price: row.product.price,
    text: passageText(row.product),
  }));
}

export function getRecommendation(answers: QuizAnswers): AIRecommendation {
  const passages = retrieveGifts(answers, 3);
  const pick = PRODUCTS.find((product) => product.id === passages[0]?.id);
  const alternatives = passages.slice(1).map((passage) => PRODUCTS.find((product) => product.id === passage.id)).filter((product): product is Product => Boolean(product));
  if (!pick) {
    const inBudget = (product: Product) =>
      !SKIP_IDS.has(product.id) &&
      !product.archived &&
      product.price <= budgetCap(answers.budget) &&
      product.price >= budgetFloor(answers.budget);
    const spare =
      PRODUCTS.find((product) => inBudget(product) && fitsGender(product.id, answers.gender)) ??
      PRODUCTS.find(inBudget);
    if (spare) {
      return {
        id: `ai-${Date.now()}`,
        ...toSuggested(spare),
        occasionTag: answers.occasion,
        alternatives: [],
        explanation: why(answers),
      };
    }
    return {
      id: `ai-${Date.now()}`,
      giftName: "Nothing in that budget",
      description: "The shop does not have a ready gift at that budget for this person. Try the next budget, or browse the shop.",
      estimatedPrice: money(answers.budget),
      imageUrl: "",
      contents: [],
      occasionTag: answers.occasion,
      alternatives: [],
      explanation: `Nothing in the shop fits ${money(answers.budget)} for this person. Try the next budget, or browse the shop.`,
    };
  }
  return {
    id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ...toSuggested(pick),
    occasionTag: answers.occasion,
    alternatives: alternatives.map(toSuggested),
    explanation: why(answers),
  };
}
